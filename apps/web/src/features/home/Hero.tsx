import { useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { HeroScene } from './HeroScene';
import './hero.css';

const TALL = '(max-aspect-ratio: 1/1)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(TALL);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

export function Hero() {
  const tall = useSyncExternalStore(subscribe, () => window.matchMedia?.(TALL).matches ?? false);
  return (
    <section className="hero" aria-label="Introduction">
      <HeroScene tall={tall} />
      <Link to="/" className="hero-brand">SadakSetu</Link>
      <nav className="hero-tab" aria-label="Main">
        <Link to="/ride">Ride</Link>
        <Link to="/map">Map</Link>
      </nav>
      <p className="bubble">
        <span className="bubble-a">Checking the road</span>
        <span className="bubble-b">Pothole found!</span>
      </p>
      <div className="hero-text">
        <h1>
          <span>Every ride </span>
          <span>becomes a </span>
          <span>road check</span>
        </h1>
        <p>A phone on a city bus finds the potholes, so engineers know which road to fix first.</p>
        <div className="hero-actions">
          <Link className="hero-main" to="/ride">Start a ride</Link>
          <Link to="/map">See the road map</Link>
        </div>
      </div>
    </section>
  );
}
