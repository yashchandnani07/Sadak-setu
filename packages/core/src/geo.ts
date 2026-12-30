/** Small-area geometry helpers. Accurate to well under 1% at city scale. */
const M_PER_DEG = 111_320;

export function metresBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const x = (bLng - aLng) * Math.cos(((aLat + bLat) / 2) * (Math.PI / 180));
  return Math.hypot(x, bLat - aLat) * M_PER_DEG;
}

/** Shortest distance from a point to a [lng, lat] line, in metres. */
export function metresToPath(lat: number, lng: number, path: [number, number][]): number {
  const k = Math.cos(lat * (Math.PI / 180));
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const ax = (path[i - 1]![0] - lng) * k;
    const ay = path[i - 1]![1] - lat;
    const dx = (path[i]![0] - lng) * k - ax;
    const dy = path[i]![1] - lat - ay;
    const len2 = dx * dx + dy * dy;
    const u = len2 === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2));
    best = Math.min(best, Math.hypot(ax + u * dx, ay + u * dy) * M_PER_DEG);
  }
  return best;
}
