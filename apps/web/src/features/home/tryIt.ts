import { fuse, type VibrationEvent, type VisionEvent } from '@sadaksetu/core';

/** Three things a bus might meet. Each is turned into sensor data and judged by the app's real matching code. */
export const SITUATIONS = {
  shadow: { label: 'A tree shadow', camera: true, jolt: false, seen: 'Looks like a pothole', felt: 'Smooth ride' },
  joint: { label: 'A rough road joint', camera: false, jolt: true, seen: 'Nothing to see', felt: 'A sharp jolt' },
  pothole: { label: 'A real pothole', camera: true, jolt: true, seen: 'Looks like a pothole', felt: 'A sharp jolt' },
} as const;
export type Situation = keyof typeof SITUATIONS;

const PLACE = { lat: 18.6298, lng: 73.7997 };

export function judge(situation: Situation): 'confirmed' | 'needs_review' {
  const { camera, jolt } = SITUATIONS[situation];
  const vision: VisionEvent[] = camera
    ? [{ id: 'frame', t: 10, ...PLACE, boxes: [{ cls: 'pothole', confidence: 0.8, x: 0.4, y: 0.6, w: 0.2, h: 0.1 }] }]
    : [];
  const vibration: VibrationEvent[] = jolt ? [{ id: 'jolt', t: 12, ...PLACE, kind: 'pothole', score: 70, speed: 7 }] : [];
  return fuse({ vision, vibration }).some((s) => s.status === 'confirmed') ? 'confirmed' : 'needs_review';
}
