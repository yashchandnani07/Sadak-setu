import { useState } from 'react';
import { judge, SITUATIONS, type Situation } from './tryIt';
import { useInView } from './useInView';
import './why.css';

/** Reply in Parliament, February 2026. */
const DEATHS = [[2020, 1555], [2021, 1481], [2022, 1856], [2023, 2161], [2024, 2385]] as const;
const DEATHS_SOURCE = 'https://theprint.in/india/pothole-deaths-rise-53-in-5-years-up-accounts-for-over-half-of-9400-fatalities/2854367/';
const TOTAL = DEATHS.reduce((sum, [, n]) => sum + n, 0);
const MOST = Math.max(...DEATHS.map(([, n]) => n));

const STONES = [
  ['1', 'phone', 'No box to buy, no wires to fit. The bus already runs the route.'],
  ['100', 'metres', 'Every stretch gets its own score, so a crew knows exactly where to go.'],
  ['4.7', 'seconds', 'From starting a sample ride to the first pin on the city map, in our own test.'],
] as const;

export function WhyItMatters() {
  const { ref, seen } = useInView<HTMLElement>(0.12);
  return (
    <section ref={ref} className={seen ? 'why why-go' : 'why'} id="why" aria-labelledby="why-title">
      <div className="toll">
        <div>
          <h2 id="why-title">Potholes killed {TOTAL.toLocaleString('en-IN')} people in India in five years.</h2>
          <p>
            And it is getting worse. Cities do fix potholes. They often hear about them too late.{' '}
            <a href={DEATHS_SOURCE}>Government figures, 2020 to 2024</a>
          </p>
        </div>
        <ol className="toll-bars" aria-label="Deaths linked to potholes each year">
          {DEATHS.map(([year, n], i) => (
            <li key={year} style={{ '--h': n / MOST, '--i': i } as React.CSSProperties}>
              <b>{n.toLocaleString('en-IN')}</b><i aria-hidden="true" /><span>{year}</span>
            </li>
          ))}
        </ol>
      </div>
      <TryToFoolIt />
      <ul className="stones" aria-label="What makes it practical">
        {STONES.map(([number, unit, text]) => (
          <li key={unit}>
            <div className="stone"><b>{number}</b><span>{unit}</span></div>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TryToFoolIt() {
  const [pick, setPick] = useState<Situation>('shadow');
  const now = SITUATIONS[pick];
  const confirmed = judge(pick) === 'confirmed';
  return (
    <div className="fool">
      <div className="fool-ask">
        <h3>Try to fool it</h3>
        <p>A camera alone can mistake a shadow for a pothole. A motion sensor alone can mistake any bump. Pick what the bus drives over.</p>
        <div className="fool-picks" role="group" aria-label="What the bus drives over">
          {(Object.keys(SITUATIONS) as Situation[]).map((key) => (
            <button key={key} type="button" aria-pressed={pick === key} onClick={() => setPick(key)}>{SITUATIONS[key].label}</button>
          ))}
        </div>
      </div>
      <div className="fool-show" key={pick}>
        <figure>
          <svg viewBox="0 0 320 200" aria-hidden="true">
            <path className="f-road" d="M120 0h80l90 200H30Z" /><path className="f-dash" d="M160 8v24M160 56v34M160 160v40" />
            {pick === 'shadow' && <path className="f-shadow" d="M96 122c-2-16 16-22 28-16 6-14 28-14 36-4 14-10 34-2 34 10 16 0 22 16 10 24-12 10-30 4-40 10-16 6-28 0-36-4-16 4-30-6-32-20Z" />}
            {pick === 'joint' && <path className="f-joint" d="M66 122h188" />}
            {pick === 'pothole' && <path className="f-hole" d="M100 124c0-16 18-20 32-16 12-10 36-8 44 2 18-4 34 6 30 18-4 16-26 12-38 18-18 6-34 0-42-4-14 2-26-6-26-18Z" />}
            {now.camera && <path className="f-frame" d="M78 106V86h20M206 86h20v20M226 144v20h-20M98 164H78v-20" />}
          </svg>
          <figcaption><b>Camera</b> {now.seen}</figcaption>
        </figure>
        <figure>
          <svg viewBox="0 0 320 200" aria-hidden="true">
            <path className="f-wave" pathLength={1} d={now.jolt
              ? 'M0 100h70l10-6 10 10 10-4h20l14-74 20 150 18-112 14 60 10-26 10 6h114'
              : 'M0 100h40l10-4 10 7 12-3h50l10-5 12 8 10-3h60l10-4 12 7 10-3h74'} />
          </svg>
          <figcaption><b>Motion</b> {now.felt}</figcaption>
        </figure>
        <p className={confirmed ? 'verdict verdict-yes' : 'verdict'} role="status">
          {confirmed ? 'Confirmed. Both agree.' : 'Not confirmed. Marked for review.'}
        </p>
      </div>
      <p className="fool-note">The answer comes from the same matching code the app uses. The sensor readings here are examples.</p>
    </div>
  );
}
