import type { RepairPlan, ScoredSegment } from '@sadaksetu/core';
import { ScoreStone } from '../../app/ScoreStone';
import { roads, rupees } from './format';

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

const LIST_LENGTH = 10;
export const MAX_BUDGET = 1_000_000;
const BUDGET_STEP = 10_000;

export function FixFirstPanel({ segments, budget, onBudgetChange, plan, selectedId, onSelect }: FixFirstPanelProps) {
  return (
    <>
      <section className="budget">
        <div>
          <h2>Repair budget</h2>
          <output>{rupees(budget)}</output>
        </div>
        <input
          type="range"
          aria-label="Repair budget"
          aria-valuetext={rupees(budget)}
          min={0}
          max={MAX_BUDGET}
          step={BUDGET_STEP}
          value={budget}
          onChange={(event) => onBudgetChange(Number(event.target.value))}
        />
        <PlanSummary plan={plan} />
      </section>

      <section>
        <h2 id="fix-first">Fix first</h2>
        <ol className="fix-list" aria-labelledby="fix-first">
          {segments.slice(0, LIST_LENGTH).map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === selectedId} onClick={() => onSelect(s.id)}>
                <ScoreStone score={s.score} />
                <span>
                  <strong>{s.road}</strong>
                  <span className="muted">{s.reason}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function PlanSummary({ plan }: { plan: RepairPlan }) {
  return (
    <div aria-live="polite">
      {plan.fixNow.length > 0 ? (
        <p>
          <strong>{rupees(plan.spent)}</strong> fixes <strong>{roads(plan.fixNow.length)}</strong>.
        </p>
      ) : (
        <p>No repair fits this budget yet.</p>
      )}
      {plan.contractorFixes.length > 0 && (
        <p>
          <strong>{roads(plan.contractorFixes.length)}</strong> more, free: the contractor must repair them.
        </p>
      )}
    </div>
  );
}
