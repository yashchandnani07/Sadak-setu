import { rankSegments, scoreSegment } from '@sadaksetu/core';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { ridesRoutes } from './rides';
import type { Sql } from './sql';
import { Store } from './store';

export interface BuildOptions {
  /** Fill an empty database with the demo road. */
  seed: boolean;
  now?: () => Date;
}

/** The whole API. No Node or Cloudflare imports here, so it runs on both. */
export function buildApp(sql: Sql, { seed, now = () => new Date() }: BuildOptions) {
  const store = new Store(sql, seed);
  const app = new Hono();

  // The website is hosted on another address (Vercel), so browsers need permission to call us.
  app.use('/api/*', cors());

  app.get('/api/health', (c) => c.json({ ok: true }));
  app.get('/api/segments', (c) => {
    const defects = store.defects();
    return c.json(rankSegments(store.segments.map((s) => scoreSegment(s, defects, now()))));
  });
  app.get('/api/defects', (c) => c.json(store.defects()));
  app.route('/api', ridesRoutes(store, now));

  app.notFound((c) => c.json({ error: 'Not found' }, 404));
  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: 'Something went wrong' }, 500);
  });

  return { app, close: () => store.close() };
}
