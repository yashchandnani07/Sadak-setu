import { rankSegments, scoreSegment } from '@sadaksetu/core';
import { Hono } from 'hono';
import { ridesRoutes } from './rides';
import { Store } from './store';

export interface AppOptions {
  dbPath: string;
  /** Fill an empty database with the demo road. */
  seed: boolean;
  now?: () => Date;
}

export function createApp({ dbPath, seed, now = () => new Date() }: AppOptions) {
  const store = new Store(dbPath, seed);
  const app = new Hono();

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
