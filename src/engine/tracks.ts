export type Knot = readonly [number, number];

export interface SplineTrack {
  xs: number[];
  ys: number[];
  ms: number[];
}

/**
 * Fritsch–Carlson monotone cubic Hermite spline with flat endpoint tangents.
 * Guarantees zero overshoot and smooth settling between keyframes.
 */
export function buildSpline(points: readonly Knot[]): SplineTrack {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const ms = new Array<number>(n).fill(0);

  if (n <= 1) {
    return { xs, ys, ms };
  }

  const ds = new Array<number>(n - 1);
  const hs = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    hs[i] = xs[i + 1] - xs[i];
    ds[i] = hs[i] !== 0 ? (ys[i + 1] - ys[i]) / hs[i] : 0;
  }

  // Flat tangents at both ends (ms[0] = 0, ms[n-1] = 0)
  for (let i = 1; i < n - 1; i++) {
    if (ds[i - 1] * ds[i] <= 0) {
      ms[i] = 0;
    } else {
      const w1 = 2 * hs[i] + hs[i - 1];
      const w2 = hs[i] + 2 * hs[i - 1];
      ms[i] = (w1 + w2) / (w1 / ds[i - 1] + w2 / ds[i]);
    }
  }

  // Fritsch–Carlson monotonicity constraint
  for (let i = 0; i < n - 1; i++) {
    if (ds[i] === 0) {
      ms[i] = 0;
      ms[i + 1] = 0;
    } else {
      const a = ms[i] / ds[i];
      const b = ms[i + 1] / ds[i];
      const norm = Math.hypot(a, b);
      if (norm > 3) {
        const t = 3 / norm;
        ms[i] = t * a * ds[i];
        ms[i + 1] = t * b * ds[i];
      }
    }
  }

  return { xs, ys, ms };
}

export function evalSpline(track: SplineTrack, x: number): number {
  const { xs, ys, ms } = track;
  const n = xs.length;
  if (n === 0) return 0;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }

  const h = xs[hi] - xs[lo];
  if (h === 0) return ys[lo];
  const t = (x - xs[lo]) / h;
  const t2 = t * t;
  const t3 = t2 * t;

  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return h00 * ys[lo] + h10 * h * ms[lo] + h01 * ys[hi] + h11 * h * ms[hi];
}

export const STORY_MAX_S = 18.0;
export const SCROLL_K_RATIO = 0.22;

const S_TO_TAU_S = [0, 2.5, 3.0, 10.5, 11.1, 18.0];
const S_TO_TAU_T = [3.2, 5.7, 7.0, 14.5, 15.7, 22.6];

export function mapScrollToTau(s: number): number {
  const clamped = Math.max(0, Math.min(STORY_MAX_S, s));
  for (let i = 0; i < S_TO_TAU_S.length - 1; i++) {
    const s0 = S_TO_TAU_S[i];
    const s1 = S_TO_TAU_S[i + 1];
    if (clamped <= s1) {
      const u = (clamped - s0) / (s1 - s0);
      return S_TO_TAU_T[i] + u * (S_TO_TAU_T[i + 1] - S_TO_TAU_T[i]);
    }
  }
  return S_TO_TAU_T[S_TO_TAU_T.length - 1];
}

export function mapTauToScroll(tau: number): number {
  const clamped = Math.max(S_TO_TAU_T[0], Math.min(S_TO_TAU_T[S_TO_TAU_T.length - 1], tau));
  for (let i = 0; i < S_TO_TAU_T.length - 1; i++) {
    const t0 = S_TO_TAU_T[i];
    const t1 = S_TO_TAU_T[i + 1];
    if (clamped <= t1) {
      const u = (clamped - t0) / (t1 - t0);
      return S_TO_TAU_S[i] + u * (S_TO_TAU_S[i + 1] - S_TO_TAU_S[i]);
    }
  }
  return STORY_MAX_S;
}

export function smoothScroll(
  current: number,
  target: number,
  dtMs: number,
  reducedMotion: boolean
): number {
  if (reducedMotion || dtMs <= 0) return target;
  const k = Math.exp(-Math.min(dtMs, 250) / 150);
  const next = target + (current - target) * k;
  return Math.abs(next - target) < 0.0001 ? target : next;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Intro tracks (time-based seconds)
const introLengthTrack = buildSpline([
  [0.0, 0.0],
  [0.2, 0.0],
  [0.4, 0.26],
  [0.6, 0.43],
  [1.0, 0.72],
  [1.5, 0.9],
  [2.1, 1.0],
]);

// Camera tracks
const camDollyTrack = buildSpline([
  [3.2, 0.0],
  [3.6, 0.5],
  [4.0, 2.4],
  [4.4, 3.2],
  [5.4, 3.5],
  [7.0, 3.5],
  [8.6, 1.4],
  [10.2, 0.2],
  [14.5, 0.0],
  [22.6, 0.0],
]);

const camYawTrack = buildSpline([
  [3.2, 0.0],
  [4.4, 0.18],
  [6.8, 0.18],
  [8.6, 0.06],
  [10.2, 0.0],
  [22.6, 0.0],
]);

// Hero fan tracks
const heroOriginYDropTrack = buildSpline([
  [3.2, 0.0],
  [4.6, 0.25],
  [7.0, 0.25],
  [9.2, 0.15],
]);

const heroWaveAmpTrack = buildSpline([
  [3.2, 0.04],
  [4.6, 0.23],
  [7.0, 0.22],
  [8.4, 0.06],
]);

const heroCurlTrack = buildSpline([
  [3.2, 0.06],
  [4.6, 0.35],
  [7.0, 0.32],
  [8.4, 0.12],
]);

const heroWallXTrack = buildSpline([
  [3.2, 0.47],
  [3.6, 0.48],
  [4.6, 0.53],
  [7.0, 0.55],
  [9.2, 0.58],
  [11.4, 0.85],
]);

const heroSpreadMulTrack = buildSpline([
  [3.2, 1.0],
  [7.0, 1.0],
  [8.4, 0.38],
  [11.6, 0.25],
]);

const heroDensityTrack = buildSpline([
  [3.2, 1.0],
  [7.0, 1.0],
  [8.4, 0.3],
  [11.6, 0.0],
]);

const heroAlphaTrack = buildSpline([
  [3.2, 1.0],
  [7.0, 1.0],
  [8.4, 0.75],
  [9.2, 0.65],
  [11.6, 0.0],
]);

const heroShiftXTrack = buildSpline([
  [3.2, 0.0],
  [9.2, 0.0],
  [11.6, 0.42],
]);

// Line & Node
const lineRevealTrack = buildSpline([
  [4.15, 0.0],
  [4.6, 1.0],
  [7.0, 1.0],
  [7.8, 0.0],
]);

const nodeGlowTrack = buildSpline([
  [4.35, 0.0],
  [4.65, 1.0],
  [6.9, 1.0],
  [7.8, 0.0],
]);

// Brush tracks
const brushRevealTrack = buildSpline([
  [4.6, 0.0],
  [4.7, 0.2],
  [4.85, 0.38],
  [5.0, 0.52],
  [5.2, 0.68],
  [5.5, 0.86],
  [5.9, 1.0],
  [11.6, 1.0],
]);

const brushDroopTrack = buildSpline([
  [4.6, 2.2],
  [7.0, 2.0],
  [7.6, 0.9],
  [8.2, 0.2],
  [9.2, 0.1],
]);

const brushSpreadTrack = buildSpline([
  [4.6, 1.0],
  [7.0, 1.1],
  [8.2, 1.8],
  [9.6, 2.2],
]);

const brushOriginXTrack = buildSpline([
  [4.6, 0.605],
  [7.0, 0.6],
  [9.6, 1.08],
]);

const brushOriginYTrack = buildSpline([
  [4.6, 0.5],
  [7.0, 0.5],
  [9.6, 0.18],
]);

const brushWidthTrack = buildSpline([
  [4.6, 2.8],
  [7.0, 2.8],
  [8.2, 1.9],
]);

const brushFocusOffsetTrack = buildSpline([
  [4.6, 2.8],
  [7.0, 2.6],
  [8.0, 0.0],
]);

const brushAlphaTrack = buildSpline([
  [4.55, 0.0],
  [4.7, 1.0],
  [10.8, 1.0],
  [12.4, 0.0],
]);

const wall2XTrack = buildSpline([
  [8.5, 0.38],
  [9.1, 0.49],
  [9.25, 0.52],
  [9.8, 0.58],
  [10.5, 0.62],
  [11.5, 0.7],
]);

// Beam -> Hourglass -> Tube tracks
const beamRevealTrack = buildSpline([
  [9.0, 0.0],
  [9.3, 0.2],
  [9.6, 0.45],
  [10.0, 0.8],
  [10.4, 1.0],
]);

const beamAnchorXTrack = buildSpline([
  [9.0, 0.52],
  [9.6, 0.58],
  [10.3, 0.62],
  [11.0, 0.66],
  [12.0, 0.5],
]);

const beamHornRadiusTrack = buildSpline([
  [9.0, 0.04],
  [10.6, 0.4],
  [12.0, 0.09],
  [13.4, 0.62],
  [14.0, 1.0],
  [14.6, 1.35],
  [15.65, 1.32],
  [16.1, 0.03],
  [16.5, 0.045],
  [18.4, 0.05],
]);

const beamRollTrack = buildSpline([
  [9.0, 0.0],
  [12.0, -0.35],
  [12.4, -0.52],
  [12.8, -0.7],
  [13.1, -1.15],
  [13.4, -1.8],
  [13.7, -2.62],
  [14.0, -3.1],
  [14.5, -Math.PI],
]);

const hourglassMorphTrack = buildSpline([
  [12.8, 0.0],
  [13.5, 0.55],
  [14.1, 1.0],
  [15.7, 1.0],
  [16.25, 0.0],
]);

const hourglassTwistTrack = buildSpline([
  [13.0, 0.6],
  [14.3, 2.75],
  [15.7, 2.75],
  [16.3, 0.4],
]);

const beamWidthTrack = buildSpline([
  [9.0, 1.9],
  [13.4, 3.4],
  [14.2, 2.88],
  [15.8, 2.88],
  [16.4, 2.2],
]);

const beamFocusOffsetTrack = buildSpline([
  [12.6, 0.0],
  [13.35, 9.0],
  [13.95, 0.0],
]);

// Catmull-Rom tube fly-past tracks
const tubeMorphTrack = buildSpline([
  [15.8, 0.0],
  [16.25, 1.0],
  [18.6, 1.0],
]);

const tubeScaleTrack = buildSpline([
  [16.0, 0.7],
  [16.4, 0.82],
  [16.8, 0.98],
  [17.2, 1.08],
  [17.6, 1.22],
  [18.0, 1.5],
  [18.4, 1.9],
]);

const tubeZTrack = buildSpline([
  [16.0, 0.0],
  [16.5, 0.6],
  [16.9, 0.9],
  [17.3, 1.4],
  [17.9, 3.0],
  [18.4, 4.4],
]);

const tubeXDriftTrack = buildSpline([
  [16.0, 0.0],
  [18.4, 0.7],
]);

const tubeTiltXTrack = buildSpline([
  [16.0, 0.0],
  [18.4, 0.9],
]);

const beamAlphaTrack = buildSpline([
  [8.95, 0.0],
  [9.15, 1.0],
  [18.2, 1.0],
  [18.6, 0.0],
]);

// Radial Iris tracks
const irisInnerTrack = buildSpline([
  [18.6, 0.03],
  [18.8, 0.04],
  [19.2, 0.09],
  [19.6, 0.16],
  [20.2, 0.32],
]);

const irisOuterTrack = buildSpline([
  [18.6, 0.05],
  [18.8, 0.09],
  [19.2, 0.19],
  [19.6, 0.45],
  [20.2, 0.95],
]);

const irisTiltTrack = buildSpline([
  [18.6, 0.8],
  [20.2, 0.5],
  [22.6, 0.45],
]);

const irisYTrack = buildSpline([
  [18.6, 0.5],
  [20.2, 0.4],
  [22.6, 0.34],
]);

const irisAlphaTrack = buildSpline([
  [18.55, 0.0],
  [18.95, 1.0],
  [22.6, 0.92],
]);

// Dashboard rising & 48° -> 0° un-tilt
const dashboardProgressTrack = buildSpline([
  [19.3, 0.0],
  [20.2, 0.45],
  [21.4, 0.85],
  [22.6, 1.0],
]);

export interface StoryState {
  tau: number;
  camDolly: number;
  camYaw: number;

  // Hero fan
  heroLength: number;
  heroDensity: number;
  heroAlpha: number;
  heroOriginX: number;
  heroOriginY: number;
  heroSpread: number;
  heroWaveAmp: number;
  heroCurl: number;
  heroWallX: number;
  heroWallDim: number;
  heroBeadAlpha: number;
  heroFocus: number;

  // Bokeh
  bokehAlpha: number;

  // Line + node
  lineReveal: number;
  nodeGlow: number;
  nodeX: number;

  // Brush + W2
  brushReveal: number;
  brushDroop: number;
  brushSpread: number;
  brushOriginX: number;
  brushOriginY: number;
  brushWidth: number;
  brushFocus: number;
  brushAlpha: number;
  wall2Active: number;
  wall2X: number;
  wall2BeadAlpha: number;

  // Beam -> Hourglass -> Tube
  beamAlpha: number;
  beamReveal: number;
  beamAnchorX: number;
  beamRadius: number;
  beamRoll: number;
  hourglassMorph: number;
  hourglassTwist: number;
  beamWidth: number;
  beamFocus: number;
  tubeMorph: number;
  tubeScale: number;
  tubeZ: number;
  tubeXDrift: number;
  tubeTiltX: number;

  // Radial Iris
  irisAlpha: number;
  irisInner: number;
  irisOuter: number;
  irisTilt: number;
  irisY: number;

  // UI beats
  heroOpacity: number;
  heroOffsetVh: number;
  sectionBOpacity: number;
  sectionBOffsetVh: number;
  sectionBActive: boolean;
  sectionCOpacity: number;
  sectionCOffsetVh: number;
  sectionCActive: boolean;
  dashboardProgress: number;
  dashboardTiltDeg: number;
  dashboardOffsetVh: number;
  dashboardOpacity: number;
  activeChapter: number;
}

export function evaluateStoryState(
  tau: number,
  introElapsedSec: number,
  isPortrait: boolean,
  reducedMotion: boolean
): StoryState {
  const introT = reducedMotion ? 10 : introElapsedSec;
  const introLen = reducedMotion ? 1 : evalSpline(introLengthTrack, introT);
  const introDensity = reducedMotion ? 1 : 0.3 + 0.7 * smoothstep(0.3, 2.0, introT);
  const settleDim = reducedMotion ? 1 : smoothstep(1.9, 3.0, introT);

  const camDolly = evalSpline(camDollyTrack, tau);
  const camYaw = evalSpline(camYawTrack, tau);

  const baseHeroY = isPortrait ? 0.36 : 0.55;
  const heroOriginY = baseHeroY + evalSpline(heroOriginYDropTrack, tau) * (isPortrait ? 0.65 : 1.0);
  const heroOriginX = 1.0 + evalSpline(heroShiftXTrack, tau);
  const heroSpread = (isPortrait ? 2.05 * 0.85 : 2.05) * evalSpline(heroSpreadMulTrack, tau);
  const heroDensity = introDensity * evalSpline(heroDensityTrack, tau);
  const heroAlpha = evalSpline(heroAlphaTrack, tau);
  const heroWallX = evalSpline(heroWallXTrack, tau);
  const heroWallFadeOut = 1 - smoothstep(7.2, 8.2, tau);
  const heroBeadAlpha =
    settleDim * (0.45 + 0.55 * smoothstep(3.2, 3.4, tau)) * heroWallFadeOut * heroAlpha;

  const bokehIn = reducedMotion ? 1 : smoothstep(0.9, 1.8, introT);
  const bokehOut = 1 - smoothstep(3.3, 4.6, tau);
  const bokehAlpha = bokehIn * bokehOut * 0.42;

  const wall2Sharp = smoothstep(8.5, 9.05, tau);
  const wall2BeadIn = smoothstep(8.55, 9.0, tau);
  const wall2BeadOut = 1 - smoothstep(10.4, 11.2, tau);

  // UI transitions
  const heroOut = smoothstep(3.6, 3.95, tau);
  const heroOpacity = 1 - heroOut;
  const heroOffsetVh = -75 * heroOut;

  const secBIn = smoothstep(4.65, 5.05, tau);
  const secBOut = smoothstep(7.0, 7.9, tau);
  const sectionBOpacity = secBIn * (1 - secBOut);
  const sectionBOffsetVh = (1 - secBIn) * 8 - secBOut * 52;
  const sectionBActive = tau >= 4.75 && tau <= 8.1;

  const secCIn = smoothstep(13.85, 14.3, tau);
  const secCOut = smoothstep(15.75, 16.45, tau);
  const sectionCOpacity = secCIn * (1 - secCOut);
  const sectionCOffsetVh = (1 - secCIn) * 8 - secCOut * 45;
  const sectionCActive = tau >= 13.95 && tau <= 16.6;

  const dashboardProgress = evalSpline(dashboardProgressTrack, tau);
  const dashboardTiltDeg = 48 * (1 - dashboardProgress);
  const dashboardOffsetVh = 62 * (1 - dashboardProgress);
  const dashboardOpacity = smoothstep(19.3, 20.0, tau);

  let activeChapter = 0;
  if (tau >= 19.2) activeChapter = 4;
  else if (tau >= 15.8) activeChapter = 3;
  else if (tau >= 12.2) activeChapter = 2;
  else if (tau >= 4.6) activeChapter = 1;

  const scalePortrait = isPortrait ? 0.68 : 1.0;

  return {
    tau,
    camDolly,
    camYaw,

    heroLength: introLen * (isPortrait ? 1.5 : 1.0),
    heroDensity,
    heroAlpha,
    heroOriginX,
    heroOriginY,
    heroSpread,
    heroWaveAmp: evalSpline(heroWaveAmpTrack, tau),
    heroCurl: evalSpline(heroCurlTrack, tau),
    heroWallX,
    heroWallDim: settleDim * heroWallFadeOut,
    heroBeadAlpha,
    heroFocus: 6.0 - camDolly * 0.9,

    bokehAlpha,

    lineReveal: evalSpline(lineRevealTrack, tau),
    nodeGlow: evalSpline(nodeGlowTrack, tau),
    nodeX: 0.545 + 0.06,

    brushReveal: evalSpline(brushRevealTrack, tau),
    brushDroop: evalSpline(brushDroopTrack, tau),
    brushSpread: evalSpline(brushSpreadTrack, tau) * (isPortrait ? 0.85 : 1.0),
    brushOriginX: evalSpline(brushOriginXTrack, tau),
    brushOriginY: isPortrait
      ? Math.min(0.42, evalSpline(brushOriginYTrack, tau) * 0.8)
      : evalSpline(brushOriginYTrack, tau),
    brushWidth: evalSpline(brushWidthTrack, tau),
    brushFocus: 6.0 + evalSpline(brushFocusOffsetTrack, tau),
    brushAlpha: evalSpline(brushAlphaTrack, tau),
    wall2Active: wall2Sharp,
    wall2X: evalSpline(wall2XTrack, tau),
    wall2BeadAlpha: wall2BeadIn * wall2BeadOut,

    beamAlpha: evalSpline(beamAlphaTrack, tau),
    beamReveal: evalSpline(beamRevealTrack, tau),
    beamAnchorX: evalSpline(beamAnchorXTrack, tau),
    beamRadius: evalSpline(beamHornRadiusTrack, tau) * scalePortrait,
    beamRoll: evalSpline(beamRollTrack, tau),
    hourglassMorph: evalSpline(hourglassMorphTrack, tau),
    hourglassTwist: evalSpline(hourglassTwistTrack, tau),
    beamWidth: evalSpline(beamWidthTrack, tau),
    beamFocus: 6.0 + evalSpline(beamFocusOffsetTrack, tau),
    tubeMorph: evalSpline(tubeMorphTrack, tau),
    tubeScale: evalSpline(tubeScaleTrack, tau) * scalePortrait,
    tubeZ: evalSpline(tubeZTrack, tau),
    tubeXDrift: evalSpline(tubeXDriftTrack, tau),
    tubeTiltX: evalSpline(tubeTiltXTrack, tau),

    irisAlpha: evalSpline(irisAlphaTrack, tau),
    irisInner: evalSpline(irisInnerTrack, tau) * (isPortrait ? 0.72 : 1.0),
    irisOuter: evalSpline(irisOuterTrack, tau) * (isPortrait ? 0.72 : 1.0),
    irisTilt: evalSpline(irisTiltTrack, tau),
    irisY: isPortrait ? 0.25 : evalSpline(irisYTrack, tau),

    heroOpacity,
    heroOffsetVh,
    sectionBOpacity,
    sectionBOffsetVh,
    sectionBActive,
    sectionCOpacity,
    sectionCOffsetVh,
    sectionCActive,
    dashboardProgress,
    dashboardTiltDeg,
    dashboardOffsetVh,
    dashboardOpacity,
    activeChapter,
  };
}
