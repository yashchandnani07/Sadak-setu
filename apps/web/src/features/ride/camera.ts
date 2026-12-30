import type { VisionBox } from '@sadaksetu/core';
import { createVision } from '../vision/vision';

const FRAME_EVERY_MS = 500;

export interface Camera {
  stream: MediaStream;
  /** false when the pothole model is not available: the ride goes on with vibration only. */
  modelReady: boolean;
  stop(): void;
}

/** Looks for damage in at most 2 frames a second. Frames stay on this phone. Returns null with no camera. */
export async function startCamera(onBoxes: (boxes: VisionBox[]) => void): Promise<Camera | null> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
    });
  } catch {
    return null;
  }

  const vision = await createVision();
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const look = async () => {
    const began = performance.now();
    try {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const frame = await createImageBitmap(video);
        const boxes = await vision.detect(frame);
        frame.close();
        if (!stopped) onBoxes(boxes);
      }
    } catch (error) {
      console.warn('Skipped a camera frame:', error);
    }
    // Wait for the model to finish before the next frame, so a slow phone never falls behind.
    if (!stopped) timer = setTimeout(look, Math.max(0, FRAME_EVERY_MS - (performance.now() - began)));
  };
  if (vision.ready) {
    await video.play().catch(() => {});
    void look();
  }

  return {
    stream,
    modelReady: vision.ready,
    stop() {
      stopped = true;
      clearTimeout(timer);
      vision.close();
      stream.getTracks().forEach((track) => track.stop());
    },
  };
}
