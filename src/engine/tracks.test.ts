import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSpline,
  evalSpline,
  mapScrollToTau,
  mapTauToScroll,
  smoothScroll,
  evaluateStoryState,
} from './tracks';

test('Fritsch-Carlson spline stays strictly monotonic without overshoot', () => {
  const track = buildSpline([
    [0, 0],
    [1, 0.2],
    [2, 1.0],
    [3, 1.0],
  ]);

  let prev = -Infinity;
  for (let x = 0; x <= 3.0001; x += 0.05) {
    const val = evalSpline(track, x);
    assert.ok(val >= prev - 1e-9, `expected monotonic non-decreasing at x=${x}`);
    assert.ok(val >= 0 && val <= 1.0 + 1e-9, `expected no overshoot at x=${x}, got ${val}`);
    prev = val;
  }
});

test('piecewise-linear scroll s -> tau mapping matches spec knots and round-trips', () => {
  assert.ok(Math.abs(mapScrollToTau(0) - 3.2) < 1e-6);
  assert.ok(Math.abs(mapScrollToTau(2.5) - 5.7) < 1e-6);
  assert.ok(Math.abs(mapScrollToTau(3.0) - 7.0) < 1e-6);
  assert.ok(Math.abs(mapScrollToTau(10.5) - 14.5) < 1e-6);
  assert.ok(Math.abs(mapScrollToTau(11.1) - 15.7) < 1e-6);
  assert.ok(Math.abs(mapScrollToTau(18.0) - 22.6) < 1e-6);

  for (const tau of [3.2, 5.1, 7.0, 14.2, 18.8, 22.6]) {
    const s = mapTauToScroll(tau);
    const back = mapScrollToTau(s);
    assert.ok(Math.abs(back - tau) < 1e-5, `round-trip failed for tau=${tau}`);
  }
});

test('exponential scroll smoothing approaches target and respects reducedMotion', () => {
  const step = smoothScroll(0, 10, 150, false);
  assert.ok(step > 6 && step < 6.5, `expected ~6.32 after 1 time constant, got ${step}`);
  assert.equal(smoothScroll(0, 10, 16, true), 10);
});

test('evaluateStoryState transitions cleanly across all beats', () => {
  const hero = evaluateStoryState(3.2, 3.5, false, false);
  assert.equal(hero.activeChapter, 0);
  assert.ok(hero.heroOpacity > 0.99);
  assert.equal(hero.dashboardOpacity, 0);

  const beatB = evaluateStoryState(5.4, 5.0, false, false);
  assert.equal(beatB.activeChapter, 1);
  assert.ok(beatB.sectionBOpacity > 0.9);
  assert.ok(beatB.brushReveal > 0.7);

  const beatC = evaluateStoryState(14.6, 5.0, false, false);
  assert.equal(beatC.activeChapter, 2);
  assert.ok(beatC.sectionCOpacity > 0.9);
  assert.ok(beatC.hourglassMorph > 0.95);

  const finale = evaluateStoryState(22.6, 5.0, false, false);
  assert.equal(finale.activeChapter, 4);
  assert.ok(finale.dashboardOpacity > 0.99);
  assert.ok(finale.dashboardTiltDeg < 0.01);
  assert.ok(finale.irisAlpha > 0.8);
});
