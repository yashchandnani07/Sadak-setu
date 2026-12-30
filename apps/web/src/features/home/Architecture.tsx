import { useSyncExternalStore } from 'react';
import { LOGOS } from './logos';
import { useInView } from './useInView';
import './architecture.css';

/**
 * The system, drawn as a road network: roads carry data, stops do the work.
 * `next` marks a part that is not merged yet. Remove the mark when it works.
 */
type Icon = keyof typeof LOGOS | keyof typeof DRAWN;
interface Stop { id: string; x: number; y: number; w: number; name: string; does: string; icon: Icon; next?: boolean }
interface Zone { x: number; y: number; w: number; h: number; name: string; look: string }
interface Road { d: string; kind: 'data' | 'ship'; delay: number }
interface Sign { x: number; y: number; text: string }
interface Plan { size: [number, number]; zones: Zone[]; stops: Stop[]; roads: Road[]; signs: Sign[] }

const DRAWN = {
  camera: 'M2 7h5l2-3h6l2 3h5v13H2ZM12 9a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z',
  motion: 'M1 13h4l3-9 5 17 4-12 2 4h4v2.5h-5.6l-.8-1.5L13 26 8 10l-1.3 5.5H1Z',
  gps: 'M12 0a8.5 8.5 0 0 1 8.5 8.5C20.5 15 12 24 12 24S3.5 15 3.5 8.5A8.5 8.5 0 0 1 12 0Zm0 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  queue: 'M2 3h20v5H2ZM2 10h20v5H2ZM2 17h20v5H2Z',
  match: 'M9 4a8 8 0 1 0 0 16A8 8 0 0 0 9 4Zm6 0a8 8 0 0 1 0 16 10.5 10.5 0 0 0 0-16Z',
  score: 'M2 22V13h5v9ZM9.5 22V7h5v15ZM17 22V2h5v20Z',
  budget: 'M4 2h16v3h-5q1.3 1.2 1.6 3H20v3h-3.4q-.9 4-6 4.5L18 22h-4.5L6 15v-2.5h3.5q3.3 0 4-1.5H4V8h9.3Q12.5 5 9 5H4Z',
  order: 'M4 1h11l5 5v17H4ZM7 10v2h10v-2ZM7 14v2h10v-2ZM7 18v2h7v-2Z',
} as const;

const STOP_H = 74;

const WIDE: Plan = {
  size: [1440, 700],
  zones: [
    { x: 40, y: 30, w: 330, h: 420, name: 'Phone on the bus', look: 'sun' },
    { x: 510, y: 30, w: 420, h: 420, name: 'Server', look: 'navy' },
    { x: 1070, y: 30, w: 330, h: 420, name: 'City office', look: 'teal' },
  ],
  stops: [
    { id: 'camera', x: 64, y: 92, w: 282, name: 'Camera', does: 'Sees the pothole', icon: 'camera', next: true },
    { id: 'motion', x: 64, y: 180, w: 282, name: 'Motion sensor', does: 'Feels the jolt', icon: 'motion' },
    { id: 'gps', x: 64, y: 268, w: 282, name: 'GPS', does: 'Knows the place', icon: 'gps' },
    { id: 'queue', x: 64, y: 356, w: 282, name: 'Offline queue', does: 'Waits for signal', icon: 'queue' },
    { id: 'api', x: 534, y: 92, w: 372, name: 'Hono API', does: 'Receives each ride', icon: 'hono' },
    { id: 'match', x: 534, y: 180, w: 372, name: 'Match', does: 'Camera and jolt must agree', icon: 'match' },
    { id: 'score', x: 534, y: 268, w: 372, name: 'Score', does: '0 to 100 for every 100 metres', icon: 'score' },
    { id: 'db', x: 534, y: 356, w: 372, name: 'SQLite', does: 'Remembers every pothole', icon: 'sqlite' },
    { id: 'map', x: 1094, y: 92, w: 282, name: 'Live map', does: 'MapLibre, updates live', icon: 'maplibre' },
    { id: 'budget', x: 1094, y: 180, w: 282, name: 'Budget planner', does: 'What to fix first', icon: 'budget', next: true },
    { id: 'order', x: 1094, y: 268, w: 282, name: 'Work order', does: 'Goes to the crew', icon: 'order', next: true },
    { id: 'web', x: 1094, y: 356, w: 282, name: 'React web app', does: 'Nothing to install', icon: 'react' },
    { id: 'github', x: 40, y: 590, w: 220, name: 'GitHub', does: 'One codebase', icon: 'github' },
    { id: 'actions', x: 330, y: 590, w: 240, name: 'Actions', does: 'Checks code', icon: 'actions' },
    { id: 'docker', x: 640, y: 590, w: 240, name: 'Docker', does: 'Your own server', icon: 'docker' },
    { id: 'cloudflare', x: 900, y: 590, w: 240, name: 'Cloudflare', does: 'Live API today', icon: 'cloudflare' },
    { id: 'vercel', x: 1160, y: 590, w: 240, name: 'Vercel', does: 'Live website today', icon: 'vercel' },
  ],
  roads: [
    { d: 'M346 393H440V129H534', kind: 'data', delay: 0.5 },
    { d: 'M906 393H1000V129H1094', kind: 'data', delay: 0.9 },
    { d: 'M260 627H640', kind: 'ship', delay: 1.3 },
    { d: 'M605 627V520H1280V590', kind: 'ship', delay: 1.6 },
    { d: 'M1020 520V590', kind: 'ship', delay: 2 },
    { d: 'M760 590V450', kind: 'ship', delay: 2 },
    { d: 'M1235 520V450', kind: 'ship', delay: 2.2 },
  ],
  signs: [{ x: 440, y: 262, text: 'Ride data' }, { x: 1000, y: 262, text: 'Live updates' }],
};

const TALL: Plan = {
  size: [400, 1700],
  zones: [
    { x: 16, y: 10, w: 368, h: 420, name: 'Phone on the bus', look: 'sun' },
    { x: 16, y: 520, w: 368, h: 420, name: 'Server', look: 'navy' },
    { x: 16, y: 1030, w: 368, h: 420, name: 'City office', look: 'teal' },
  ],
  stops: WIDE.stops.map((stop, i) => {
    if (i < 12) return { ...stop, x: 40, w: 320, y: 72 + Math.floor(i / 4) * 510 + (i % 4) * 88 };
    const at = [[16, 1520, 176], [208, 1520, 176], [16, 1612, 116], [142, 1612, 116], [268, 1612, 116]][i - 12]!;
    return { ...stop, x: at[0]!, y: at[1]!, w: at[2]! };
  }),
  roads: [
    { d: 'M200 430V520', kind: 'data', delay: 0.5 },
    { d: 'M200 940V1030', kind: 'data', delay: 0.5 },
    { d: 'M192 1557H208', kind: 'ship', delay: 0.5 },
  ],
  signs: [{ x: 200, y: 475, text: 'Ride data' }, { x: 200, y: 985, text: 'Live updates' }],
};

const NARROW = '(max-width: 800px)';
function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

export function Architecture() {
  const { ref, seen } = useInView<HTMLElement>(0.15);
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia?.(NARROW).matches ?? false);
  const plan = narrow ? TALL : WIDE;
  return (
    <section ref={ref} className={seen ? 'plan plan-go' : 'plan'} id="architecture" aria-labelledby="plan-title">
      <h2 id="plan-title">How a pothole gets from the road to the repair list</h2>
      <svg className="plan-map" viewBox={`0 0 ${plan.size[0]} ${plan.size[1]}`} role="img" aria-label={describe()}>
        {plan.zones.map((zone, i) => (
          <g key={zone.name} className={`zone zone-${zone.look}`} style={{ '--d': `${i * 0.4}s` } as React.CSSProperties}>
            <rect x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx="30" />
            <text x={zone.x + 26} y={zone.y + 42}>{zone.name}</text>
          </g>
        ))}
        {plan.roads.map((road) => (
          <g key={road.d} className={`way way-${road.kind}`} style={{ '--d': `${road.delay}s` } as React.CSSProperties}>
            <path className="way-base" d={road.d} pathLength={1} />
            <path className="way-line" d={road.d} />
            {road.kind === 'data' && [0, 1].map((n) => (
              <g key={n} className="traveller" style={{ offsetPath: `path('${road.d}')`, '--n': n } as React.CSSProperties}>
                <path d="M0 13C-11 0-15-5-15-13a15 15 0 0 1 30 0c0 8-4 13-15 26Z" /><circle cy="-13" r="5.5" />
              </g>
            ))}
          </g>
        ))}
        {plan.signs.map((sign) => (
          <g key={sign.text} className="sign" transform={`translate(${sign.x} ${sign.y})`}>
            <rect x="-62" y="-17" width="124" height="34" rx="9" /><text y="6">{sign.text}</text>
          </g>
        ))}
        {plan.stops.map((stop, i) => <StopCard key={stop.id} stop={stop} order={i} />)}
      </svg>
      <p className="plan-key"><i aria-hidden="true" /> Dashed parts are still being built.</p>
    </section>
  );
}

function StopCard({ stop, order }: { stop: Stop; order: number }) {
  const small = stop.w < 150;
  const icon = stop.icon in LOGOS ? LOGOS[stop.icon as keyof typeof LOGOS] : DRAWN[stop.icon as keyof typeof DRAWN];
  return (
    <g transform={`translate(${stop.x} ${stop.y})`}>
      <g className={stop.next ? 'stop stop-next' : 'stop'} style={{ '--d': `${0.2 + order * 0.07}s` } as React.CSSProperties}>
        <rect width={stop.w} height={STOP_H} rx="16" />
        <path className="stop-icon" fillRule="evenodd" d={icon} transform={small ? `translate(${stop.w / 2 - 12} 12)` : 'translate(20 21) scale(1.34)'} />
        {small ? (
          <text className="stop-name stop-mid" x={stop.w / 2} y="60">{stop.name}</text>
        ) : (
          <>
            <text className="stop-name" x="68" y="33">{stop.name}</text>
            <text className="stop-does" x="68" y="55">{stop.does}</text>
          </>
        )}
      </g>
    </g>
  );
}

function describe(): string {
  const names = (from: number, to: number) => WIDE.stops.slice(from, to).map((s) => `${s.name}: ${s.does}`).join('. ');
  return `System diagram. On the phone: ${names(0, 4)}. Ride data goes to the server: ${names(4, 8)}. Live updates go to the city office: ${names(8, 12)}. How it ships: ${names(12, 17)}.`;
}
