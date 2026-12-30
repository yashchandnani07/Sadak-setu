import { useEffect, useRef, useState } from 'react';
import poster from './demo/poster.jpg';
import src from './demo/sadaksetu.mp4';
import { MiniBus } from './MiniBus';
import { useInView } from './useInView';
import './billboard.css';

/** To change the video, replace the two files in ./demo/. Set hasSound once it has a voice. */
const VIDEO = { src, poster, hasSound: false };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function DemoVideo() {
  const { ref, inView } = useInView<HTMLElement>(0.45);
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const pausedByUser = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);

  // Plays while it is on screen, unless the visitor paused it or prefers less movement.
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (player.duration) setLength(player.duration); // the details can arrive before React is listening
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (inView && !pausedByUser.current && !still) player.play().catch(() => setPlaying(false));
    else if (!inView && !player.paused) player.pause();
  }, [inView]);

  // timeupdate fires only four times a second, which makes the bus on the bar stutter.
  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function tick() {
      setTime(video.current?.currentTime ?? 0);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing]);

  function toggle() {
    const player = video.current!;
    pausedByUser.current = !player.paused;
    if (player.paused) void player.play();
    else player.pause();
  }

  function seek(to: number) {
    video.current!.currentTime = to;
    setTime(to);
  }

  return (
    <section ref={ref} className="film" id="demo" aria-label="Demo video">
      <div className="board">
        <div ref={frame} className="film-frame">
          <video
            ref={video} src={VIDEO.src} poster={VIDEO.poster} muted={muted} loop playsInline preload="metadata"
            aria-label="SadakSetu demo"
            onClick={toggle}
            onPlay={(e) => { setPlaying(true); setLength(e.currentTarget.duration || 0); }} onPause={() => setPlaying(false)}
            onDurationChange={(e) => setLength(e.currentTarget.duration || 0)}
          />
          <div className="film-bar">
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6ZM14 4h4v16h-4Z' : 'M7 4l13 8-13 8Z'} /></svg>
            </button>
            <div className="film-road" style={{ '--at': length ? time / length : 0 } as React.CSSProperties}>
              <input
                type="range" min={0} max={length || 1} step={0.05} value={time} aria-label="Position in the video"
                aria-valuetext={`${clock(time)} of ${clock(length)}`} onChange={(e) => seek(Number(e.target.value))}
              />
              <MiniBus className="film-bus" />
            </div>
            <span className="film-time">{clock(time)} / {clock(length)}</span>
            {VIDEO.hasSound && (
              <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={muted ? 'M3 9h4l6-5v16l-6-5H3ZM16 9l5 6M21 9l-5 6' : 'M3 9h4l6-5v16l-6-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14'} stroke="currentColor" strokeWidth="2" /></svg>
              </button>
            )}
            <button type="button" className="film-full" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : frame.current?.requestFullscreen?.())}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.6" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
            </button>
          </div>
        </div>
      </div>
      <div className="board-posts" aria-hidden="true"><i /><i /></div>
      <div className="board-road" aria-hidden="true" />
    </section>
  );
}
