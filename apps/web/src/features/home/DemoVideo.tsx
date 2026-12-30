import { useState } from 'react';
import { useReveal } from './useReveal';

/** Put the video's address here (a file in public/, or a YouTube embed link) when it is recorded. */
const VIDEO_URL = '';

const STEPS = [
  ['See and feel', 'The camera spots it. The motion sensor feels it.'],
  ['Score', 'Every 100 metres gets a score out of 100.'],
  ['Decide', 'Set a budget. See which roads to fix.'],
] as const;

export function DemoVideo() {
  const reveal = useReveal<HTMLElement>();
  const [asked, setAsked] = useState(false);
  return (
    <section {...reveal} id="demo" aria-labelledby="demo-title">
      <p className="eyebrow">Demo</p>
      <h2 id="demo-title">See it on the road</h2>
      <div className="player">
        {VIDEO_URL ? (
          <iframe src={VIDEO_URL} title="SadakSetu demo video" allow="fullscreen; picture-in-picture" />
        ) : (
          <button type="button" onClick={() => setAsked(true)}>
            <span className="play" aria-hidden="true" />
            <span role="status">{asked ? 'The video is being recorded. Coming soon.' : 'Play demo video'}</span>
          </button>
        )}
      </div>
      <ol className="steps" aria-label="How it works">
        {STEPS.map(([title, text]) => (
          <li key={title}>
            <strong>{title}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
