import type { ImpactKind, MotionSample } from '../contracts';

/**
 * STARTING VALUES. They separate our made-up test signals cleanly, but have not been
 * checked against a real road yet. Tune them on recorded rides.
 */
export const CLASSIFY_RULES = {
  /** Degrees per second. A mounted phone turns slowly; a phone in a hand does not. */
  handlingRotation: 90,
  /** A reading is "strong" when it is at least this share of the biggest one in the window. */
  strongShare: 0.25,
  /** Seconds of strong movement. A pothole is a short hit, a speed breaker lifts the vehicle for longer. */
  speedBreakerSeconds: 0.3,
} as const;

/** Longest gap between two readings that still counts as continuous movement. */
const MAX_GAP = 0.1;

/**
 * Was this jolt a pothole, a speed breaker, or someone moving the phone?
 *
 * @param window about 0.6 s of samples on each side of the jolt, in time order.
 */
export function classifyImpact(window: MotionSample[]): ImpactKind {
  // The median, not the peak: a hard pothole can twist the mount for an instant.
  if (median(window.map((s) => s.rotation)) >= CLASSIFY_RULES.handlingRotation) return 'handling';
  return strongSeconds(window) >= CLASSIFY_RULES.speedBreakerSeconds ? 'speed_breaker' : 'pothole';
}

/** Uses time stamps, not a sample count, so 50 Hz and 100 Hz phones give the same answer. */
function strongSeconds(window: MotionSample[]): number {
  const peak = window.reduce((max, s) => Math.max(max, Math.abs(s.vertical)), 0);
  let total = 0;
  for (let i = 1; i < window.length; i++) {
    const sample = window[i]!;
    if (Math.abs(sample.vertical) >= peak * CLASSIFY_RULES.strongShare) {
      total += Math.min(sample.t - window[i - 1]!.t, MAX_GAP);
    }
  }
  return total;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
}
