import type { LiveUpdate } from '@sadaksetu/core';
import type { RoadData } from '../../lib/api';

/** Merges a live update into what the map shows, without changing `road`. STUB, issue #2 (Yash). */
export function applyUpdate(road: RoadData, _update: LiveUpdate): RoadData {
  return road;
}
