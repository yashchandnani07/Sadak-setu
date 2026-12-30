import { useState } from 'react';
import { useReveal } from './useReveal';

/** `soon` marks parts that are not merged yet. Remove the mark when they are. */
interface Part {
  name: string;
  detail: string;
  soon?: boolean;
}

const PHONE: Part[] = [
  { name: 'Camera', detail: 'Pothole model in the browser', soon: true },
  { name: 'Motion sensor', detail: 'Feels every jolt' },
  { name: 'GPS', detail: 'Knows where' },
  { name: 'Offline queue', detail: 'Nothing is lost without signal' },
];
const SERVER: Part[] = [
  { name: 'Compare', detail: 'Both sensors must agree' },
  { name: 'SQLite', detail: 'Stores every defect' },
  { name: 'Score', detail: '0 to 100 for each 100 m' },
];
const OFFICE: Part[] = [
  { name: 'Live map', detail: 'New potholes appear at once' },
  { name: 'Budget planner', detail: 'What to fix first', soon: true },
  { name: 'Work order', detail: 'Print for the repair crew', soon: true },
];

const HOSTING = {
  cloud: {
    label: 'Live on the cloud',
    phone: 'Web app from Vercel',
    server: 'Cloudflare Worker',
    note: 'The website is static files on Vercel. One Cloudflare Durable Object runs the API and keeps the database.',
  },
  docker: {
    label: 'Your own server',
    phone: 'Web app from the container',
    server: 'Node in Docker',
    note: 'A city can run everything itself: one Docker container serves the website and the API, with the database on a volume.',
  },
} as const;

type Mode = keyof typeof HOSTING;

export function Architecture() {
  const reveal = useReveal<HTMLElement>();
  const [mode, setMode] = useState<Mode>('cloud');
  const hosting = HOSTING[mode];
  return (
    <section {...reveal} id="architecture" aria-labelledby="arch-title">
      <p className="eyebrow">System design</p>
      <h2 id="arch-title">How it is built</h2>
      <div className="modes" role="group" aria-label="Where it runs">
        {(Object.keys(HOSTING) as Mode[]).map((key) => (
          <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
            {HOSTING[key].label}
          </button>
        ))}
      </div>

      <div className={`diagram diagram-${mode}`}>
        <Column title="On the bus" host={hosting.phone} parts={PHONE} order={0} />
        <Link label="Ride data, no photos" />
        <Column title="Server" host={hosting.server} parts={SERVER} order={1} server />
        <Link label="Live updates" />
        <Column title="City office" host={hosting.phone} parts={OFFICE} order={2} />
      </div>
      <p className="arch-note" key={mode}>{hosting.note}</p>
    </section>
  );
}

function Column({ title, host, parts, order, server }: { title: string; host: string; parts: Part[]; order: number; server?: boolean }) {
  return (
    <div className={server ? 'column column-server' : 'column'} style={{ '--order': order } as React.CSSProperties}>
      <h3>{title}</h3>
      <p className="host" key={host}>{host}</p>
      <ul>
        {parts.map((part, i) => (
          <li key={part.name} style={{ '--i': i } as React.CSSProperties}>
            <strong>{part.name}</strong>
            {part.soon && <em>in progress</em>}
            <span>{part.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Link({ label }: { label: string }) {
  return (
    <div className="link">
      <span>{label}</span>
      <i aria-hidden="true"><b /><b /><b /></i>
    </div>
  );
}
