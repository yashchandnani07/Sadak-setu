/**
 * Turns defects into one number per 100 m, and a reason a person can read.
 * Shared by the API, the map and the planner, so everyone shows the same number.
 */
import type { Defect, RoadSegment, ScoredSegment } from '../contracts';

/** Our own simple PCI-style weights. They are assumptions, not a certified survey method. */
export const SCORE_RULES = {
  confirmedPenalty: 3.5,
  reviewPenalty: 1,
  busRouteWeight: 0.3,
  schoolWeight: 0.4,
  hospitalWeight: 0.5,
} as const;

/** ASSUMED rates in rupees. Replace with the city's schedule of rates before real use. */
export const REPAIR_RATES = { base: 6000, perSeverityPoint: 3600 } as const;

const DAY = 24 * 3600 * 1000;

export function scoreSegment(segment: RoadSegment, allDefects: Defect[], now: Date): ScoredSegment {
  const defects = allDefects.filter((d) => d.segmentId === segment.id && d.status !== 'repaired');
  const penalty = defects.reduce(
    (sum, d) =>
      sum +
      d.severity * (d.status === 'confirmed' ? SCORE_RULES.confirmedPenalty : SCORE_RULES.reviewPenalty),
    0,
  );
  const score = Math.max(0, Math.round(100 - penalty));
  const importance =
    1 +
    (segment.busRoute ? SCORE_RULES.busRouteWeight : 0) +
    (segment.nearSchool ? SCORE_RULES.schoolWeight : 0) +
    (segment.nearHospital ? SCORE_RULES.hospitalWeight : 0);
  const confirmed = defects.filter((d) => d.status === 'confirmed');
  const repairCost = confirmed.reduce(
    (sum, d) => sum + REPAIR_RATES.base + Math.round(d.severity * REPAIR_RATES.perSeverityPoint),
    0,
  );
  const oldestDefect = defects.map((d) => d.firstSeen).sort()[0] ?? null;

  return {
    ...segment,
    score,
    defectCount: defects.length,
    priority: Math.round((100 - score) * importance * 10) / 10,
    reason: explain(segment, defects, oldestDefect, now),
    repairCost,
    oldestDefect,
  };
}

function explain(segment: RoadSegment, defects: Defect[], oldest: string | null, now: Date): string {
  if (defects.length === 0) return 'No damage found';
  const worst = Math.max(...defects.map((d) => d.severity));
  const parts = [`Severity ${Math.round(worst)}/10`];
  if (segment.busRoute) parts.push('bus route');
  if (segment.nearSchool) parts.push('near a school');
  if (segment.nearHospital) parts.push('near a hospital');
  if (oldest) {
    const days = Math.max(0, Math.floor((now.getTime() - Date.parse(oldest)) / DAY));
    parts.push(days === 0 ? 'found today' : `${days} ${days === 1 ? 'day' : 'days'} unrepaired`);
  }
  return parts.join(', ');
}

/** Worst first. Ties are broken by id so the order never jumps around. */
export function rankSegments(segments: ScoredSegment[]): ScoredSegment[] {
  return [...segments].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
}
