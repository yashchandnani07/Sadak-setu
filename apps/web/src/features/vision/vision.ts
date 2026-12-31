import type { VisionBox } from '@sadaksetu/core';
import { z } from 'zod';
import { decodeYolo, letterbox } from './decode';
import type { FromWorker, ToWorker } from './worker';

export interface Vision {
  /** false when the model could not load. The ride must continue with vibration only. */
  ready: boolean;
  /** Finds road damage in one camera frame, on this device. The frame is never uploaded. */
  detect(frame: ImageBitmap): Promise<VisionBox[]>;
  close(): void;
}

/** public/models/model.json. `classes` and `classMap` are in the order the model numbers them. */
const ModelCard = z.object({
  file: z.string().regex(/^[\w.-]+\.onnx$/),
  inputSize: z.number().int().positive(),
  minConfidence: z.number().min(0).max(1),
  classes: z.array(z.string()).min(1),
  classMap: z.array(z.enum(['pothole', 'crack']).nullable()),
});
type ModelCard = z.infer<typeof ModelCard>;

const MODELS = '/models';
const MAX_OVERLAP = 0.5;
/** A RideBatch frame may hold at most 50 boxes. */
const MAX_BOXES = 50;

/** Never throws: on any failure it returns ready = false. */
export async function createVision(): Promise<Vision> {
  try {
    return await loadVision();
  } catch (error) {
    console.warn('Pothole model not available, using vibration only:', error);
    return { ready: false, detect: async () => [], close: () => {} };
  }
}

async function loadVision(): Promise<Vision> {
  const card = await loadCard();
  const size = card.inputSize;
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot read camera frames');

  const model = startWorker();
  const run = async (pixels: Float32Array<ArrayBuffer>, frameWidth: number, frameHeight: number): Promise<VisionBox[]> => {
    const { output, dims } = await model.ask({ pixels, size });
    const [, fields, boxes] = dims as [number, number, number];
    if (fields !== 4 + card.classes.length) throw new Error('model.json does not match the model');
    return decodeYolo(output!, {
      classes: card.classes.length, boxes, inputSize: size, frameWidth, frameHeight,
      classMap: card.classMap, minConfidence: card.minConfidence, maxOverlap: MAX_OVERLAP,
    }).slice(0, MAX_BOXES);
  };
  try {
    await model.ask({ model: new URL(`${MODELS}/${card.file}`, location.href).href });
    // One practice run: "ready" must mean the model really works on this phone.
    await run(new Float32Array(3 * size * size), size, size);
  } catch (error) {
    model.stop();
    throw error;
  }

  let last: Promise<unknown> = Promise.resolve();
  let closed = false;
  return {
    ready: true,
    detect(frame) {
      // The model can only look at one frame at a time, so the next one waits.
      const next = last.then(async () => {
        if (closed) return [];
        const { width, height, left, top } = letterbox(frame.width, frame.height, size);
        context.fillStyle = 'rgb(114, 114, 114)'; // The padding colour used in training.
        context.fillRect(0, 0, size, size);
        context.drawImage(frame, left, top, width, height);
        const pixels = toModelInput(context.getImageData(0, 0, size, size).data);
        return run(pixels, frame.width, frame.height);
      });
      last = next.catch(() => {});
      return next.catch((error: unknown) => {
        console.warn('Skipped one camera frame:', error);
        return [];
      });
    },
    close() {
      closed = true;
      void last.then(() => model.stop());
    },
  };
}

type Reply = Exclude<FromWorker, { error: string }>;
type Question<T> = T extends unknown ? Omit<T, 'id'> : never;

/** The model runs in worker.ts. Each question gets its own answer, or an error if the worker breaks. */
function startWorker() {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const waiting = new Map<number, { resolve: (reply: Reply) => void; reject: (error: Error) => void }>();
  let nextId = 0;
  let broken: Error | null = null;
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    const question = waiting.get(data.id);
    waiting.delete(data.id);
    if ('error' in data) question?.reject(new Error(data.error));
    else question?.resolve(data);
  };
  worker.onerror = (event) => {
    broken = new Error(event.message || 'The model worker could not start');
    waiting.forEach(({ reject }) => reject(broken!));
    waiting.clear();
  };
  return {
    ask: (question: Question<ToWorker>) =>
      new Promise<Reply>((resolve, reject) => {
        if (broken) return reject(broken);
        const id = nextId++;
        waiting.set(id, { resolve, reject });
        worker.postMessage({ ...question, id }, 'pixels' in question ? [question.pixels.buffer] : []);
      }),
    stop: () => worker.terminate(),
  };
}

/** Remembers the card on the phone, because the model must also start with no signal. */
async function loadCard(): Promise<ModelCard> {
  const url = `${MODELS}/model.json`;
  const saved = 'caches' in globalThis ? await caches.open('model-card') : null;
  try {
    const response = await fetch(url);
    const card = ModelCard.parse(await response.clone().json());
    await saved?.put(url, response);
    return card;
  } catch (error) {
    const old = await saved?.match(url);
    if (!old) throw error;
    return ModelCard.parse(await old.json());
  }
}

/** RGBA bytes to the layout YOLO wants: all red values, then green, then blue, each 0 to 1. */
export function toModelInput(rgba: Uint8ClampedArray): Float32Array<ArrayBuffer> {
  const count = rgba.length / 4;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    for (let channel = 0; channel < 3; channel++) out[channel * count + i] = rgba[i * 4 + channel]! / 255;
  }
  return out;
}
