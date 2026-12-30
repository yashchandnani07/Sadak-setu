import { type ScoredSegment, costOfWaiting } from '@sadaksetu/core';
import { Link } from 'react-router';
import { ScoreStone } from '../../app/ScoreStone';
import { rupees } from './format';

export interface SelectedCardProps {
  segment: ScoredSegment;
  /** true when the contractor must repair this for free. */
  contractorPays: boolean;
  onClose: () => void;
}

export function SelectedCard({ segment, contractorPays, onClose }: SelectedCardProps) {
  const cost = costOfWaiting(segment);
  return (
    <section className="selected-card" aria-label="Selected road">
      <div className="selected-head">
        <ScoreStone score={segment.score} />
        <div>
          <h2>{segment.road}</h2>
          <p className="muted">{segment.reason}</p>
        </div>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {contractorPays && <p>{segment.contractor} must repair this for free.</p>}
      {segment.repairCost > 0 && !contractorPays && (
        <p>
          <strong>{rupees(cost.now)}</strong> now
          {cost.extra > 0 && <>, <strong>{rupees(cost.afterMonsoon)}</strong> after the monsoon</>}
          <span className="muted"> (estimate)</span>
        </p>
      )}
      {segment.defectCount > 0 && <Link className="button" to={`/work-order/${segment.id}`}>Open work order</Link>}
    </section>
  );
}
