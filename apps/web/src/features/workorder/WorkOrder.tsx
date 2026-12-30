import type { Defect, ScoredSegment } from '@sadaksetu/core';

export interface WorkOrderProps {
  segment: ScoredSegment;
  /** Only the defects on this segment. */
  defects: Defect[];
  /** true when the contractor must repair this for free. */
  contractorPays: boolean;
  date: Date;
}

/** STUB, issue #8 (Abhishek). */
export function WorkOrder({ segment }: WorkOrderProps) {
  return <h1>{segment.road}</h1>;
}
