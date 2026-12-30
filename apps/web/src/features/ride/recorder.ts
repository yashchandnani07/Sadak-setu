import {
  type LocationSample, type MotionSample, type RideBatch, VibrationDetector,
  type VibrationEvent, type VisionBox, type VisionEvent,
} from '@sadaksetu/core';

const BATCH_SECONDS = 10;
/** The server matches a jolt with a camera frame from up to 4 seconds before it. */
const CAMERA_LEAD_SECONDS = 4;
const TRACE_POINTS = 60;
const TRACE_STEP_SECONDS = 0.1;

export interface RecorderOptions {
  demo: boolean;
  startedAt: Date;
  onBatch: (batch: RideBatch) => void;
  /** Send as soon as a jolt is found, so a demo pin appears at once. */
  sendJoltsAtOnce: boolean;
}

/**
 * Turns sensor readings into upload batches. Knows nothing about the browser,
 * so real rides, replays and tests all use it the same way.
 */
export class RideRecorder {
  private readonly rideId = crypto.randomUUID();
  /** Replayed and real motion overlap in time, so each needs its own detector. */
  private readonly detectors = { phone: new VibrationDetector(undefined, 'p'), replay: new VibrationDetector(undefined, 'r') };
  private track: LocationSample[] = [];
  private jolts: VibrationEvent[] = [];
  private frames: VisionEvent[] = [];
  private frameCount = 0;
  private lastCut = 0;
  private place: LocationSample | null = null;

  potholes = 0;
  /** Strongest movement in each tenth of a second, newest last. */
  readonly trace: number[] = [];
  private traceSlot = -1;

  constructor(private readonly options: RecorderOptions) {}

  addLocation(location: LocationSample): void {
    this.place = location;
    this.track.push(location);
  }

  addMotion(sample: MotionSample, source: 'phone' | 'replay' = 'phone'): void {
    this.addToTrace(sample);
    this.addJolt(this.detectors[source].process(sample, this.place));
  }

  addFrame(t: number, boxes: VisionBox[]): void {
    if (boxes.length === 0) return;
    this.frameCount += 1;
    this.frames.push({ id: `c-${this.frameCount}`, t, lat: this.place?.lat ?? null, lng: this.place?.lng ?? null, boxes });
  }

  /** Call regularly. Cuts a batch every 10 seconds. */
  tick(t: number): void {
    if (t - this.lastCut >= BATCH_SECONDS) this.cut(t);
  }

  finish(t: number): void {
    this.addJolt(this.detectors.phone.flush());
    this.addJolt(this.detectors.replay.flush());
    this.cut(t, true);
  }

  private addJolt(jolt: VibrationEvent | null): void {
    if (!jolt) return;
    this.jolts.push(jolt);
    if (jolt.kind !== 'pothole') return;
    this.potholes += 1;
    if (this.options.sendJoltsAtOnce) this.cut(jolt.t);
  }

  private cut(t: number, last = false): void {
    this.lastCut = t;
    // Keep recent frames back: the wheel may only now be reaching what the camera saw.
    const ready = last ? Infinity : Math.max(t - CAMERA_LEAD_SECONDS, this.jolts.at(-1)?.t ?? 0);
    const frames = this.frames.filter((f) => f.t <= ready);
    if (this.track.length + this.jolts.length + frames.length === 0) return;

    this.options.onBatch({
      batchId: crypto.randomUUID(),
      rideId: this.rideId,
      vehicle: 'bus',
      startedAt: this.options.startedAt.toISOString(),
      demo: this.options.demo,
      track: this.track,
      vibration: this.jolts,
      vision: frames,
    });
    this.track = [];
    this.jolts = [];
    this.frames = this.frames.filter((f) => f.t > ready);
  }

  private addToTrace({ t, vertical }: MotionSample): void {
    const slot = Math.floor(t / TRACE_STEP_SECONDS);
    const size = Math.abs(vertical);
    if (slot === this.traceSlot) {
      this.trace.push(Math.max(this.trace.pop() ?? 0, size));
      return;
    }
    this.traceSlot = slot;
    this.trace.push(size);
    if (this.trace.length > TRACE_POINTS) this.trace.shift();
  }
}
