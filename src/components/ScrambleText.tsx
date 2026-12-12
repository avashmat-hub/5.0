import { computeScrambleGlyphs } from '../utils/scramble';

interface ScrambleTextProps {
  text: string;
  elapsedSec: number;
  reducedMotion: boolean;
  stepSec?: number;
  className?: string;
}

export function ScrambleText({
  text,
  elapsedSec,
  reducedMotion,
  stepSec = 0.028,
  className = '',
}: ScrambleTextProps) {
  const glyphs = computeScrambleGlyphs(text, elapsedSec, reducedMotion, stepSec);
  return (
    <span className={className} aria-label={text}>
      {glyphs.map((g, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={g.resolved ? undefined : { opacity: 0.45 }}
        >
          {g.char}
        </span>
      ))}
    </span>
  );
}
