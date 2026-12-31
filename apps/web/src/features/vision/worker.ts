import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

/** Runs the model away from the ride screen, so the screen never freezes. See vision.ts. */
export type ToWorker = { id: number; model: string } | { id: number; pixels: Float32Array<ArrayBuffer>; size: number };
export type FromWorker = { id: number; error: string } | { id: number; output?: Float32Array<ArrayBuffer>; dims?: readonly number[] };

ort.env.wasm.wasmPaths = { wasm };
ort.env.wasm.numThreads = 1;

let session: ort.InferenceSession | undefined;

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  const reply = (message: FromWorker) => self.postMessage(message);
  try {
    if ('model' in data) {
      session = await ort.InferenceSession.create(data.model, { executionProviders: ['wasm'] });
      return reply({ id: data.id });
    }
    if (!session) throw new Error('The model is not loaded');
    const input = new ort.Tensor('float32', data.pixels, [1, 3, data.size, data.size]);
    const result = await session.run({ [session.inputNames[0]!]: input });
    const { data: output, dims } = result[session.outputNames[0]!]!;
    reply({ id: data.id, output: output as Float32Array<ArrayBuffer>, dims });
  } catch (error) {
    reply({ id: data.id, error: String(error) });
  }
};
