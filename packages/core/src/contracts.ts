/**
 * The shared language of SadakSetu. FROZEN: changing this file affects all four
 * teammates, so it needs its own PR agreed by everyone (see AGENTS.md).
 *
 * Time: every `t` is seconds since the ride started. Camera, GPS and motion share it.
 */
import { z } from 'zod';

const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
const seconds = z.number().min(0).max(24 * 3600);

/** One accelerometer reading. `vertical` is acceleration along gravity, in m/s², gravity removed. */
export const MotionSample = z.object({
  t: seconds,
  vertical: z.number(),
  /** Total rotation speed in degrees per second. High when someone is holding the phone. */
  rotation: z.number().min(0),
});
export type MotionSample = z.infer<typeof MotionSample>;

export const LocationSample = z.object({
  t: seconds,
  lat,
  lng,
  accuracy: z.number().min(0),
  /** m/s. null when the phone does not know. */
  speed: z.number().min(0).nullable(),
});
export type LocationSample = z.infer<typeof LocationSample>;

export const ImpactKind = z.enum(['pothole', 'speed_breaker', 'handling']);
export type ImpactKind = z.infer<typeof ImpactKind>;

/** A jolt felt by the phone. */
export const VibrationEvent = z.object({
  id: z.string().min(1).max(64),
  t: seconds,
  lat: lat.nullable(),
  lng: lng.nullable(),
  speed: z.number().min(0).nullable(),
  score: z.number().int().min(1).max(100),
  kind: ImpactKind,
});
export type VibrationEvent = z.infer<typeof VibrationEvent>;

export const DamageClass = z.enum(['pothole', 'crack']);
export type DamageClass = z.infer<typeof DamageClass>;

/** A box drawn by the camera model. x, y, w, h are 0..1 of the frame; x, y is the top-left corner. */
export const VisionBox = z.object({
  cls: DamageClass,
  confidence: z.number().min(0).max(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0).max(1),
  h: z.number().min(0).max(1),
});
export type VisionBox = z.infer<typeof VisionBox>;

/** One camera frame with at least one box. The photo itself never leaves the phone. */
export const VisionEvent = z.object({
  id: z.string().min(1).max(64),
  t: seconds,
  lat: lat.nullable(),
  lng: lng.nullable(),
  boxes: z.array(VisionBox).min(1).max(50),
});
export type VisionEvent = z.infer<typeof VisionEvent>;

/** What the phone uploads. `batchId` makes retries safe: the server stores each batch once. */
export const RideBatch = z.object({
  batchId: z.string().min(8).max(64),
  rideId: z.string().min(8).max(64),
  vehicle: z.enum(['bus', 'truck', 'bike', 'walk']),
  startedAt: z.iso.datetime(),
  /** true for replays and shake-the-phone demos. Shown as DEMO everywhere. */
  demo: z.boolean(),
  track: z.array(LocationSample).max(5000),
  vibration: z.array(VibrationEvent).max(500),
  vision: z.array(VisionEvent).max(500),
});
export type RideBatch = z.infer<typeof RideBatch>;

export const Sensor = z.enum(['camera', 'vibration']);
export type Sensor = z.infer<typeof Sensor>;

/** One damaged spot on the road, after both sensors have been compared. */
export const Defect = z.object({
  id: z.string(),
  segmentId: z.string().nullable(),
  lat,
  lng,
  cls: DamageClass,
  /** 0..10 */
  severity: z.number().min(0).max(10),
  /** confirmed = camera AND vibration agree. needs_review = only one of them saw it. */
  status: z.enum(['confirmed', 'needs_review', 'repaired']),
  sensors: z.array(Sensor).min(1),
  firstSeen: z.iso.datetime(),
  lastSeen: z.iso.datetime(),
  /** How many separate rides saw it. */
  passes: z.number().int().min(1),
  demo: z.boolean(),
});
export type Defect = z.infer<typeof Defect>;

/** The fixed facts about 100 metres of road. */
export const RoadSegment = z.object({
  id: z.string(),
  road: z.string(),
  /** [lng, lat] pairs, GeoJSON order. */
  path: z.array(z.tuple([lng, lat])).min(2),
  busRoute: z.boolean(),
  nearSchool: z.boolean(),
  nearHospital: z.boolean(),
  /** Date of last resurfacing, or null when unknown. */
  resurfacedOn: z.iso.date().nullable(),
  contractor: z.string().nullable(),
  /** Months after resurfacing during which the contractor must repair for free. */
  liabilityMonths: z.number().int().min(0),
});
export type RoadSegment = z.infer<typeof RoadSegment>;

/** A segment plus everything we worked out about it. This is what the map draws. */
export const ScoredSegment = RoadSegment.extend({
  /** 0 (broken) .. 100 (perfect). PCI-style, not a certified PCI survey. */
  score: z.number().int().min(0).max(100),
  defectCount: z.number().int().min(0),
  priority: z.number().min(0),
  /** Plain-language reason for the rank. */
  reason: z.string(),
  /** Estimated repair cost in rupees. */
  repairCost: z.number().int().min(0),
  oldestDefect: z.iso.datetime().nullable(),
});
export type ScoredSegment = z.infer<typeof ScoredSegment>;

export const RideResult = z.object({
  duplicate: z.boolean(),
  defects: z.array(Defect),
  changedSegments: z.array(ScoredSegment),
});
export type RideResult = z.infer<typeof RideResult>;

/** Sent over GET /api/live, as SSE event "update". */
export const LiveUpdate = RideResult.omit({ duplicate: true });
export type LiveUpdate = z.infer<typeof LiveUpdate>;
