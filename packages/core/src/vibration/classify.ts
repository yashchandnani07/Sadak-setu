import type { ImpactKind, MotionSample } from '../contracts';

/**
 * Was this jolt a pothole, a speed breaker, or someone moving the phone?
 *
 * STUB, issue #5 (Tanmay). It calls everything a pothole for now.
 * @param window about 0.6 s of samples on each side of the jolt, in time order.
 */
export function classifyImpact(_window: MotionSample[]): ImpactKind {
  return 'pothole';
}
