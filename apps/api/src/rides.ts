import { Hono } from 'hono';
import type { Store } from './store';

/**
 * Ride uploads and live updates. STUB, issue #1 (Yash).
 *   POST /api/rides  takes a RideBatch, returns a RideResult
 *   GET  /api/live   is a server-sent event stream of LiveUpdate
 */
export function ridesRoutes(_store: Store, _now: () => Date): Hono {
  const routes = new Hono();
  routes.post('/rides', (c) => c.json({ error: 'Not built yet, see issue #1' }, 501));
  routes.get('/live', (c) => c.json({ error: 'Not built yet, see issue #1' }, 501));
  return routes;
}
