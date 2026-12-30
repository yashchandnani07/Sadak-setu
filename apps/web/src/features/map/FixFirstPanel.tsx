import type { RepairPlan, ScoredSegment } from '@sadaksetu/core';

export interface FixFirstPanelProps {
  /** Already ranked, worst first. */
  segments: ScoredSegment[];
  /** Rupees. */
  budget: number;
  onBudgetChange: (budget: number) => void;
  /** Worked out by planRepairs() for this budget. The panel only shows it. */
  plan: RepairPlan;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** STUB, issue #2 (Yash). */
export function FixFirstPanel(_props: FixFirstPanelProps) {
  return null;
}
