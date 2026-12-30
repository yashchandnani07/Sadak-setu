// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import type { RideBatch } from '@sadaksetu/core';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test, vi } from 'vitest';
import RidePage from '../apps/web/src/features/ride/RidePage';
import { createRideQueue } from '../apps/web/src/features/ride/queue';
import { type MotionReading, toMotionSample } from '../apps/web/src/features/ride/sensors';
import type { SendResult } from '../apps/web/src/lib/api';
import { batch } from './helpers';

let db = 0;
const name = () => `queue-test-${++db}`;

describe('offline queue', () => {
  test('keeps rides with no network, then sends each once, oldest first', async () => {
    let online = false;
    const sent: string[] = [];
    const queue = createRideQueue({
      dbName: name(),
      send: async (b: RideBatch): Promise<SendResult> => (online ? (sent.push(b.batchId), 'stored') : 'retry'),
    });
    const batches = [batch(), batch(), batch()];
    for (const b of batches) await queue.add(b);
    await queue.flush();
    expect(await queue.pending()).toBe(3);
    online = true;
    await queue.flush();
    expect(sent).toEqual(batches.map((b) => b.batchId));
    expect(await queue.pending()).toBe(0);
  });
  test('rides survive closing the app', async () => {
    const dbName = name();
    await createRideQueue({ dbName, send: async () => 'retry' }).add(batch());
    expect(await createRideQueue({ dbName, send: async () => 'retry' }).pending()).toBe(1);
  });
  test('two flushes at the same time do not send twice', async () => {
    const send = vi.fn(async (): Promise<SendResult> => {
      await new Promise((r) => setTimeout(r, 20));
      return 'stored';
    });
    const queue = createRideQueue({ dbName: name(), send });
    await queue.add(batch());
    await Promise.all([queue.flush(), queue.flush()]);
    expect(send).toHaveBeenCalledTimes(1);
  });
  test('a rejected ride does not block the ones behind it', async () => {
    const [bad, good] = [batch(), batch()];
    const sent: string[] = [];
    const queue = createRideQueue({
      dbName: name(),
      send: async (b) => (b.batchId === bad.batchId ? 'rejected' : (sent.push(b.batchId), 'stored')),
    });
    await queue.add(bad);
    await queue.add(good);
    await queue.flush();
    expect(sent).toEqual([good.batchId]);
    expect(await queue.pending()).toBe(0);
  });
});

describe('motion readings', () => {
  const G = 9.81;
  const reading = (a: [number, number, number], g: [number, number, number]): MotionReading => ({
    acceleration: { x: a[0], y: a[1], z: a[2] },
    accelerationIncludingGravity: { x: a[0] + g[0], y: a[1] + g[1], z: a[2] + g[2] },
    rotationRate: { alpha: 3, beta: 4, gamma: 0 },
  });
  test('a 5 m/s² bump reads the same however the phone is mounted', () => {
    const c = Math.SQRT1_2;
    for (const g of [[0, 0, G], [0, G, 0], [G, 0, 0], [0, G * c, G * c], [0, 0, -G]] as [number, number, number][]) {
      const bump = g.map((v) => (v / G) * 5) as [number, number, number];
      const s = toMotionSample(reading(bump, g), 1.5)!;
      expect(s.vertical).toBeCloseTo(5, 5);
      expect(s.t).toBe(1.5);
      expect(s.rotation).toBeCloseTo(5, 5);
    }
  });
  test('sideways movement is not a bump', () => {
    expect(toMotionSample(reading([7, 0, 0], [0, 0, G]), 0)!.vertical).toBeCloseTo(0, 5);
  });
  test('phones with no usable sensor give null, not NaN', () => {
    expect(toMotionSample({ acceleration: null, accelerationIncludingGravity: null, rotationRate: null }, 0)).toBeNull();
    const empty = { x: null, y: null, z: null };
    expect(toMotionSample({ acceleration: empty, accelerationIncludingGravity: empty, rotationRate: null }, 0)).toBeNull();
  });
});

test('the ride screen offers a real ride and a replay', async () => {
  render(<MemoryRouter><RidePage /></MemoryRouter>);
  expect(await screen.findByRole('button', { name: /start ride/i })).toBeEnabled();
  expect(screen.getByRole('button', { name: /replay/i })).toBeEnabled();
});
