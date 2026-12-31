import { RideBatch } from '@sadaksetu/core';
import { demoSegments } from '@sadaksetu/core/fixtures';
import { expect, test } from 'vitest';
import { RideRecorder } from './recorder';
import { createReplay, placeAlong } from './replay';

const BOX = { cls: 'pothole', confidence: 0.8, x: 0.4, y: 0.6, w: 0.2, h: 0.1 } as const;

function record(sendJoltsAtOnce = false) {
  const batches: RideBatch[] = [];
  const recorder = new RideRecorder({
    demo: true, startedAt: new Date('2026-12-31T05:00:00Z'), sendJoltsAtOnce, onBatch: (b) => batches.push(b),
  });
  return { batches, recorder };
}

test('a replay finds potholes within 15 seconds and sends each one within 2', () => {
  const { batches, recorder } = record(true);
  const play = createReplay(recorder, 0);
  const sentAt: number[] = [];
  for (let t = 0; t <= 15; t += 0.1) {
    const before = batches.length;
    play(t);
    recorder.tick(t);
    // Only potholes make a pin. Speed breakers can wait for the next 10 second batch.
    const jolts = batches.slice(before).flatMap((b) => b.vibration).filter((jolt) => jolt.kind === 'pothole');
    for (const jolt of jolts) sentAt.push(t - jolt.t);
  }
  expect(recorder.potholes).toBeGreaterThanOrEqual(1);
  expect(Math.max(...sentAt)).toBeLessThan(2);
  for (const b of batches) expect(RideBatch.safeParse(b).success).toBe(true);
});

test('every jolt travels in the same batch as the camera frame before it', () => {
  const { batches, recorder } = record(true);
  const play = createReplay(recorder, 0);
  for (let t = 0; t <= 5.5; t += 0.1) play(t);
  const [batch] = batches.filter((b) => b.vibration.length > 0);
  expect(batch!.vision).toHaveLength(1);
  expect(batch!.vibration[0]!.t - batch!.vision[0]!.t).toBeCloseTo(1.5, 0);
});

test('a frame seen just before a cut is kept for the next batch', () => {
  const { batches, recorder } = record();
  recorder.addLocation({ t: 0, lat: 18.6, lng: 73.8, accuracy: 5, speed: 8 });
  recorder.addFrame(3, [BOX]);
  recorder.addFrame(9, [BOX]);
  recorder.tick(10);
  expect(batches[0]!.vision.map((v) => v.t)).toEqual([3]);
  recorder.finish(12);
  expect(batches[1]!.vision.map((v) => v.t)).toEqual([9]);
});

test('a real jolt counts during a replay', () => {
  const { recorder } = record(true);
  const play = createReplay(recorder, 0);
  let count = 0;
  for (let i = 0; i <= 60 * 9; i++) {
    const t = i / 60;
    play(t);
    // Calm phone, then one thump on the table at 7.5 s, between two replayed scenes.
    const thump = t >= 7.5 && t < 7.65 ? 24 * Math.sin((Math.PI * (t - 7.5)) / 0.08) : 0.1;
    if (i === 60 * 7) count = recorder.potholes;
    recorder.addMotion({ t, vertical: thump, rotation: 2 }, 'phone');
  }
  expect(recorder.potholes).toBeGreaterThan(count);
});

test('the pretend bus stays on the road and starts again at the end', () => {
  const road = demoSegments.flatMap((s) => s.path);
  expect(placeAlong(road, 0)).toEqual({ lng: road[0]![0], lat: road[0]![1] });
  const far = placeAlong(road, 1_000_000);
  expect(far.lat).toBeGreaterThan(18.6);
  expect(far.lat).toBeLessThan(18.65);
});
