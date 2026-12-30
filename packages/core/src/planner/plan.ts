import type { ScoredSegment } from '../contracts';

export interface RepairPlan {
  /** Segments the city should pay to fix now. Total cost never exceeds the budget. */
  fixNow: ScoredSegment[];
  /** Damaged segments still under contractor warranty: repaired free, so they use no budget. */
  contractorFixes: ScoredSegment[];
  spent: number;
  /** Sum of `priority` over fixNow. */
  priorityFixed: number;
}

export interface WaitingCost {
  now: number;
  afterMonsoon: number;
  extra: number;
}

/** ASSUMED growth in repair cost over one monsoon. Always show the word "estimate" beside it. */
export const MONSOON_MULTIPLIER = { good: 1.2, fair: 1.8, poor: 2.6 } as const;

/** A repair cost of 0 means no damage is confirmed yet, so there is nothing to ask anyone to repair. */
function needsRepair(segment: ScoredSegment): boolean {
  return segment.defectCount > 0 && segment.repairCost > 0;
}

/** Is this damaged segment still inside its contractor's defect liability period? The last day counts. */
export function contractorMustFix(segment: ScoredSegment, today: Date): boolean {
  if (!needsRepair(segment) || !segment.contractor || !segment.resurfacedOn) return false;
  return indianDate(today) <= addMonths(segment.resurfacedOn, segment.liabilityMonths);
}

/** The best set of repairs for this many rupees. */
export function planRepairs(segments: ScoredSegment[], budget: number, today: Date): RepairPlan {
  const contractorFixes = segments.filter((s) => contractorMustFix(s, today));
  const cityPays = segments.filter((s) => needsRepair(s) && !contractorFixes.includes(s) && s.repairCost <= budget);
  const fixNow = bestSet(cityPays, budget);
  return {
    fixNow,
    contractorFixes,
    spent: fixNow.reduce((sum, s) => sum + s.repairCost, 0),
    priorityFixed: Math.round(fixNow.reduce((sum, s) => sum + s.priority, 0) * 10) / 10,
  };
}

/** What the same repair costs now and after the monsoon. An estimate, see MONSOON_MULTIPLIER. */
export function costOfWaiting(segment: ScoredSegment): WaitingCost {
  const band = segment.score >= 70 ? 'good' : segment.score >= 40 ? 'fair' : 'poor';
  const now = segment.repairCost;
  const afterMonsoon = Math.round(now * MONSOON_MULTIPLIER[band]);
  return { now, afterMonsoon, extra: afterMonsoon - now };
}

/**
 * Exact 0/1 knapsack: `cheapest[p]` is the least money that buys exactly p points of priority.
 * Priorities have one decimal, so points are tenths. The work does not grow with the budget,
 * which keeps the slider smooth. Keeps the order of `items`.
 */
function bestSet(items: ScoredSegment[], budget: number): ScoredSegment[] {
  const points = items.map((s) => Math.round(s.priority * 10));
  const total = points.reduce((sum, p) => sum + p, 0);
  const cheapest = new Float64Array(total + 1).fill(Infinity);
  cheapest[0] = 0;
  const taken = items.map(() => new Uint8Array(total + 1));

  items.forEach((item, i) => {
    const gain = points[i]!;
    if (gain === 0) return;
    for (let p = total; p >= gain; p--) {
      const cost = cheapest[p - gain]! + item.repairCost;
      if (cost < cheapest[p]!) {
        cheapest[p] = cost;
        taken[i]![p] = 1;
      }
    }
  });

  let left = total;
  while (cheapest[left]! > budget && left > 0) left--;
  const chosen = new Set<ScoredSegment>();
  for (let i = items.length - 1; i >= 0; i--) {
    if (taken[i]![left]) {
      chosen.add(items[i]!);
      left -= points[i]!;
    }
  }
  return items.filter((s) => chosen.has(s));
}

/** The calendar date in India, whatever time zone the server or phone uses. */
function indianDate(moment: Date): string {
  return new Date(moment.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

/** 30 Nov + 3 months is the last day of February, not 2 March. */
function addMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split('-').map(Number) as [number, number, number];
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}
