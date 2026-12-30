import { describe, expect, test } from 'vitest';
import { demoDefects, demoScored, demoSegments, makeSignal } from './fixtures';
import { type LocationSample, VibrationDetector, metresBetween, metresToPath, scoreSegment } from './index';

const at = (t: number, speed: number): LocationSample => ({ t, lat: 18.62, lng: 73.81, accuracy: 5, speed });

function run(kind: 'pothole' | 'smooth', speed: number) {
  const detector = new VibrationDetector();
  const events = makeSignal({ kind, seed: 1 }).map((s) => detector.process(s, at(s.t, speed)));
  return [...events, detector.flush()].filter((e) => e !== null);
}

describe('vibration detector', () => {
  test('finds one sharp hit while moving', () => {
    const events = run('pothole', 8);
    expect(events).toHaveLength(1);
    expect(events[0]!.t).toBeCloseTo(5, 0);
    expect(events[0]!.lat).toBe(18.62);
  });
  test('ignores a smooth road', () => expect(run('smooth', 8)).toEqual([]));
  test('ignores hits while parked', () => expect(run('pothole', 0)).toEqual([]));
});

describe('scoring', () => {
  test('no damage scores 100 and costs nothing', () => {
    const s = scoreSegment(demoSegments[0]!, [], new Date());
    expect(s).toMatchObject({ score: 100, priority: 0, repairCost: 0, reason: 'No damage found' });
  });
  test('demo road has a believable mix, worst first', () => {
    expect(demoScored.some((s) => s.score < 40)).toBe(true);
    expect(demoScored.some((s) => s.score === 100)).toBe(true);
    expect(demoScored[0]!.reason).toMatch(/^Severity \d+\/10/);
  });
  test('demo defects sit on their own segment', () => {
    for (const d of demoDefects) {
      const segment = demoSegments.find((s) => s.id === d.segmentId)!;
      expect(metresToPath(d.lat, d.lng, segment.path)).toBeLessThan(1);
    }
  });
});

test('distance helper', () => {
  expect(metresBetween(18.62, 73.81, 18.621, 73.81)).toBeCloseTo(111.3, 0);
});
