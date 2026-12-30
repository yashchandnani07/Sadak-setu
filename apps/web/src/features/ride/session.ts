import type { LocationSample, RideBatch, VisionBox } from '@sadaksetu/core';
import { type Camera, startCamera } from './camera';
import { RideRecorder } from './recorder';
import { createReplay } from './replay';
import { askForMotion, listenMotion } from './sensors';

const TICK_MS = 100;
const NO_MOTION_AFTER_SECONDS = 3;
const MAX_ACCURACY_METRES = 100;
/** The jolt detector does not use a position older than this. */
const STALE_GPS_SECONDS = 5;
const NO_GPS = 'Waiting for GPS. Potholes found now cannot be put on the map.';

export type RideKind = 'ride' | 'replay';

export interface RideView {
  kind: RideKind;
  seconds: number;
  potholes: number;
  trace: readonly number[];
  boxes: VisionBox[];
  camera: MediaStream | null;
  /** Things the rider should know. The ride continues. */
  notes: string[];
}

export interface SessionOptions {
  onView: (view: RideView) => void;
  onBatch: (batch: RideBatch) => void;
  /** The ride cannot continue. It has already been stopped. */
  onFail: (message: string) => void;
}

export interface Session {
  stop(): void;
}

/**
 * Must be called straight from a tap: iPhones refuse sensor permission otherwise.
 */
export function startSession(kind: RideKind, { onView, onBatch, onFail }: SessionOptions): Session {
  const startedAt = performance.now();
  const seconds = () => (performance.now() - startedAt) / 1000;
  const recorder = new RideRecorder({ demo: kind === 'replay', startedAt: new Date(), onBatch, sendJoltsAtOnce: kind === 'replay' });
  const cleanUp: (() => void)[] = [];
  const notes = new Set<string>();
  let camera: Camera | null = null;
  let boxes: VisionBox[] = [];
  let feltMotion = false;
  let lastFix = -Infinity;
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cleanUp.forEach((undo) => undo());
    recorder.finish(seconds());
  };
  const fail = (message: string) => {
    if (stopped) return;
    stop();
    onFail(message);
  };

  void askForMotion().then((allowed) => {
    if (stopped) return;
    if (allowed) {
      cleanUp.push(listenMotion(startedAt, (sample) => {
        feltMotion = true;
        recorder.addMotion(sample);
      }));
    } else if (kind === 'ride') {
      fail('Motion access is off, so jolts cannot be felt. Allow motion for this site, then try again.');
    }
  });
  cleanUp.push(keepScreenOn());

  if (kind === 'ride') {
    cleanUp.push(watchLocation(seconds, (location) => {
      lastFix = location.t;
      recorder.addLocation(location);
    }, fail));
    notes.add('Starting the camera');
    void startCamera((found) => {
      boxes = found;
      recorder.addFrame(seconds(), found);
    }).then((started) => {
      notes.delete('Starting the camera');
      if (stopped) return started?.stop();
      camera = started;
      if (started) cleanUp.push(() => started.stop());
      if (!started) notes.add('Camera is off. Using vibration only.');
      else if (!started.modelReady) notes.add('Pothole camera model is not available. Using vibration only.');
    });
  }

  const replay = kind === 'replay' ? createReplay(recorder) : null;
  const timer = setInterval(() => {
    const t = seconds();
    replay?.(t);
    recorder.tick(t);
    if (kind === 'ride' && !feltMotion && t > NO_MOTION_AFTER_SECONDS) {
      return fail('This device has no motion sensor we can read. Use a phone, or replay a sample ride.');
    }
    if (kind === 'ride' && t - lastFix > STALE_GPS_SECONDS) notes.add(NO_GPS);
    else notes.delete(NO_GPS);
    onView({
      kind, seconds: t, potholes: recorder.potholes, trace: [...recorder.trace], boxes,
      camera: camera?.stream ?? null, notes: [...notes],
    });
  }, TICK_MS);
  cleanUp.push(() => clearInterval(timer));

  return { stop };
}

function watchLocation(
  seconds: () => number,
  onLocation: (location: LocationSample) => void,
  fail: (message: string) => void,
): () => void {
  const id = navigator.geolocation.watchPosition(
    ({ coords }) => {
      if (coords.accuracy > MAX_ACCURACY_METRES) return;
      onLocation({
        t: seconds(), lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy,
        speed: coords.speed !== null && coords.speed >= 0 ? coords.speed : null,
      });
    },
    (error) => {
      // A lost signal, in a tunnel for example, comes back by itself.
      if (error.code !== error.PERMISSION_DENIED) return;
      fail('Location is off, so potholes cannot be put on the map. Allow location for this site, then try again.');
    },
    { enableHighAccuracy: true, maximumAge: 1000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

function keepScreenOn(): () => void {
  let lock: WakeLockSentinel | null = null;
  let done = false;
  const request = async () => {
    if (done || document.visibilityState !== 'visible') return;
    // Not every browser has it, and low battery can refuse it. The ride still works.
    lock = (await navigator.wakeLock?.request('screen').catch(() => null)) ?? null;
    if (done) void lock?.release();
  };
  void request();
  // The browser drops the lock whenever the app is hidden.
  document.addEventListener('visibilitychange', request);
  return () => {
    done = true;
    document.removeEventListener('visibilitychange', request);
    void lock?.release();
  };
}
