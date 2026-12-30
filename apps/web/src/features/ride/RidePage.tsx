import { useEffect, useRef } from 'react';
import './ride.css';
import type { RideView } from './session';
import { useRide } from './useRide';

/** SKELETON look: the real design replaces this file and ride.css. The logic is in useRide(). */
export default function RidePage() {
  const { view, waiting, message, start, stop } = useRide();
  return (
    <main className="page">
      <h1>Ride</h1>
      {message && <p role="alert">{message}</p>}
      {view ? (
        <>
          <Riding view={view} />
          <button type="button" className="button button-main" onClick={stop}>Stop</button>
        </>
      ) : (
        <>
          <button type="button" className="button button-main" onClick={() => start('ride')}>Start ride</button>
          <button type="button" className="button" onClick={() => start('replay')}>Replay a sample ride</button>
        </>
      )}
      <p role="status">{waiting > 0 && `${waiting} ${waiting === 1 ? 'part' : 'parts'} of your ride waiting to send`}</p>
    </main>
  );
}

function Riding({ view }: { view: RideView }) {
  const seconds = Math.floor(view.seconds);
  return (
    <>
      {view.kind === 'replay' && <p className="demo-badge">Demo data</p>}
      <p>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} {view.kind === 'ride' && 'Sensors on'}</p>
      <p><strong className="ride-count">{view.potholes}</strong> {view.potholes === 1 ? 'pothole' : 'potholes'} found</p>
      <Trace values={view.trace} />
      {view.camera && <Preview view={view} />}
      {view.notes.map((note) => <p key={note} className="muted">{note}</p>)}
    </>
  );
}

const TRACE_MAX = 25;

function Trace({ values }: { values: readonly number[] }) {
  const points = values.map((v, i) => `${i},${20 - (Math.min(v, TRACE_MAX) / TRACE_MAX) * 20}`).join(' ');
  return (
    <svg className="ride-trace" viewBox="0 0 60 20" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Preview({ view }: { view: RideView }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = view.camera;
  }, [view.camera]);
  return (
    <div className="ride-camera">
      <video ref={video} autoPlay muted playsInline aria-label="Camera" />
      {view.boxes.map((b, i) => (
        <div
          key={i}
          className="ride-box"
          style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
        />
      ))}
    </div>
  );
}
