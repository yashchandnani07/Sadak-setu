import { type LiveUpdate, planRepairs } from '@sadaksetu/core';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { FixFirstPanel } from './FixFirstPanel';
import { SelectedCard } from './SelectedCard';
import './map.css';
import { type RoadMap, createRoadMap } from './roadMap';
import { useRoad } from './useRoad';

const START_BUDGET = 500_000;
const NEWS_MS = 6000;

export default function MapPage() {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<RoadMap | null>(null);
  const [budget, setBudget] = useState(START_BUDGET);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [news, setNews] = useState<string | null>(null);

  const road = useRoad(
    useCallback((update: LiveUpdate) => {
      for (const defect of update.defects) map.current?.dropPin(defect);
      const where = update.changedSegments[0]?.road;
      setNews(`New report${where ? `: ${where}` : ''}`);
    }, []),
  );
  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setNews(null), NEWS_MS);
    return () => clearTimeout(timer);
  }, [news]);

  const plannedBudget = useDeferredValue(budget);
  const plan = useMemo(() => planRepairs(road?.segments ?? [], plannedBudget, new Date()), [road, plannedBudget]);
  const view = useMemo(
    () => road && {
      segments: road.segments,
      defects: road.defects,
      selectedId,
      plannedIds: new Set(plan.fixNow.map((s) => s.id)),
    },
    [road, selectedId, plan],
  );

  // Create the map once, as soon as there is something to draw.
  const latest = useRef(view);
  latest.current = view;
  const hasRoad = view !== null;
  useEffect(() => {
    if (!hasRoad || !container.current || !latest.current) return;
    let closed = false;
    createRoadMap(container.current, latest.current, setSelectedId)
      .then((created) => {
        if (closed) return created.destroy();
        map.current = created;
        if (latest.current) created.show(latest.current);
      })
      .catch((error) => console.error('The map could not start:', error));
    return () => {
      closed = true;
      map.current?.destroy();
      map.current = null;
    };
  }, [hasRoad]);

  useEffect(() => {
    if (view) map.current?.show(view);
  }, [view]);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    const segment = latest.current?.segments.find((s) => s.id === id);
    if (!segment) return;
    map.current?.flyTo(segment);
    // On a phone the list is below the map, so bring the map back into view.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selected = road?.segments.find((s) => s.id === selectedId);

  return (
    <main className="map-page">
      <div className="map-area">
        <div ref={container} className="map-canvas" role="region" aria-label="Road map" />
        {road && <p className="demo-badge map-badge">{road.offline ? 'Offline demo data' : 'Demo data'}</p>}
        <p className="map-news" role="status">{news}</p>
        {selected && (
          <SelectedCard
            segment={selected}
            contractorPays={plan.contractorFixes.some((s) => s.id === selected.id)}
            onClose={() => select(null)}
          />
        )}
      </div>
      <div className="map-panel">
        <h1>Which road first?</h1>
        {road ? (
          <FixFirstPanel
            segments={road.segments}
            budget={budget}
            onBudgetChange={setBudget}
            plan={plan}
            selectedId={selectedId}
            onSelect={select}
          />
        ) : (
          <p className="muted">Loading…</p>
        )}
      </div>
    </main>
  );
}
