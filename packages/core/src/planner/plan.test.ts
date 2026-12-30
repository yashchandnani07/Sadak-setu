import { describe, expect, test } from 'vitest';
import { demoScored } from '../fixtures';
import { type ScoredSegment, contractorMustFix, planRepairs } from '../index';

const today = new Date('2026-12-31T06:30:00Z');
const road = (over: Partial<ScoredSegment>): ScoredSegment => ({
  ...demoScored[0]!, contractor: null, resurfacedOn: null, defectCount: 1, repairCost: 10_000, priority: 50, ...over,
});

test('the warranty ends at midnight in India, not in London', () => {
  const s = road({ contractor: 'Demo Contractor A', resurfacedOn: '2023-12-31', liabilityMonths: 36 });
  expect(contractorMustFix(s, new Date('2026-12-31T18:29:00Z'))).toBe(true);
  expect(contractorMustFix(s, new Date('2026-12-31T18:31:00Z'))).toBe(false);
});

describe('planRepairs', () => {
  test('two smaller repairs beat one big one when together they matter more', () => {
    const roads = [
      road({ id: 'big', repairCost: 10_000, priority: 60 }),
      road({ id: 'a', repairCost: 5_000, priority: 35 }),
      road({ id: 'b', repairCost: 5_000, priority: 35 }),
    ];
    expect(planRepairs(roads, 10_000, today).fixNow.map((s) => s.id)).toEqual(['a', 'b']);
  });
  test('damage that nothing has confirmed is not sent to anyone, on any screen', () => {
    const s = road({ contractor: 'Demo Contractor A', resurfacedOn: '2026-05-02', liabilityMonths: 36, repairCost: 0 });
    expect(contractorMustFix(s, today)).toBe(false); // The work order asks this directly.
    expect(planRepairs([s], 10_000, today)).toMatchObject({ fixNow: [], contractorFixes: [] });
  });
  test('demo road: warranty roads are never paid for by the city', () => {
    const plan = planRepairs(demoScored, 500_000, today);
    expect(plan.contractorFixes.length).toBeGreaterThan(0);
    expect(plan.contractorFixes).toEqual(demoScored.filter((s) => contractorMustFix(s, today)));
    expect(plan.fixNow.some((s) => contractorMustFix(s, today))).toBe(false);
  });
});
