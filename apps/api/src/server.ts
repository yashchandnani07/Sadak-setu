import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 8787);
const { app: api, close } = createApp({ dbPath: process.env.DB_PATH ?? 'sadaksetu.db', seed: true });

const site = new Hono();
const dist = fileURLToPath(new URL('../../web/dist', import.meta.url));
if (existsSync(dist)) {
  const index = readFileSync(`${dist}/index.html`, 'utf8');
  site.use('*', async (c, next) => (c.req.path.startsWith('/api/') ? api.fetch(c.req.raw) : next()));
  site.use('*', serveStatic({ root: relative(process.cwd(), dist) }));
  site.get('*', (c) => c.html(index));
} else {
  site.route('/', api);
}

const server = serve({ fetch: site.fetch, port }, () => console.log(`SadakSetu on http://localhost:${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    close();
    process.exit(0);
  });
}
