import type { Defect, RideBatch } from '@sadaksetu/core';
import { expect, test } from 'vitest';
import { createApp } from './app';

const NOW = '2026-12-31T06:30:00.000Z';
const open = () => createApp({ dbPath: ':memory:', seed: false, now: () => new Date(NOW) });
let n = 0;
const ride = (over: Partial<RideBatch> = {}): RideBatch => ({
  batchId: `unit-batch-${++n}`, rideId: 'unit-ride-1', vehicle: 'bus', startedAt: '2026-12-31T05:00:00.000Z', demo: true,
  track: [], vision: [],
  vibration: [{ id: 'v1', t: 60, lat: 18.622573, lng: 73.818212, speed: 8, score: 80, kind: 'pothole' }],
  ...over,
});
async function send(app: ReturnType<typeof open>['app'], batch: RideBatch): Promise<Defect> {
  await app.request('/api/rides', { method: 'POST', body: JSON.stringify(batch) });
  return ((await (await app.request('/api/defects')).json()) as Defect[])[0]!;
}

test('several uploads from one ride count as one pass', async () => {
  const { app, close } = open();
  await send(app, ride());
  expect((await send(app, ride())).passes).toBe(1);
  expect((await send(app, ride({ rideId: 'unit-ride-2' }))).passes).toBe(2);
  close();
});

test('uses the time of the ride, not of the upload', async () => {
  const { app, close } = open();
  expect((await send(app, ride())).firstSeen).toBe('2026-12-31T05:01:00.000Z');
  close();
});

test('a phone with a wrong clock cannot create a very old or future defect', async () => {
  for (const startedAt of ['1970-01-01T00:00:00.000Z', '2030-01-01T00:00:00.000Z']) {
    const { app, close } = open();
    expect((await send(app, ride({ startedAt }))).firstSeen).toBe(NOW);
    close();
  }
});

test('a real ride removes the demo mark, a demo ride does not add it back', async () => {
  const { app, close } = open();
  await send(app, ride());
  expect((await send(app, ride({ demo: false }))).demo).toBe(false);
  expect((await send(app, ride()))!.demo).toBe(false);
  close();
});
