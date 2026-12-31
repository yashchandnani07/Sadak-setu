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

/** Turns raw YOLO numbers into clean boxes, most confident first. */
export function decodeYolo(output: Float32Array, options: DecodeOptions): VisionBox[] {
  const { classes, boxes, classMap, minConfidence, maxOverlap } = options;
  const found: VisionBox[] = [];
  for (let box = 0; box < boxes; box++) {
    let best = 0;
    for (let c = 1; c < classes; c++) {
      if (output[(4 + c) * boxes + box]! > output[(4 + best) * boxes + box]!) best = c;
    }
    const confidence = output[(4 + best) * boxes + box]!;
    const cls = classMap[best];
    if (!cls || !(confidence >= minConfidence)) continue;
    const [cx, cy, w, h] = [0, 1, 2, 3].map((field) => output[field * boxes + box]!) as [number, number, number, number];
    const placed = toFrame(cx, cy, w, h, options);
    if (placed) found.push({ cls, confidence: Math.min(1, confidence), ...placed });
  }

  found.sort((a, b) => b.confidence - a.confidence);
  const kept: VisionBox[] = [];
  for (const box of found) {
    if (!kept.some((k) => k.cls === box.cls && overlap(k, box) > maxOverlap)) kept.push(box);
  }
  return kept;
}

/** Undoes the letterbox and cuts the box at the frame edge. Returns null when nothing is left. */
function toFrame(cx: number, cy: number, w: number, h: number, o: DecodeOptions): Omit<VisionBox, 'cls' | 'confidence'> | null {
  const { width, height, left, top } = letterbox(o.frameWidth, o.frameHeight, o.inputSize);
  const x1 = clamp01((cx - w / 2 - left) / width);
  const y1 = clamp01((cy - h / 2 - top) / height);
  const x2 = clamp01((cx + w / 2 - left) / width);
  const y2 = clamp01((cy + h / 2 - top) / height);
  return x2 > x1 && y2 > y1 ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : null;
}

/** Where a frame sits inside the square model input: scaled to fit, centred. */
export function letterbox(frameWidth: number, frameHeight: number, inputSize: number) {
  const scale = inputSize / Math.max(frameWidth, frameHeight);
  const width = frameWidth * scale;
  const height = frameHeight * scale;
  return { width, height, left: (inputSize - width) / 2, top: (inputSize - height) / 2 };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Shared area divided by total area, 0 to 1. */
function overlap(a: VisionBox, b: VisionBox): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / (a.w * a.h + b.w * b.h - w * h);
}
