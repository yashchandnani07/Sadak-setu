import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Architecture } from './Architecture';
import { DemoVideo } from './DemoVideo';
import { HeroScene } from './HeroScene';
import './home.css';

export default function HomePage() {
  return (
    <main className="home">
      <section className="hero" aria-label="Introduction">
        <Badge />
        <Clouds />
        <div className="hero-text">
          <h1>Every ride becomes a road check</h1>
          <p className="pill">Safer roads for Pune</p>
          <p className="lead">A phone on a city bus finds potholes and tells engineers what to fix first.</p>
          <div className="actions">
            <Link className="cta cta-main" to="/ride">Start a ride</Link>
            <Link className="cta" to="/map">See the road map</Link>
          </div>
        </div>
        <QrCard />
        <HeroScene />
      </section>
      <DemoVideo />
      <Architecture />
    </main>
  );
}

function QrCard() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toString(`${window.location.origin}/ride`, { type: 'svg', margin: 1 })
      .then((svg) => setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch((error) => console.error('No QR code:', error));
  }, []);
  return (
    <aside className="qr">
      {src && <img src={src} width="112" height="112" alt="QR code to open SadakSetu on your phone" />}
      <span>Try it on your phone</span>
      <small>{window.location.host}/ride</small>
    </aside>
  );
}

function Badge() {
  return (
    <svg className="badge" viewBox="0 0 130 130" aria-hidden="true">
      <path id="badge-arc" d="M20 70a45 45 0 0 1 90 0" fill="none" />
      <text><textPath href="#badge-arc" startOffset="50%" textAnchor="middle">ROAD SAFETY</textPath></text>
      <path className="badge-cone" d="M65 46 49 92h32L65 46M56 72h18M52 82h26M40 92l25 14 25-14-25-10Z" />
    </svg>
  );
}

function Clouds() {
  return (
    <div className="clouds" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <svg key={n} className={`cloud cloud-${n}`} viewBox="0 0 120 56">
          <path d="M8 48c-6-12 8-22 20-16C24 12 50 2 60 20c8-14 32-10 32 10 14-6 26 8 20 18Z" />
        </svg>
      ))}
    </div>
  );
}
