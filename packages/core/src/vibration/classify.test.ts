import { describe, expect, test } from 'vitest';
import { makeSignal } from '../fixtures';
import { type LocationSample, type MotionSample, VibrationDetector, classifyImpact } from '../index';

const moving = (t: number): LocationSample => ({ t, lat: 18.62, lng: 73.81, accuracy: 5, speed: 8 });
const run = (signal: MotionSample[]) => {
  const detector = new VibrationDetector();
  return [...signal.map((s) => detector.process(s, moving(s.t))), detector.flush()].filter((e) => e !== null);
};
/** Adds a second jolt to a signal, `gap` seconds after the first. */
const twoJolts = (first: 'pothole' | 'speed_breaker', gap: number) => {
  const a = makeSignal({ kind: first, seed: 3 });
  const b = makeSignal({ kind: 'pothole', seed: 4, at: 5 + gap });
  return a.map((s, i) => ({ ...s, vertical: s.vertical + b[i]!.vertical }));
};

describe('classifyImpact', () => {
  test('an instant twist of the mount does not turn a pothole into handling', () => {
    const window = makeSignal({ kind: 'pothole', seed: 1 })
      .filter((s) => Math.abs(s.t - 5) <= 0.6)
      .map((s) => (Math.abs(s.t - 5.05) < 0.06 ? { ...s, rotation: 300 } : s));
    expect(classifyImpact(window)).toBe('pothole');
  });
});

describe('several jolts in one ride', () => {
  test('two potholes one second apart are both kept', () => {
    expect(run(twoJolts('pothole', 1)).map((e) => e.kind)).toEqual(['pothole', 'pothole']);
  });
  test('a pothole two seconds after a speed breaker is still found', () => {
    expect(run(twoJolts('speed_breaker', 2)).map((e) => e.kind)).toEqual(['speed_breaker', 'pothole']);
  });
});
