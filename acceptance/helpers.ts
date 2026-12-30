import type { RideBatch, ScoredSegment } from '@sadaksetu/core';
import { demoSegments } from '@sadaksetu/core/fixtures';

export const segment = (over: Partial<ScoredSegment> = {}): ScoredSegment => ({
  ...demoSegments[0]!,
  id: 'seg-x', road: 'Test Road', busRoute: false, nearSchool: false, nearHospital: false,
  resurfacedOn: null, contractor: null, liabilityMonths: 0,
  score: 50, defectCount: 2, priority: 50, reason: 'Severity 8/10, 12 days unrepaired', repairCost: 10_000,
  oldestDefect: '2026-12-01T00:00:00.000Z',
  ...over,
});

let n = 0;
export const batch = (over: Partial<RideBatch> = {}): RideBatch => {
  n += 1;
  return {
    batchId: `batch-${n}-abcdef`, rideId: `ride-${n}-abcdef`, vehicle: 'bus',
    startedAt: '2026-12-31T05:00:00.000Z', demo: true, track: [], vibration: [], vision: [],
    ...over,
  };
};
