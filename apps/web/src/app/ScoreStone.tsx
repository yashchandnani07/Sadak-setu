/**
 * The road score, drawn as an Indian kilometre stone. Use it wherever a score is
 * shown so the same number always looks the same.
 */
export function ScoreStone({ score, size = 'small' }: { score: number; size?: 'small' | 'large' }) {
  const band = scoreBand(score);
  return (
    <span className={`stone stone-${band} stone-${size}`} role="img" aria-label={`Road score ${score} out of 100, ${band}`}>
      {score}
    </span>
  );
}

export type Band = 'good' | 'fair' | 'poor';

export function scoreBand(score: number): Band {
  return score >= 70 ? 'good' : score >= 40 ? 'fair' : 'poor';
}
