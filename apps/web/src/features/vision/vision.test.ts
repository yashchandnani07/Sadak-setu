import { afterEach, expect, test, vi } from 'vitest';
import { createVision, toModelInput } from './vision';

afterEach(() => vi.restoreAllMocks());

test('with no model the ride goes on: not ready, no boxes, no error', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  const vision = await createVision();
  expect(vision.ready).toBe(false);
  expect(await vision.detect({} as ImageBitmap)).toEqual([]);
  vision.close();
});

test('pixels are split into red, green and blue planes', () => {
  const input = toModelInput(new Uint8ClampedArray([255, 0, 51, 255, 0, 255, 102, 255]));
  expect([...input].map((v) => Math.round(v * 10) / 10)).toEqual([1, 0, 0, 1, 0.2, 0.4]);
});
