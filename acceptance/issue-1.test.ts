import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Defect, LiveUpdate, RideResult, type ScoredSegment, type VibrationEvent, type VisionEvent, fuse } from '@sadaksetu/core';
import { demoSegments } from '@sadaksetu/core/fixtures';
import { describe, expect, test } from 'vitest';
import { createApp } from '../apps/api/src/app';
import { batch } from './helpers';

const [lng, lat] = demoSegments[20]!.path[1]!;
const felt = (over: Partial<VibrationEvent> = {}): VibrationEvent => ({ id: 'v1', t: 12, lat, lng, speed: 8, score: 80, kind: 'pothole', ...over });
const seen = (over: Partial<VisionEvent> = {}): VisionEvent => ({
  id: 'c1', t: 10.5, lat, lng, boxes: [{ cls: 'pothole', confidence: 0.8, x: 0.4, y: 0.6, w: 0.2, h: 0.1 }], ...over,
});

describe('fuse: two sensors, one answer', () => {
  test('camera first, jolt within 4 seconds = one confirmed defect', () => {
    const out = fuse({ vibration: [felt()], vision: [seen()] });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ status: 'confirmed', cls: 'pothole' });
    expect([...out[0]!.sensors].sort()).toEqual(['camera', 'vibration']);
  });
  test('only one sensor = needs review', () => {
    expect(fuse({ vibration: [felt()], vision: [] })).toMatchObject([{ status: 'needs_review', sensors: ['vibration'] }]);
    expect(fuse({ vibration: [], vision: [seen()] })).toMatchObject([{ status: 'needs_review', sensors: ['camera'] }]);
  });
  test('a jolt 10 seconds later, or before the camera saw it, is not the same thing', () => {
    for (const t of [20.6, 8]) {
      const out = fuse({ vibration: [felt({ t })], vision: [seen()] });
      expect(out).toHaveLength(2);
      expect(out.every((s) => s.status === 'needs_review')).toBe(true);
    }
  });
  test('speed breakers and phone handling are never defects', () => {
    expect(fuse({ vibration: [felt({ kind: 'speed_breaker' }), felt({ id: 'v2', t: 30, kind: 'handling' })], vision: [] })).toEqual([]);
  });
  test('the same pothole in several frames is one defect', () => {
    const vision = [10, 10.4, 10.8, 11.2].map((t, i) => seen({ id: `c${i}`, t }));
    expect(fuse({ vibration: [felt()], vision })).toHaveLength(1);
  });
  test('two separate potholes give two confirmed defects', () => {
    const out = fuse({ vibration: [felt(), felt({ id: 'v2', t: 42 })], vision: [seen(), seen({ id: 'c2', t: 40 })] });
    expect(out.map((s) => s.status)).toEqual(['confirmed', 'confirmed']);
  });
  test('harder hits are more severe, and severity stays within 0..10', () => {
    const at = (score: number) => fuse({ vibration: [felt({ score })], vision: [seen()] })[0]!.severity;
    expect(at(95)).toBeGreaterThan(at(30));
    expect(at(1)).toBeGreaterThanOrEqual(0);
    expect(at(100)).toBeLessThanOrEqual(10);
  });
  test('sightings without a location are dropped', () => {
    expect(fuse({ vibration: [felt({ lat: null, lng: null })], vision: [] })).toEqual([]);
  });
});

const open = (dbPath = ':memory:') => createApp({ dbPath, seed: false, now: () => new Date('2026-12-31T06:30:00Z') });
const post = (app: ReturnType<typeof open>['app'], body: unknown) =>
  app.request('/api/rides', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const json = async <T>(r: Response | Promise<Response>) => (await (await r).json()) as T;

describe('POST /api/rides', () => {
  test('stores a confirmed defect on the right segment and lowers its score', async () => {
    const { app, close } = open();
    const response = await post(app, batch({ vibration: [felt()], vision: [seen()] }));
    expect(response.status).toBe(201);
    const result = RideResult.parse(await response.json());
    expect(result.duplicate).toBe(false);
    expect(result.defects).toMatchObject([{ status: 'confirmed', segmentId: demoSegments[20]!.id, passes: 1, demo: true }]);
    expect(result.changedSegments.map((s) => s.id)).toEqual([demoSegments[20]!.id]);
    const segments = await json<ScoredSegment[]>(app.request('/api/segments'));
    expect(segments[0]!.id).toBe(demoSegments[20]!.id);
    expect(segments[0]!.score).toBeLessThan(100);
    close();
  });
  test('sending the same batch twice changes nothing', async () => {
    const { app, close } = open();
    const b = batch({ vibration: [felt()], vision: [seen()] });
    await post(app, b);
    const again = await post(app, b);
    expect(again.status).toBe(200);
    expect(RideResult.parse(await again.json()).duplicate).toBe(true);
    expect(await json<Defect[]>(app.request('/api/defects'))).toMatchObject([{ passes: 1 }]);
    close();
  });
  test('a second ride over the same spot (within 10 m) updates it instead of adding another', async () => {
    const { app, close } = open();
    await post(app, batch({ vibration: [felt()], vision: [] }));
    await post(app, batch({ vibration: [felt({ lat: lat + 0.00005 })], vision: [seen({ lat: lat + 0.00005 })] }));
    const defects = await json<Defect[]>(app.request('/api/defects'));
    expect(defects).toHaveLength(1);
    expect(defects[0]).toMatchObject({ passes: 2, status: 'confirmed' });
    close();
  });
  test('far from the demo road the defect is kept with no segment', async () => {
    const { app, close } = open();
    const result = RideResult.parse(await json(post(app, batch({ vibration: [felt({ lat: 19.9, lng: 75.3 })] }))));
    expect(result.defects).toMatchObject([{ segmentId: null }]);
    expect(result.changedSegments).toEqual([]);
    close();
  });
  test('bad input is refused with 400, never 500', async () => {
    const { app, close } = open();
    expect((await post(app, { hello: 'world' })).status).toBe(400);
    expect((await post(app, batch({ vibration: [felt({ lat: 999 })] }))).status).toBe(400);
    expect((await app.request('/api/rides', { method: 'POST', body: '{broken' })).status).toBe(400);
    close();
  });
  test('uploads over 2 MB are refused with 413', async () => {
    const { app, close } = open();
    expect((await post(app, { junk: 'x'.repeat(2.1 * 1024 * 1024) })).status).toBe(413);
    close();
  });
  test('defects survive a restart', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sadaksetu-'));
    const first = open(join(dir, 'test.db'));
    await post(first.app, batch({ vibration: [felt()], vision: [seen()] }));
    first.close();
    const second = open(join(dir, 'test.db'));
    expect(await json<Defect[]>(second.app.request('/api/defects'))).toHaveLength(1);
    second.close();
    rmSync(dir, { recursive: true });
  });
});

test('GET /api/live pushes each new defect to listeners', async () => {
  const { app, close } = open();
  const response = await app.request('/api/live');
  expect(response.headers.get('content-type')).toContain('text/event-stream');
  const reader = response.body!.getReader();
  await post(app, batch({ vibration: [felt()], vision: [seen()] }));
  const decoder = new TextDecoder();
  let text = '';
  const deadline = Date.now() + 3000;
  while (!/event: ?update[\s\S]*?\n\n/.test(text) && Date.now() < deadline) {
    const chunk = await Promise.race([reader.read(), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
    if (!chunk || chunk.done) break;
    text += decoder.decode(chunk.value, { stream: true });
  }
  const block = text.split('\n\n').find((b) => /event: ?update/.test(b));
  const data = block?.split('\n').find((l) => l.startsWith('data:'))?.slice(5);
  expect(LiveUpdate.parse(JSON.parse(data ?? 'null')).defects).toHaveLength(1);
  await reader.cancel();
  close();
});
