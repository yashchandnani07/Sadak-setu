import type { Defect, RideBatch } from '../contracts';

/** What fuse() knows before a defect is stored: no id, segment or history yet. */
export type Sighting = Pick<Defect, 'lat' | 'lng' | 'cls' | 'severity' | 'status' | 'sensors'> & {
  t: number;
};

/**
 * Compares what the camera saw with what the phone felt.
 *
 * STUB, issue #1 (Yash). The rules are written in the issue.
 */
export function fuse(_batch: Pick<RideBatch, 'vibration' | 'vision'>): Sighting[] {
  return [];
}
