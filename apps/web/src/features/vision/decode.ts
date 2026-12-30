import type { DamageClass, VisionBox } from '@sadaksetu/core';

export interface DecodeOptions {
  /** Model output shape [1, 4 + classes, boxes], stored row by row. */
  classes: number;
  boxes: number;
  /** Square model input, for example 640. Box numbers are in these pixels. */
  inputSize: number;
  /** Original frame size. The frame was scaled to fit and centred, with padding ("letterbox"). */
  frameWidth: number;
  frameHeight: number;
  /** Model class number to our class. null means ignore it (a manhole, for example). */
  classMap: (DamageClass | null)[];
  minConfidence: number;
  /** Boxes of the same class overlapping more than this are the same object. */
  maxOverlap: number;
}

/** Turns raw YOLO numbers into clean boxes, most confident first. STUB, issue #4 (Tanmay). */
export function decodeYolo(_output: Float32Array, _options: DecodeOptions): VisionBox[] {
  return [];
}
