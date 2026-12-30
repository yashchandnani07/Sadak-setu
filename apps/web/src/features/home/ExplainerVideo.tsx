import './explainer.css';

/**
 * The second video: someone explaining the project. Until it is recorded, the frame says so.
 * To add it, put the file in ./demo/, import it, and set VIDEO to it.
 */
const VIDEO: string = '';

export function ExplainerVideo() {
  return (
    <section className="explainer" id="explainer" aria-labelledby="explainer-title">
      <h2 id="explainer-title">The idea, explained</h2>
      <div className="board">
        <div className="board-screen">
          {VIDEO ? (
            <video src={VIDEO} controls playsInline preload="metadata" aria-label="SadakSetu explained" />
          ) : (
            <p>
              <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" /><path d="M31 24l28 16-28 16Z" /></svg>
              Explainer video coming soon
            </p>
          )}
        </div>
      </div>
      <div className="board-posts" aria-hidden="true"><i /><i /></div>
      <div className="board-road" aria-hidden="true" />
    </section>
  );
}
