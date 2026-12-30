import { contractorMustFix, costOfWaiting, planRepairs } from '@sadaksetu/core';
import { demoScored, seededRandom } from '@sadaksetu/core/fixtures';
import { describe, expect, test } from 'vitest';
import { segment } from './helpers';

const today = new Date('2026-12-31T06:30:00Z');

describe('contractorMustFix', () => {
  const warranty = { contractor: 'Demo Contractor A', resurfacedOn: '2025-04-10', liabilityMonths: 36 };
  test('damaged and inside the warranty: yes', () => expect(contractorMustFix(segment(warranty), today)).toBe(true));
  test('no damage: no', () => expect(contractorMustFix(segment({ ...warranty, defectCount: 0 }), today)).toBe(false));
  test('unknown contractor or date: no', () => {
    expect(contractorMustFix(segment({ ...warranty, contractor: null }), today)).toBe(false);
    expect(contractorMustFix(segment({ ...warranty, resurfacedOn: null }), today)).toBe(false);
  });
  test('the last day counts, the day after does not', () => {
    const s = segment({ ...warranty, resurfacedOn: '2023-12-31' });
    expect(contractorMustFix(s, new Date('2026-12-31T06:30:00Z'))).toBe(true);
    expect(contractorMustFix(s, new Date('2027-01-01T06:30:00Z'))).toBe(false);
  });
  test('month ends are handled: 30 Nov + 3 months ends on the last day of February', () => {
    const s = segment({ ...warranty, resurfacedOn: '2025-11-30', liabilityMonths: 3 });
    expect(contractorMustFix(s, new Date('2026-02-28T06:30:00Z'))).toBe(true);
    expect(contractorMustFix(s, new Date('2026-03-01T06:30:00Z'))).toBe(false);
  });
});

describe('planRepairs', () => {
  test('is as good as trying every combination (60 random cases)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rnd = seededRandom(seed);
      const items = Array.from({ length: 11 }, (_, i) =>
        segment({ id: `s${i}`, repairCost: 1000 + Math.round(rnd() * 40_000), priority: Math.round(rnd() * 1500) / 10 }));
      const budget = Math.round(20_000 + rnd() * 120_000);
      let best = 0;
      for (let mask = 0; mask < 1 << items.length; mask++) {
        let cost = 0;
        let value = 0;
        items.forEach((s, i) => mask & (1 << i) && ((cost += s.repairCost), (value += s.priority)));
        if (cost <= budget) best = Math.max(best, value);
      }
      const plan = planRepairs(items, budget, today);
      expect(plan.spent).toBeLessThanOrEqual(budget);
      expect(plan.spent).toBe(plan.fixNow.reduce((sum, s) => sum + s.repairCost, 0));
      expect(plan.priorityFixed).toBeCloseTo(plan.fixNow.reduce((sum, s) => sum + s.priority, 0), 5);
      expect(plan.priorityFixed).toBeGreaterThanOrEqual(best * 0.995);
    }
  });
  test('contractor repairs are listed separately and cost the city nothing', () => {
    const free = segment({ id: 'free', contractor: 'Demo Contractor B', resurfacedOn: '2026-05-02', liabilityMonths: 36 });
    const paid = segment({ id: 'paid' });
    const plan = planRepairs([free, paid], 10_000, today);
    expect(plan.contractorFixes.map((s) => s.id)).toEqual(['free']);
    expect(plan.fixNow.map((s) => s.id)).toEqual(['paid']);
    expect(plan.spent).toBe(10_000);
  });
  test('skips roads with nothing to repair, and copes with a zero budget', () => {
    expect(planRepairs([segment({ defectCount: 0, repairCost: 0, priority: 0 })], 1e6, today).fixNow).toEqual([]);
    expect(planRepairs([segment()], 0, today).fixNow).toEqual([]);
  });
  test('is fast enough for a slider: the demo road in under 50 ms', () => {
    planRepairs(demoScored, 500_000, today);
    const start = performance.now();
    for (let i = 1; i <= 10; i++) planRepairs(demoScored, i * 50_000, today);
    expect((performance.now() - start) / 10).toBeLessThan(50);
  });
  test('more money never makes the plan worse', () => {
    let last = -1;
    for (let budget = 0; budget <= 600_000; budget += 50_000) {
      const { priorityFixed } = planRepairs(demoScored, budget, today);
      expect(priorityFixed).toBeGreaterThanOrEqual(last * 0.995);
      last = priorityFixed;
    }
    expect(last).toBeGreaterThan(0);
  });
});

test('costOfWaiting uses the agreed estimates for each score band', () => {
  expect(costOfWaiting(segment({ score: 70, repairCost: 10_000 }))).toEqual({ now: 10_000, afterMonsoon: 12_000, extra: 2_000 });
  expect(costOfWaiting(segment({ score: 69, repairCost: 10_000 }))).toEqual({ now: 10_000, afterMonsoon: 18_000, extra: 8_000 });
  expect(costOfWaiting(segment({ score: 39, repairCost: 10_001 }))).toEqual({ now: 10_001, afterMonsoon: 26_003, extra: 16_002 });
});
