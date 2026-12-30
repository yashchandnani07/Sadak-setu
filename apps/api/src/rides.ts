import {
  type Defect, type LiveUpdate, RideBatch, type RideResult, type Sighting,
  fuse, metresBetween, metresToPath, scoreSegment,
} from '@sadaksetu/core';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { streamSSE } from 'hono/streaming';
import type { Store } from './store';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const SAME_DEFECT_METRES = 10;
const ON_ROAD_METRES = 30;
const KEEP_ALIVE_MS = 15_000;
/** Rides older than this come from a phone with a wrong clock. */
const MAX_RIDE_AGE_MS = 30 * 24 * 3600 * 1000;

/**
 * Ride uploads and live updates.
 *   POST /api/rides  takes a RideBatch, returns a RideResult
 *   GET  /api/live   is a server-sent event stream of LiveUpdate
 */
export function ridesRoutes(store: Store, now: () => Date): Hono {
  const routes = new Hono();
  const listeners = new Set<(update: LiveUpdate) => void>();

  const limit = bodyLimit({
    maxSize: MAX_UPLOAD_BYTES,
    onError: (c) => c.json({ error: 'This ride is too big' }, 413),
  });

  routes.post('/rides', limit, async (c) => {
    const parsed = RideBatch.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'This is not a valid ride' }, 400);

    const result = saveRide(store, parsed.data, now());
    if (result.defects.length > 0) {
      const update: LiveUpdate = { defects: result.defects, changedSegments: result.changedSegments };
      for (const send of listeners) send(update);
    }
    return c.json(result, result.duplicate ? 200 : 201);
  });

  routes.get('/live', (c) =>
    streamSSE(c, async (stream) => {
      const send = (update: LiveUpdate) => {
        void stream.writeSSE({ event: 'update', data: JSON.stringify(update) });
      };
      listeners.add(send);
      stream.onAbort(() => {
        listeners.delete(send);
      });
      try {
        while (!stream.aborted && !stream.closed) {
          await stream.writeSSE({ event: 'ping', data: '' });
          await stream.sleep(KEEP_ALIVE_MS);
        }
      } finally {
        listeners.delete(send);
      }
    }),
  );

  return routes;
}

/** Stores one batch, all or nothing. */
function saveRide(store: Store, batch: RideBatch, now: Date): RideResult {
  return store.transaction(() => {
    if (!store.claimBatch(batch.batchId, now)) return { duplicate: true, defects: [], changedSegments: [] };

    const known = new Map(store.defects().map((d) => [d.id, d]));
    const touched = new Set<string>();
    for (const sighting of fuse(batch)) {
      const old = nearestKnown(sighting, known.values());
      const id = old?.id ?? crypto.randomUUID();
      const newRide = store.markSeen(id, batch.rideId);
      const seenAt = timeOf(batch, sighting, now);
      known.set(id, old ? merge(old, sighting, seenAt, newRide, batch.demo) : create(id, store, sighting, seenAt, batch.demo));
      touched.add(id);
    }

    const defects = [...touched].map((id) => known.get(id)!);
    for (const defect of defects) store.saveDefect(defect);

    const all = [...known.values()];
    const changed = new Set(defects.map((d) => d.segmentId));
    return {
      duplicate: false,
      defects,
      changedSegments: store.segments.filter((s) => changed.has(s.id)).map((s) => scoreSegment(s, all, now)),
    };
  });
}

function nearestKnown(sighting: Sighting, defects: Iterable<Defect>): Defect | null {
  let best: Defect | null = null;
  let bestMetres = SAME_DEFECT_METRES;
  for (const d of defects) {
    // A repaired spot that breaks again is new damage.
    if (d.cls !== sighting.cls || d.status === 'repaired') continue;
    const metres = metresBetween(d.lat, d.lng, sighting.lat, sighting.lng);
    if (metres <= bestMetres) [best, bestMetres] = [d, metres];
  }
  return best;
}

function create(id: string, store: Store, sighting: Sighting, seenAt: string, demo: boolean): Defect {
  const { t: _t, ...facts } = sighting;
  let segmentId: string | null = null;
  let bestMetres = ON_ROAD_METRES;
  for (const s of store.segments) {
    const metres = metresToPath(sighting.lat, sighting.lng, s.path);
    if (metres < bestMetres) [segmentId, bestMetres] = [s.id, metres];
  }
  return { id, segmentId, ...facts, firstSeen: seenAt, lastSeen: seenAt, passes: 1, demo };
}

function merge(old: Defect, sighting: Sighting, seenAt: string, newRide: boolean, demo: boolean): Defect {
  const sensors = [...new Set([...old.sensors, ...sighting.sensors])];
  return {
    ...old,
    sensors,
    status: sensors.length === 2 ? 'confirmed' : 'needs_review',
    severity: Math.max(old.severity, sighting.severity),
    firstSeen: seenAt < old.firstSeen ? seenAt : old.firstSeen,
    lastSeen: seenAt > old.lastSeen ? seenAt : old.lastSeen,
    passes: old.passes + (newRide ? 1 : 0),
    // Once a real ride has seen it, it is no longer only demo data.
    demo: old.demo && demo,
  };
}

/** When it was really seen, even if the phone was offline and uploaded much later. */
function timeOf(batch: RideBatch, sighting: Sighting, now: Date): string {
  const seen = Date.parse(batch.startedAt) + sighting.t * 1000;
  const believable = seen <= now.getTime() && now.getTime() - seen < MAX_RIDE_AGE_MS;
  return (believable ? new Date(seen) : now).toISOString();
}
