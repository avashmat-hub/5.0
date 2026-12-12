const GLYPHS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯAURELIA0123456789';

export interface ScrambleGlyph {
  char: string;
  resolved: boolean;
}

/**
 * Deterministic left-to-right editorial glyph scramble (0.028s per character).
 * Unresolved glyphs render at 45% opacity with subtle shifting characters.
 */
export function computeScrambleGlyphs(
  text: string,
  elapsedSec: number,
  reducedMotion: boolean,
  stepSec = 0.028
): ScrambleGlyph[] {
  if (reducedMotion || elapsedSec >= text.length * stepSec + 0.16) {
    return Array.from(text).map((char) => ({ char, resolved: true }));
  }
  if (elapsedSec <= 0) {
    return Array.from(text).map((char) => ({
      char: char === ' ' ? ' ' : GLYPHS[0],
      resolved: char === ' ',
    }));
  }

  const tick = Math.floor(elapsedSec * 28);
  return Array.from(text).map((char, idx) => {
    if (char === ' ' || char === '\n') {
      return { char, resolved: true };
    }
    const resolveAt = (idx + 1) * stepSec;
    if (elapsedSec >= resolveAt) {
      return { char, resolved: true };
    }
    const hash = (idx * 31 + tick * 17 + char.charCodeAt(0)) % GLYPHS.length;
    return {
      char: GLYPHS[Math.abs(hash)],
      resolved: false,
    };
  });
}
