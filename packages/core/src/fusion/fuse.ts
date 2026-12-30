import type { Defect, RideBatch, VibrationEvent, VisionBox, VisionEvent } from '../contracts';
import { metresBetween } from '../geo';

/** What fuse() knows before a defect is stored: no id, segment or history yet. */
export type Sighting = Pick<Defect, 'lat' | 'lng' | 'cls' | 'severity' | 'status' | 'sensors'> & {
  t: number;
};

export const FUSION_RULES = {
  /** The camera looks ahead, so the wheel hits the pothole this many seconds later at most. */
  maxSecondsToHit: 4,
  /** Frames closer than this in time and place show the same damage. */
  sameSpotSeconds: 1.5,
  sameSpotMetres: 15,
  /** A longer run of frames is a new sighting, or one bad stretch would hide several potholes. */
  maxGroupSeconds: 3,
} as const;

/** The same damage seen in one or more camera frames, in time order. */
type FrameGroup = [VisionEvent, ...VisionEvent[]];

/**
 * Compares what the camera saw with what the phone felt.
 * Both agree = confirmed. Only one of them = needs review.
 */
export function fuse(batch: Pick<RideBatch, 'vibration' | 'vision'>): Sighting[] {
  const waiting = groupFrames(batch.vision);
  const jolts = batch.vibration.filter((v) => v.kind === 'pothole').sort((a, b) => a.t - b.t);

  const sightings: (Sighting | null)[] = jolts.map((jolt) => {
    // Potholes are hit in the order they were seen, so take the earliest match.
    const match = waiting.findIndex((group) => group.some((frame) => isJustBefore(frame, jolt)));
    const group = match >= 0 ? waiting.splice(match, 1)[0]! : null;
    return fromJolt(jolt, group);
  });
  sightings.push(...waiting.map(fromCamera));

  return sightings.filter((s) => s !== null).sort((a, b) => a.t - b.t);
}

function isJustBefore(frame: VisionEvent, jolt: VibrationEvent): boolean {
  const wait = jolt.t - frame.t;
  return wait >= 0 && wait <= FUSION_RULES.maxSecondsToHit;
}

function groupFrames(frames: VisionEvent[]): FrameGroup[] {
  const groups: FrameGroup[] = [];
  for (const frame of [...frames].sort((a, b) => a.t - b.t)) {
    const group = groups.at(-1);
    if (group && belongsTo(group, frame)) group.push(frame);
    else groups.push([frame]);
  }
  return groups;
}

function belongsTo(group: FrameGroup, frame: VisionEvent): boolean {
  const last = group.at(-1)!;
  if (frame.t - last.t > FUSION_RULES.sameSpotSeconds) return false;
  if (frame.t - group[0].t > FUSION_RULES.maxGroupSeconds) return false;
  const [a, b] = [place(last), place(frame)];
  return !a || !b || metresBetween(a.lat, a.lng, b.lat, b.lng) <= FUSION_RULES.sameSpotMetres;
}

function fromJolt(jolt: VibrationEvent, group: FrameGroup | null): Sighting | null {
  const where = place(jolt) ?? (group && lastPlace(group));
  if (!where) return null;
  return {
    ...where,
    t: jolt.t,
    cls: group ? bestBox(group).cls : 'pothole',
    severity: jolt.score / 10,
    status: group ? 'confirmed' : 'needs_review',
    sensors: group ? ['camera', 'vibration'] : ['vibration'],
  };
}

function fromCamera(group: FrameGroup): Sighting | null {
  const where = lastPlace(group);
  if (!where) return null;
  const box = bestBox(group);
  return {
    ...where,
    t: group.at(-1)!.t,
    cls: box.cls,
    // A photo cannot say how hard the hit is: go by size, from 2 to 6 out of 10.
    severity: Math.round(Math.min(6, 2 + box.w * box.h * 20) * 10) / 10,
    status: 'needs_review',
    sensors: ['camera'],
  };
}

function bestBox(group: FrameGroup): VisionBox {
  return group.flatMap((frame) => frame.boxes).reduce((a, b) => (b.confidence > a.confidence ? b : a));
}

function place({ lat, lng }: { lat: number | null; lng: number | null }): { lat: number; lng: number } | null {
  return lat === null || lng === null ? null : { lat, lng };
}

function lastPlace(group: FrameGroup): { lat: number; lng: number } | null {
  return group.map(place).filter((p) => p !== null).at(-1) ?? null;
}
