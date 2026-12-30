/** Made-up motion signals for tests and the replay demo. Same seed, same signal. */
import type { ImpactKind, MotionSample } from '../contracts';

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SignalOptions {
  kind: ImpactKind | 'smooth';
  seed: number;
  /** Seconds. The jolt starts at `at`. */
  length?: number;
  at?: number;
  hz?: number;
}

/**
 * pothole: one short sharp hit, under 0.15 s.
 * speed_breaker: a slower rise and fall over 0.5 to 0.8 s.
 * handling: a jolt while the phone itself is being turned quickly.
 */
export function makeSignal({ kind, seed, length = 8, at = 5, hz = 60 }: SignalOptions): MotionSample[] {
  const rnd = seededRandom(seed);
  const size = 18 + rnd() * 10;
  const hit = 0.07 + rnd() * 0.06;
  const hump = 0.5 + rnd() * 0.3;
  const spin = 160 + rnd() * 200;
  const out: MotionSample[] = [];
  for (let i = 0; i < length * hz; i++) {
    const t = i / hz;
    const u = t - at;
    let vertical = (rnd() - 0.5) * 0.8;
    let rotation = rnd() * 12;
    if (kind === 'pothole' && u >= 0 && u < hit * 2) vertical += size * Math.sin((Math.PI * u) / hit);
    if (kind === 'speed_breaker' && u >= 0 && u < hump) vertical += size * Math.sin((2 * Math.PI * u) / hump);
    if (kind === 'handling' && u >= -0.3 && u < 0.6) {
      rotation = spin * (0.8 + rnd() * 0.4);
      if (u >= 0 && u < hit * 2) vertical += size * Math.sin((Math.PI * u) / hit);
    }
    out.push({ t, vertical, rotation });
  }
  return out;
}
