import { useEffect, useState } from 'react';
import { ScoreStone } from '../../app/ScoreStone';
import { type RoadData, loadRoad } from '../../lib/api';

/** STUB, issue #2 (Yash). Shows the ranked list only; the map comes with the issue. */
export default function MapPage() {
  const [road, setRoad] = useState<RoadData | null>(null);
  useEffect(() => void loadRoad().then(setRoad), []);

  return (
    <main className="page">
      <h1>Fix these first</h1>
      {road && <p className="demo-badge" style={{ justifySelf: 'start' }}>{road.offline ? 'Offline demo data' : 'Demo data'}</p>}
      {road?.segments.slice(0, 5).map((s) => (
        <article key={s.id} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <ScoreStone score={s.score} />
          <div>
            <h2>{s.road}</h2>
            <p className="muted">{s.reason}</p>
          </div>
        </article>
      ))}
    </main>
  );
}
