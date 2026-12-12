import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScrambleGlyphs } from './scramble';

test('scramble resolves left to right and finishes cleanly', () => {
  const text = 'Aurelia Privé';
  const mid = computeScrambleGlyphs(text, 0.14, false);
  assert.equal(mid.length, text.length);
  assert.equal(mid[0].resolved, true);
  assert.equal(mid[0].char, 'A');
  assert.equal(mid[text.length - 1].resolved, false);

  const done = computeScrambleGlyphs(text, 2.0, false);
  assert.equal(done.every((g) => g.resolved), true);
  assert.equal(done.map((g) => g.char).join(''), text);
});

test('reducedMotion resolves scramble immediately', () => {
  const text = 'Частные ужины';
  const glyphs = computeScrambleGlyphs(text, 0, true);
  assert.equal(glyphs.every((g) => g.resolved), true);
  assert.equal(glyphs.map((g) => g.char).join(''), text);
});
