import { type LiveUpdate, rankSegments } from '@sadaksetu/core';
import type { RoadData } from '../../lib/api';

/** Merges a live update into what the map shows, without changing `road`. */
export function applyUpdate(road: RoadData, update: LiveUpdate): RoadData {
  return {
    ...road,
    segments: rankSegments(mergeById(road.segments, update.changedSegments)),
    defects: mergeById(road.defects, update.defects),
  };
}

function mergeById<T extends { id: string }>(old: T[], changed: T[]): T[] {
  const byId = new Map(old.map((item) => [item.id, item]));
  for (const item of changed) byId.set(item.id, item);
  return [...byId.values()];
}
