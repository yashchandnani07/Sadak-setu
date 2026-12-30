import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { InferenceSession, Tensor } from 'onnxruntime-web';
import { describe, expect, test } from 'vitest';
import { type DecodeOptions, decodeYolo } from '../apps/web/src/features/vision/decode';

const options: DecodeOptions = {
  classes: 3, boxes: 5, inputSize: 640, frameWidth: 1280, frameHeight: 720,
  classMap: ['pothole', 'crack', null], minConfidence: 0.4, maxOverlap: 0.5,
};
/** Each row: centre x, centre y, width, height, then one score per class, in 640 px input space. */
function tensor(rows: number[][]): Float32Array {
  const out = new Float32Array(7 * 5);
  rows.forEach((row, box) => row.forEach((value, field) => (out[field * 5 + box] = value)));
  return out;
}

describe('decodeYolo', () => {
  test('undoes the letterbox padding', () => {
    // 1280x720 fits into 640 as 640x360 with 140 px of padding above and below.
    const [box] = decodeYolo(tensor([[320, 320, 64, 36, 0.9, 0, 0]]), options);
    expect(box).toMatchObject({ cls: 'pothole' });
    expect(box!.confidence).toBeCloseTo(0.9, 5);
    expect(box!.x).toBeCloseTo(0.45, 4);
    expect(box!.y).toBeCloseTo(0.45, 4);
    expect(box!.w).toBeCloseTo(0.1, 4);
    expect(box!.h).toBeCloseTo(0.1, 4);
  });
  test('portrait frames work too', () => {
    const [box] = decodeYolo(tensor([[320, 320, 36, 64, 0.9, 0, 0]]), { ...options, frameWidth: 720, frameHeight: 1280 });
    expect(box!.x).toBeCloseTo(0.45, 4);
    expect(box!.w).toBeCloseTo(0.1, 4);
  });
  test('merges overlapping boxes of one class, keeps other classes, most confident first', () => {
    const out = decodeYolo(tensor([
      [320, 320, 60, 60, 0.7, 0, 0], [322, 321, 60, 60, 0.9, 0, 0], [320, 320, 60, 60, 0, 0.8, 0], [100, 300, 40, 40, 0.5, 0, 0],
    ]), options);
    expect(out.map((b) => [b.cls, Math.round(b.confidence * 10)])).toEqual([['pothole', 9], ['crack', 8], ['pothole', 5]]);
  });
  test('drops weak boxes and ignored classes', () => {
    expect(decodeYolo(tensor([[320, 320, 60, 60, 0.39, 0, 0], [200, 300, 60, 60, 0, 0, 0.99]]), options)).toEqual([]);
  });
  test('boxes never leave the frame', () => {
    for (const b of decodeYolo(tensor([[5, 145, 60, 60, 0.9, 0, 0], [638, 498, 60, 60, 0.9, 0, 0]]), options)) {
      for (const v of [b.x, b.y, b.x + b.w, b.y + b.h]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1 + 1e-6);
      }
    }
  });
});

describe('the model file', () => {
  const dir = 'apps/web/public/models';
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.onnx')) : [];
  test('there is exactly one, small enough for a phone (15 MB)', () => {
    expect(files).toHaveLength(1);
    expect(statSync(`${dir}/${files[0]}`).size).toBeLessThan(15 * 1024 * 1024);
  });
  test('it really runs, and gives YOLO-shaped numbers', async () => {
    const session = await InferenceSession.create(new Uint8Array(readFileSync(`${dir}/${files[0]}`)));
    const size = JSON.parse(readFileSync(`${dir}/model.json`, 'utf8')).inputSize as number;
    const input = new Tensor('float32', new Float32Array(3 * size * size).fill(0.45), [1, 3, size, size]);
    const result = await session.run({ [session.inputNames[0]!]: input });
    const output = result[session.outputNames[0]!]!;
    expect(output.dims[0]).toBe(1);
    expect(output.dims[1]).toBeGreaterThanOrEqual(5);
    expect(output.dims[2]).toBeGreaterThan(500);
    expect((output.data as Float32Array).every(Number.isFinite)).toBe(true);
  }, 60_000);
  test('model.json says where it came from and under what licence', () => {
    const card = JSON.parse(readFileSync(`${dir}/model.json`, 'utf8'));
    expect(card).toMatchObject({ source: expect.stringMatching(/^https:\/\//), license: expect.any(String), classes: expect.any(Array) });
  });
});
