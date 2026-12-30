import { type ImpactKind, type LocationSample, VibrationDetector, classifyImpact } from '@sadaksetu/core';
import { makeSignal } from '@sadaksetu/core/fixtures';
import { describe, expect, test } from 'vitest';

const kinds: ImpactKind[] = ['pothole', 'speed_breaker', 'handling'];
const moving = (t: number): LocationSample => ({ t, lat: 18.62, lng: 73.81, accuracy: 5, speed: 8 });

describe.each([50, 60, 100])('at %i readings per second', (hz) => {
  test.each(kinds)('%s is recognised at least 95 times out of 100', (kind) => {
    let correct = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const detector = new VibrationDetector();
      const events = makeSignal({ kind, seed: seed * 7919, hz }).map((s) => detector.process(s, moving(s.t)));
      const first = [...events, detector.flush()].find((e) => e !== null);
      if (first?.kind === kind) correct += 1;
    }
    expect(correct).toBeGreaterThanOrEqual(95);
  });
});

test('one speed breaker is one event, not several', () => {
  let extra = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const detector = new VibrationDetector();
    const events = makeSignal({ kind: 'speed_breaker', seed }).map((s) => detector.process(s, moving(s.t)));
    if ([...events, detector.flush()].filter((e) => e !== null).length !== 1) extra += 1;
  }
  expect(extra).toBeLessThanOrEqual(2);
});

test('smooth road never raises an event', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const detector = new VibrationDetector();
    expect(makeSignal({ kind: 'smooth', seed }).map((s) => detector.process(s, moving(s.t))).every((e) => e === null)).toBe(true);
  }
});

test('odd input does not crash', () => {
  expect(kinds).toContain(classifyImpact([]));
  expect(kinds).toContain(classifyImpact([{ t: 0, vertical: 20, rotation: 0 }]));
});
