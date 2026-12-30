import type { MotionSample } from '@sadaksetu/core';

/** The parts of a DeviceMotionEvent we use. */
export type MotionReading = Pick<DeviceMotionEvent, 'acceleration' | 'accelerationIncludingGravity' | 'rotationRate'>;

type Vector = [number, number, number];

/**
 * Turns a raw browser reading into a MotionSample, for any phone angle.
 * Returns null when the phone gives no usable numbers.
 */
export function toMotionSample(reading: MotionReading, t: number): MotionSample | null {
  const moving = toVector(reading.acceleration);
  const withGravity = toVector(reading.accelerationIncludingGravity);
  if (!moving || !withGravity) return null;

  // Gravity shows which way is down, so the phone can be mounted at any angle.
  // iPhones flip the sign of both readings, which cancels out in the product below.
  const gravity: Vector = [withGravity[0] - moving[0], withGravity[1] - moving[1], withGravity[2] - moving[2]];
  const strength = Math.hypot(...gravity);
  if (strength < 1) return null;

  const { alpha, beta, gamma } = reading.rotationRate ?? {};
  return {
    t,
    vertical: (moving[0] * gravity[0] + moving[1] * gravity[1] + moving[2] * gravity[2]) / strength,
    rotation: Math.hypot(alpha ?? 0, beta ?? 0, gamma ?? 0),
  };
}

function toVector(a: DeviceMotionEventAcceleration | null): Vector | null {
  return a?.x == null || a.y == null || a.z == null ? null : [a.x, a.y, a.z];
}

/** iPhones only answer when this is called straight from a tap. Other phones need no permission. */
export async function askForMotion(): Promise<boolean> {
  if (typeof DeviceMotionEvent === 'undefined') return false;
  const { requestPermission } = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
  if (!requestPermission) return true;
  return (await requestPermission.call(DeviceMotionEvent).catch(() => 'denied')) === 'granted';
}

/** Calls onSample for every usable reading. `startedAt` is performance.now() at the start. */
export function listenMotion(startedAt: number, onSample: (sample: MotionSample) => void): () => void {
  const handle = (event: DeviceMotionEvent) => {
    const sample = toMotionSample(event, Math.max(0, (event.timeStamp - startedAt) / 1000));
    if (sample) onSample(sample);
  };
  window.addEventListener('devicemotion', handle);
  return () => window.removeEventListener('devicemotion', handle);
}
