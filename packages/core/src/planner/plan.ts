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

/** Is this damaged segment still inside its contractor's defect liability period? STUB, issue #6. */
export function contractorMustFix(_segment: ScoredSegment, _today: Date): boolean {
  return false;
}

/** The best set of repairs for this many rupees. STUB, issue #6 (Tanmay). */
export function planRepairs(_segments: ScoredSegment[], _budget: number, _today: Date): RepairPlan {
  return { fixNow: [], contractorFixes: [], spent: 0, priorityFixed: 0 };
}

/** What the same repair costs now and after the monsoon. STUB, issue #6 (Tanmay). */
export function costOfWaiting(segment: ScoredSegment): WaitingCost {
  return { now: segment.repairCost, afterMonsoon: segment.repairCost, extra: 0 };
}
