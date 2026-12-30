/**
 * DEMO DATA. Road shapes, names, schools and hospitals come from OpenStreetMap
 * (© OpenStreetMap contributors, ODbL). Everything about condition is SIMULATED:
 * defects, resurfacing dates, bus-route flags and contractors are invented.
 */
import { z } from 'zod';
import { Defect, RoadSegment } from '../contracts';
import { rankSegments, scoreSegment } from '../scoring/score';
import defects from './defects.json' with { type: 'json' };
import segments from './segments.json' with { type: 'json' };

/** A fixed "today" so tests and screenshots never change. */
export const DEMO_NOW = new Date('2026-12-31T06:30:00.000Z');
export const demoSegments: RoadSegment[] = z.array(RoadSegment).parse(segments);
export const demoDefects: Defect[] = z.array(Defect).parse(defects);
export const demoScored = rankSegments(demoSegments.map((s) => scoreSegment(s, demoDefects, DEMO_NOW)));

export * from './signals';
