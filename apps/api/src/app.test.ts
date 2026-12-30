import { ScoredSegment } from '@sadaksetu/core';
import { expect, test } from 'vitest';
import { z } from 'zod';
import { createApp } from './app';

test('serves the seeded road, worst segment first', async () => {
  const { app, close } = createApp({ dbPath: ':memory:', seed: true });
  const segments = z.array(ScoredSegment).parse(await (await app.request('/api/segments')).json());
  expect(segments).toHaveLength(64);
  expect(segments[0]!.priority).toBeGreaterThan(segments[63]!.priority);
  close();
});

test('unknown routes are 404', async () => {
  const { app, close } = createApp({ dbPath: ':memory:', seed: false });
  expect((await app.request('/api/nope')).status).toBe(404);
  close();
});
