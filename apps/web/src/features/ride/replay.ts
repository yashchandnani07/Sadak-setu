import { type ImpactKind, type LocationSample, metresBetween } from '@sadaksetu/core';
import { demoSegments, makeSignal } from '@sadaksetu/core/fixtures';
import type { RideRecorder } from './recorder';

const SPEED = 8;
const HZ = 60;
const SCENE_SECONDS = 6;
const HIT_AT = 4;
const SEEN_BEFORE_HIT = 1.5;

/** One scene every 6 seconds. `camera` = the camera reports a pothole just before. */
const SCENES: { kind: ImpactKind | 'smooth'; camera: boolean }[] = [
  { kind: 'pothole', camera: true },
  { kind: 'speed_breaker', camera: false },
  { kind: 'pothole', camera: true },
  { kind: 'smooth', camera: true },
];

const ROAD = demoSegments.flatMap((s) => s.path);

/** Where a pretend bus is after this many metres. Starts again at the end of the road. */
export function placeAlong(path: [number, number][], metres: number): { lat: number; lng: number } {
  const lengths = path.slice(1).map((b, i) => metresBetween(path[i]![1], path[i]![0], b[1], b[0]));
  let left = metres % lengths.reduce((a, b) => a + b, 0);
  for (const [i, length] of lengths.entries()) {
    if (left <= length && length > 0) {
      const [a, b] = [path[i]!, path[i + 1]!];
      const u = left / length;
      return { lng: a[0] + (b[0] - a[0]) * u, lat: a[1] + (b[1] - a[1]) * u };
    }
    left -= length;
  }
  return { lng: path[0]![0], lat: path[0]![1] };
}

/**
 * Plays a made-up ride into the recorder. Call the returned function with the time since
 * the start; it adds everything that happened since the last call.
 */
export function createReplay(recorder: RideRecorder, startMetres = Math.random() * 6000): (t: number) => void {
  let sceneNumber = -1;
  let samples: ReturnType<typeof makeSignal> = [];
  let framePending = false;
  let nextLocation = 0;

  const locationAt = (t: number): LocationSample => ({
    t, ...placeAlong(ROAD, startMetres + t * SPEED), accuracy: 5, speed: SPEED,
  });

  const playScene = (number: number, until: number) => {
    const scene = SCENES[number % SCENES.length]!;
    const start = number * SCENE_SECONDS;
    if (number !== sceneNumber) {
      sceneNumber = number;
      samples = makeSignal({ kind: scene.kind, seed: number + 1, length: SCENE_SECONDS, at: HIT_AT, hz: HZ });
      framePending = scene.camera;
    }
    while (samples.length > 0 && start + samples[0]!.t <= until) {
      const sample = samples.shift()!;
      const t = start + sample.t;
      if (t >= nextLocation) {
        recorder.addLocation(locationAt(t));
        nextLocation = t + 1 / 4;
      }
      if (framePending && sample.t >= HIT_AT - SEEN_BEFORE_HIT) {
        framePending = false;
        recorder.addFrame(t, [{ cls: 'pothole', confidence: 0.86, x: 0.4, y: 0.62, w: 0.22, h: 0.12 }]);
      }
      recorder.addMotion({ ...sample, t }, 'replay');
    }
  };

  return (t) => {
    // Finish any scene that was skipped while the browser was asleep, then the current one.
    const current = Math.floor(t / SCENE_SECONDS);
    for (let number = Math.max(0, sceneNumber); number <= current; number++) playScene(number, t);
  };
}
