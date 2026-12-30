import { contractorMustFix } from '@sadaksetu/core';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { type RoadData, loadRoad } from '../../lib/api';
import { WorkOrder } from './WorkOrder';

/** Finds the segment in the address and hands it to <WorkOrder>. Finished; issue #8 edits WorkOrder.tsx. */
export default function WorkOrderPage() {
  const { segmentId } = useParams();
  const [road, setRoad] = useState<RoadData | null>(null);
  useEffect(() => void loadRoad().then(setRoad), []);

  if (!road) return <p className="page muted">Loading…</p>;
  const segment = road.segments.find((s) => s.id === segmentId);
  if (!segment) return <p className="page">We could not find this road. <Link to="/map">Back to the map</Link></p>;

  const today = new Date();
  return (
    <main className="page">
      <WorkOrder
        segment={segment}
        defects={road.defects.filter((d) => d.segmentId === segment.id && d.status !== 'repaired')}
        contractorPays={contractorMustFix(segment, today)}
        date={today}
      />
    </main>
  );
}
