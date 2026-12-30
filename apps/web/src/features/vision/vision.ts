import type { VisionBox } from '@sadaksetu/core';

export interface Vision {
  /** false when the model could not load. The ride must continue with vibration only. */
  ready: boolean;
  /** Finds road damage in one camera frame, on this device. The frame is never uploaded. */
  detect(frame: ImageBitmap): Promise<VisionBox[]>;
  close(): void;
}

/** STUB, issue #4 (Tanmay). Must not throw: on any failure return ready = false. */
export async function createVision(): Promise<Vision> {
  return { ready: false, detect: async () => [], close: () => {} };
}
