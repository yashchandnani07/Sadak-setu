import type { MotionSample } from '@sadaksetu/core';

/** The parts of a DeviceMotionEvent we use. */
export type MotionReading = Pick<DeviceMotionEvent, 'acceleration' | 'accelerationIncludingGravity' | 'rotationRate'>;

/**
 * Turns a raw browser reading into a MotionSample, for any phone angle.
 * Returns null when the phone gives no usable numbers. STUB, issue #3 (Yash).
 */
export function toMotionSample(_reading: MotionReading, _t: number): MotionSample | null {
  return null;
}
