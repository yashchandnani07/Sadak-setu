import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function Finish() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toString(`${window.location.origin}/ride`, { type: 'svg', margin: 2, color: { dark: '#14264a', light: '#fffdf6' } })
      .then((svg) => setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch((error) => console.error('No QR code:', error));
  }, []);
  return (
    <section className="finish" aria-label="Try it">
      <ol aria-label="How it works">
        <li>Put your phone on the windshield.</li>
        <li>Ride like any other day.</li>
        <li>See which road to fix first.</li>
      </ol>
      <figure>
        {src && <img src={src} width="260" height="260" alt="QR code to open SadakSetu on your phone" />}
        <figcaption>Try it on your phone</figcaption>
        <small>{window.location.host}/ride</small>
      </figure>
    </section>
  );
}
