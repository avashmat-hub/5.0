export const STRAND_VERT = `#version 300 es
precision highp float;

// Per-vertex ribbon attributes: x = segment u in [0,1], y = side (-1 or +1)
layout(location = 0) in vec2 aRib;
// Per-instance seeds
layout(location = 1) in vec4 aSeed1; // x: angleRand, y: widthRand, z: brightRand, w: lenRand
layout(location = 2) in vec4 aSeed2; // x: phase, y: speed, z: bendBlend, w: freqRand

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform int uMode; // 0: Fan/Brush, 1: Beam/Hourglass/Tube, 2: Single Line, 3: Radial Iris
uniform float uCamDolly;
uniform float uCamYaw;

// Shared geometry / look uniforms
uniform vec2 uOrigin;      // screen space (0..1)
uniform float uLength;     // world length multiplier
uniform float uSpread;     // angular spread
uniform float uReveal;     // 0..1 arc-length growth reveal
uniform float uDensity;    // 0..1 active strand ratio
uniform float uAlpha;      // global opacity
uniform float uWidth;      // base pixel width
uniform float uFocus;      // DoF focus distance
uniform float uDof;        // DoF strength
uniform float uWaveAmp;    // travelling wave amplitude
uniform float uDroop;      // gravity droop
uniform float uCurl;       // wing curl
uniform float uWallX;      // ragged particle wall x in screen space
uniform float uWallDim;    // 0..1 dim left of wall
uniform float uIsBrush;    // 1.0 for node brush (shared stem + trumpet), 0.0 for hero fan

// Mode 1 (Beam -> Hourglass -> Catmull-Rom Tube) uniforms
uniform float uBeamRadius;
uniform float uBeamRoll;
uniform float uHourglassMorph;
uniform float uHourglassTwist;
uniform float uTubeMorph;
uniform float uTubeScale;
uniform float uTubeZ;
uniform float uTubeXDrift;
uniform float uTubeTiltX;

// Mode 3 (Radial Iris) uniforms
uniform float uIrisInner;
uniform float uIrisOuter;
uniform float uIrisTilt;

out float vSide;
out float vU;
out float vBright;
out float vCoreMix;
out float vAlpha;
out float vDeepMix;

const float PI = 3.14159265359;
const float FOV_Y = 0.5235987756; // 30 deg

vec2 getHalfDims() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  float hh = 6.0 * tan(FOV_Y * 0.5);
  return vec2(hh * aspect, hh);
}

vec3 screenToWorld(vec2 s, vec2 hd) {
  return vec3((s.x - 0.5) * 2.0 * hd.x, (0.5 - s.y) * 2.0 * hd.y, 0.0);
}

// 16-point looping Catmull-Rom path traced low-left -> loop up -> curl down -> exit right
vec3 catmullPoint(int idx) {
  if (idx <= 0) return vec3(-3.8, -1.6, -1.2);
  if (idx == 1) return vec3(-2.6, -1.1, -0.7);
  if (idx == 2) return vec3(-1.5, -0.35, -0.2);
  if (idx == 3) return vec3(-0.7, 0.55, 0.35);
  if (idx == 4) return vec3(-0.15, 1.18, 0.65);
  if (idx == 5) return vec3(0.45, 1.32, 0.55);
  if (idx == 6) return vec3(0.95, 0.92, 0.25);
  if (idx == 7) return vec3(1.02, 0.25, -0.15);
  if (idx == 8) return vec3(0.55, -0.32, -0.45);
  if (idx == 9) return vec3(-0.12, -0.48, -0.32);
  if (idx == 10) return vec3(-0.52, -0.18, 0.12);
  if (idx == 11) return vec3(-0.28, 0.28, 0.58);
  if (idx == 12) return vec3(0.42, 0.42, 0.85);
  if (idx == 13) return vec3(1.35, 0.12, 0.72);
  if (idx == 14) return vec3(2.45, -0.38, 0.35);
  return vec3(3.8, -0.82, -0.3);
}

vec3 evalCatmull(float t) {
  float seg = clamp(t, 0.0, 0.9999) * 15.0;
  int i1 = int(floor(seg));
  float f = fract(seg);
  vec3 p0 = catmullPoint(max(i1 - 1, 0));
  vec3 p1 = catmullPoint(i1);
  vec3 p2 = catmullPoint(min(i1 + 1, 15));
  vec3 p3 = catmullPoint(min(i1 + 2, 15));
  float f2 = f * f;
  float f3 = f2 * f;
  return 0.5 * (
    (2.0 * p1) +
    (-p0 + p2) * f +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f2 +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f3
  );
}

vec3 evalFanPoint(float u, vec2 hd, out float outDeep) {
  vec3 orig = screenToWorld(uOrigin, hd);

  // Target angle distribution: denser outer bands + 55% snapped to 7 loose layers
  float r = aSeed1.x;
  float signedR = (r - 0.5) * 2.0;
  float outerBias = sign(signedR) * pow(abs(signedR), 0.78);
  float layerVal = (floor(r * 7.0) + 0.5) / 7.0;
  float layerSigned = (layerVal - 0.5) * 2.0;
  float angleNorm = aSeed2.z < 0.55 ? mix(outerBias, layerSigned, 0.72) : outerBias;

  if (uIsBrush > 0.5) {
    // Half strands above, half below stem
    angleNorm = sign(signedR) * (0.14 + 0.86 * abs(angleNorm));
  }

  float theta0 = angleNorm * uSpread * 0.52;
  outDeep = clamp(abs(angleNorm) * 0.72 + u * 0.48, 0.0, 1.0);

  // Total world arc length for this strand
  float lenWorld = uLength * hd.x * (0.78 + 0.42 * aSeed1.w);
  float maxS = lenWorld * u;

  // 20-step arc-length integration pointing left (-X)
  float ds = maxS / 20.0;
  vec2 pos2 = orig.xy;

  float s0 = (uIsBrush > 0.5 ? 0.34 : 0.48) * lenWorld;
  float freq = 1.6 + aSeed2.w * 2.0;
  float phase = aSeed2.x * 6.2831853;
  float speed = 0.65 + aSeed2.y * 0.85;
  float waveAmpBase = (0.06 + 0.14 * aSeed1.y) * max(uWaveAmp * 4.2, 0.25);

  float curS = 0.0;
  for (int i = 0; i < 20; i++) {
    curS += ds;
    float sn = curS / max(lenWorld, 0.0001);
    float ratio = curS / max(s0, 0.0001);

    // Blend between trumpet curve (1 - exp(-r)) and late bend (1 - exp(-r^2))
    float bend1 = 1.0 - exp(-ratio);
    float bend2 = 1.0 - exp(-ratio * ratio);
    float bend = mix(bend1, bend2, aSeed2.z);

    // Shared stem for brush
    float stemGate = uIsBrush > 0.5 ? smoothstep(0.06, 0.22, sn) : 1.0;

    // Travelling wave fades in over first 35%
    float waveFade = smoothstep(0.0, 0.35, sn);
    float wave = sin(curS * freq + phase - uTime * speed * 1.4) * waveAmpBase * waveFade;

    // Extra flowing curl along length
    float extraCurl = uCurl * (1.0 - aSeed2.z) * theta0 * 0.55 * (0.4 + 0.6 * aSeed1.w) * sn;

    // Gravity droop capped at straight down (-1.62 rad)
    float droop = -uDroop * sn * sn * 0.42 * stemGate;

    float heading = (theta0 * bend + extraCurl) * stemGate + wave + droop;
    heading = max(heading, -1.62);

    // Fans point left (-cos(heading), sin(heading))
    pos2.x -= cos(heading) * ds;
    pos2.y += sin(heading) * ds;
  }

  // 3D azimuth spread + 3.5% near-lens blurred strands
  float az = (aSeed2.x - 0.5) * 1.4;
  float zSpread = sin(az) * (maxS * 0.38);
  if (aSeed1.z > 0.965) {
    zSpread += 2.35 * smoothstep(0.15, 0.85, u);
  }

  return vec3(pos2.x, pos2.y, zSpread);
}

vec3 evalBeamHourglassTube(float u, vec2 hd, out float outDeep, out float outSatin) {
  // Snap to 72 evenly ordered angles for clean woven hourglass pinch
  float rawAng = aSeed1.x * 2.0 * PI;
  float snapAng = (floor(aSeed1.x * 72.0) / 72.0) * 2.0 * PI;
  float ang = mix(rawAng, snapAng, uHourglassMorph);

  // Beam / horn base centered around anchor
  vec3 anchor = screenToWorld(vec2(uOrigin.x, 0.5), hd);
  float tCentered = (u - 0.5) * 2.0; // -1..1

  // Horn shape (mode 1 before hourglass)
  float hornLen = hd.x * 1.95;
  float hornX = anchor.x - u * hornLen * (1.0 - uHourglassMorph * 0.45);
  float hornR = uBeamRadius * (0.18 + 0.82 * pow(u, 1.35)) * (0.72 + 0.45 * aSeed1.y);
  float hornWave = sin(u * 4.5 + aSeed2.x * 6.2831 - uTime * 1.1) * 0.06 * (1.0 - uHourglassMorph);
  vec3 pHorn = vec3(
    hornX,
    anchor.y + sin(ang) * hornR + hornWave,
    cos(ang) * hornR
  );

  // Ruled hourglass: straight strands between two rings offset by twist
  float hgHeight = hd.y * 1.55;
  float angA = ang - uHourglassTwist * 0.5;
  float angB = ang + uHourglassTwist * 0.5;
  float ringR = uBeamRadius * (0.92 + 0.16 * aSeed1.w);
  vec3 endA = vec3(cos(angA) * ringR, -hgHeight, sin(angA) * ringR);
  vec3 endB = vec3(cos(angB) * ringR,  hgHeight, sin(angB) * ringR);
  vec3 pHourglass = mix(endA, endB, u);

  vec3 pMid = mix(pHorn, pHourglass, uHourglassMorph);

  // Apply roll around Z
  float cr = cos(uBeamRoll);
  float sr = sin(uBeamRoll);
  pMid.xy = mat2(cr, -sr, sr, cr) * pMid.xy;

  // Catmull-Rom looping braided tube
  vec3 c0 = evalCatmull(u);
  vec3 c1 = evalCatmull(min(u + 0.015, 1.0));
  vec3 tang = normalize(c1 - c0 + vec3(0.0001));
  vec3 upRef = abs(tang.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 nrm = normalize(cross(tang, upRef));
  vec3 bin = normalize(cross(tang, nrm));

  float ph = aSeed1.x * 2.0 * PI + u * 5.2 - uTime * 0.8;
  float braidR = max(0.042, uBeamRadius) * (0.7 + 0.45 * aSeed1.y);
  vec3 pTube = c0 + (cos(ph) * nrm + sin(ph) * bin) * braidR;

  // Scale, drift, tilt X, and push toward camera
  pTube *= uTubeScale;
  float ct = cos(uTubeTiltX);
  float st = sin(uTubeTiltX);
  pTube.yz = mat2(ct, -st, st, ct) * pTube.yz;
  pTube.x -= uTubeXDrift * hd.x * 0.45;
  pTube.y -= uTubeXDrift * 0.35;
  pTube.z += uTubeZ;

  // Satin tube shading: center 1.5x bright, edges 0.12x
  float rim = cos(ph);
  float satin = mix(1.0, 0.12 + 1.38 * rim * rim, uTubeMorph);
  outSatin = satin;

  outDeep = clamp(abs(tCentered) * 0.55 + (1.0 - satin) * 0.35, 0.0, 1.0);
  return mix(pMid, pTube, uTubeMorph);
}

vec3 evalLinePoint(float u, vec2 hd, out float outDeep) {
  vec3 pStart = screenToWorld(vec2(1.04, 0.5), hd);
  vec3 pEnd = screenToWorld(vec2(uOrigin.x, 0.5), hd);
  float wave = sin(u * 6.0 - uTime * 2.4) * 0.014 * sin(u * PI);
  outDeep = u * 0.25;
  return mix(pStart, pEnd, u) + vec3(0.0, wave, 0.0);
}

vec3 evalIrisPoint(float u, vec2 hd, out float outDeep) {
  float ang = aSeed1.x * 2.0 * PI + sin(uTime * 0.32 + aSeed2.x * 6.2831) * 0.015;
  float lenJitter = 0.86 + 0.24 * aSeed1.w;
  float rIn = uIrisInner * hd.y * 1.45;
  float rOut = uIrisOuter * hd.y * 1.45 * lenJitter;
  float rad = mix(rIn, rOut, u);

  // Shallow cone facing camera + subtle swirl
  float swirl = ang + u * 0.14 * (aSeed2.y - 0.5);
  vec3 p = vec3(cos(swirl) * rad, sin(swirl) * rad, -rad * 0.26);

  // Tilt around X
  float ct = cos(uIrisTilt);
  float st = sin(uIrisTilt);
  p.yz = mat2(ct, -st, st, ct) * p.yz;

  vec3 center = screenToWorld(uOrigin, hd);
  outDeep = clamp(u * 0.92, 0.0, 1.0);
  return center + p;
}

vec3 evalPoint(float u, vec2 hd, out float outDeep, out float outSatin) {
  outSatin = 1.0;
  if (uMode == 0) {
    return evalFanPoint(u, hd, outDeep);
  } else if (uMode == 1) {
    return evalBeamHourglassTube(u, hd, outDeep, outSatin);
  } else if (uMode == 2) {
    return evalLinePoint(u, hd, outDeep);
  }
  return evalIrisPoint(u, hd, outDeep);
}

vec4 projectWorld(vec3 wp, vec2 hd) {
  // Apply camera yaw & dolly
  vec3 p = wp;
  float cy = cos(uCamYaw);
  float sy = sin(uCamYaw);
  p.xz = mat2(cy, -sy, sy, cy) * p.xz;

  float camZ = 6.0 - uCamDolly;
  float dz = max(camZ - p.z, 0.28);
  float f = 1.0 / tan(FOV_Y * 0.5);
  float aspect = uRes.x / max(uRes.y, 1.0);
  float ndcX = (p.x * f / aspect) / dz;
  float ndcY = (p.y * f) / dz;
  return vec4(ndcX, ndcY, 0.0, dz);
}

void main() {
  // Density culling per strand
  if (aSeed1.z > uDensity || uAlpha <= 0.001 || uReveal <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  vec2 hd = getHalfDims();
  float uRaw = aRib.x;
  float u = uRaw * uReveal;
  float du = max(0.012 * uReveal, 0.002);

  float deep = 0.0;
  float satin = 1.0;
  float dummy1 = 0.0;
  float dummy2 = 1.0;

  vec3 pCur = evalPoint(u, hd, deep, satin);
  vec3 pPrev = evalPoint(max(u - du, 0.0), hd, dummy1, dummy2);
  vec3 pNext = evalPoint(min(u + du, uReveal), hd, dummy1, dummy2);

  vec4 cCur = projectWorld(pCur, hd);
  vec4 cPrev = projectWorld(pPrev, hd);
  vec4 cNext = projectWorld(pNext, hd);

  vec2 screenCur = cCur.xy * uRes * 0.5;
  vec2 screenPrev = cPrev.xy * uRes * 0.5;
  vec2 screenNext = cNext.xy * uRes * 0.5;

  vec2 dir = screenNext - screenPrev;
  float dirLen = length(dir);
  vec2 tang = dirLen > 0.0001 ? dir / dirLen : vec2(-1.0, 0.0);
  vec2 norm = vec2(-tang.y, tang.x);

  float wDist = cCur.w;
  float sharpPx = uWidth * uDpr * (6.0 / wDist) * (0.55 + 0.9 * aSeed1.y);
  float blurPx = abs(wDist - uFocus) * uDof * uDpr;
  float totalPx = min(sharpPx + blurPx, 78.0 * uDpr);
  float dofAtten = clamp(sharpPx / max(totalPx, 0.001), 0.08, 1.0);

  vec2 ndcOffset = (norm * aRib.y * totalPx) / (uRes * 0.5);
  gl_Position = vec4(cCur.xy + ndcOffset, 0.0, 1.0);

  // Soft 6% tip fade + gentle origin fade
  float tipFade = 1.0 - smoothstep(0.94, 1.0, uRaw);
  float startFade = uMode == 3 ? smoothstep(0.0, 0.08, uRaw) : smoothstep(0.0, 0.03, uRaw);

  // Ragged particle wall dim left of uWallX (per-strand offset +-1.75%)
  float screenX01 = cCur.x * 0.5 + 0.5;
  float strandWall = uWallX + (aSeed1.w - 0.5) * 0.035;
  float behindWall = 1.0 - smoothstep(strandWall - 0.025, strandWall + 0.02, screenX01);
  float wallFactor = uMode == 0 ? mix(1.0, mix(1.0, 0.28, behindWall), uWallDim) : 1.0;

  // Iris brightness falloff along fibre (1.1 -> 0.7)
  float irisFalloff = uMode == 3 ? mix(1.15, 0.65, uRaw) : 1.0;

  vSide = aRib.y;
  vU = uRaw;
  vDeepMix = deep;
  vCoreMix = uMode == 3 ? (1.0 - smoothstep(0.0, 0.35, uRaw)) : (0.35 + 0.65 * (1.0 - deep));
  vBright = (0.55 + 0.95 * aSeed1.z) * satin * irisFalloff;
  vAlpha = uAlpha * dofAtten * tipFade * startFade * wallFactor;
}
`;

export const STRAND_FRAG = `#version 300 es
precision highp float;

in float vSide;
in float vU;
in float vBright;
in float vCoreMix;
in float vAlpha;
in float vDeepMix;

out vec4 outColor;

// Palette in linear space (squared sRGB)
const vec3 COL_HIGHLIGHT = vec3(0.9686 * 0.9686, 0.9020 * 0.9020, 0.7686 * 0.7686); // #f7e6c4
const vec3 COL_GOLD      = vec3(0.9059 * 0.9059, 0.7412 * 0.7412, 0.3922 * 0.3922); // #e7bd64
const vec3 COL_DEEP      = vec3(0.6471 * 0.6471, 0.4314 * 0.4314, 0.2118 * 0.2118); // #a56e36

void main() {
  if (vAlpha <= 0.0005) discard;
  float x = vSide;
  float body = exp(-x * x * 2.4);
  float core = exp(-x * x * 14.0);

  vec3 baseCol = mix(COL_GOLD, COL_DEEP, clamp(vDeepMix, 0.0, 1.0));
  vec3 col = baseCol * body * 0.68 + COL_HIGHLIGHT * core * (0.48 + 0.52 * vCoreMix);

  float energy = vAlpha * vBright * 0.165;
  outColor = vec4(col * energy, 1.0);
}
`;

export const BEAD_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aSeed1;
layout(location = 1) in vec4 aSeed2;

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uCamDolly;
uniform float uCamYaw;
uniform vec2 uOrigin;
uniform float uLength;
uniform float uSpread;
uniform float uWaveAmp;
uniform float uDroop;
uniform float uCurl;
uniform float uWallX;
uniform float uAlpha;
uniform float uIsBrush;
uniform float uNodeOnly; // 1.0 to render glowing node at uOrigin

out float vBright;
out float vSoftDisc;
out float vAlpha;

const float FOV_Y = 0.5235987756;

vec2 getHalfDims() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  float hh = 6.0 * tan(FOV_Y * 0.5);
  return vec2(hh * aspect, hh);
}

vec3 screenToWorld(vec2 s, vec2 hd) {
  return vec3((s.x - 0.5) * 2.0 * hd.x, (0.5 - s.y) * 2.0 * hd.y, 0.0);
}

vec4 projectWorld(vec3 wp) {
  vec3 p = wp;
  float cy = cos(uCamYaw);
  float sy = sin(uCamYaw);
  p.xz = mat2(cy, -sy, sy, cy) * p.xz;
  float camZ = 6.0 - uCamDolly;
  float dz = max(camZ - p.z, 0.35);
  float f = 1.0 / tan(FOV_Y * 0.5);
  float aspect = uRes.x / max(uRes.y, 1.0);
  return vec4((p.x * f / aspect) / dz, (p.y * f) / dz, 0.0, dz);
}

void main() {
  if (uAlpha <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }

  vec2 hd = getHalfDims();

  if (uNodeOnly > 0.5) {
    vec3 wp = screenToWorld(uOrigin, hd);
    vec4 proj = projectWorld(wp);
    gl_Position = vec4(proj.xy, 0.0, 1.0);
    gl_PointSize = (64.0 + 18.0 * sin(uTime * 3.0)) * uDpr * (6.0 / proj.w);
    vBright = 1.65;
    vSoftDisc = 1.0;
    vAlpha = uAlpha * 0.72;
    return;
  }

  vec3 orig = screenToWorld(uOrigin, hd);
  float r = aSeed1.x;
  float signedR = (r - 0.5) * 2.0;
  float outerBias = sign(signedR) * pow(abs(signedR), 0.78);
  float layerVal = (floor(r * 7.0) + 0.5) / 7.0;
  float angleNorm = aSeed2.z < 0.55 ? mix(outerBias, (layerVal - 0.5) * 2.0, 0.72) : outerBias;
  if (uIsBrush > 0.5) angleNorm = sign(signedR) * (0.14 + 0.86 * abs(angleNorm));

  float theta0 = angleNorm * uSpread * 0.52;
  float lenWorld = uLength * hd.x * (0.78 + 0.42 * aSeed1.w);
  float s0 = (uIsBrush > 0.5 ? 0.34 : 0.48) * lenWorld;
  float freq = 1.6 + aSeed2.w * 2.0;
  float phase = aSeed2.x * 6.2831853;
  float speed = 0.65 + aSeed2.y * 0.85;
  float waveAmpBase = (0.06 + 0.14 * aSeed1.y) * max(uWaveAmp * 4.2, 0.25);

  // Target wall crossing x
  float strandWallX = uWallX + (aSeed1.w - 0.5) * 0.035 - 0.008;
  bool isWallBead = aSeed2.y < 0.62;
  float twinkleU = 0.35 + 0.52 * fract(aSeed1.z + uTime * 0.06 * speed);

  // Walk strand in 28 steps to find wall crossing
  vec2 pos2 = orig.xy;
  vec3 bestWorld = orig;
  float ds = lenWorld / 28.0;
  float curS = 0.0;
  bool found = false;

  for (int i = 0; i < 28; i++) {
    curS += ds;
    float sn = curS / max(lenWorld, 0.0001);
    float ratio = curS / max(s0, 0.0001);
    float bend = mix(1.0 - exp(-ratio), 1.0 - exp(-ratio * ratio), aSeed2.z);
    float stemGate = uIsBrush > 0.5 ? smoothstep(0.06, 0.22, sn) : 1.0;
    float wave = sin(curS * freq + phase - uTime * speed * 1.4) * waveAmpBase * smoothstep(0.0, 0.35, sn);
    float extraCurl = uCurl * (1.0 - aSeed2.z) * theta0 * 0.55 * (0.4 + 0.6 * aSeed1.w) * sn;
    float droop = -uDroop * sn * sn * 0.42 * stemGate;
    float heading = max((theta0 * bend + extraCurl) * stemGate + wave + droop, -1.62);

    pos2.x -= cos(heading) * ds;
    pos2.y += sin(heading) * ds;

    float az = (aSeed2.x - 0.5) * 1.4;
    vec3 cand = vec3(pos2.x, pos2.y, sin(az) * (curS * 0.38));

    if (isWallBead && !found) {
      vec4 cp = projectWorld(cand);
      float sx = cp.x * 0.5 + 0.5;
      if (sx <= strandWallX) {
        bestWorld = cand;
        found = true;
      }
    } else if (!isWallBead && sn >= twinkleU && !found) {
      bestWorld = cand;
      found = true;
    }
  }

  if (!found) {
    bestWorld = vec3(pos2.x, pos2.y, 0.0);
  }

  // Small horizontal jitter
  bestWorld.x += (aSeed2.w - 0.5) * 0.04;

  vec4 proj = projectWorld(bestWorld);
  gl_Position = vec4(proj.xy, 0.0, 1.0);

  float narrowScale = clamp(uRes.x / 1200.0, 0.65, 1.0);
  bool bigDisc = isWallBead && aSeed1.z > 0.93;
  float baseDot = min((3.0 + aSeed1.y * aSeed1.y * 10.0) * (6.0 / proj.w) * narrowScale, 13.0);
  float ptSize = bigDisc ? min(baseDot * 7.0, 110.0) : baseDot;

  gl_PointSize = ptSize * uDpr;
  vSoftDisc = bigDisc ? 1.0 : 0.0;
  float twinkle = 0.72 + 0.28 * sin(uTime * (2.2 + aSeed2.y * 3.0) + phase);
  vBright = (0.7 + 1.2 * aSeed1.z) * twinkle;
  vAlpha = uAlpha * (bigDisc ? 0.16 : 0.85);
}
`;

export const BEAD_FRAG = `#version 300 es
precision highp float;

in float vBright;
in float vSoftDisc;
in float vAlpha;

out vec4 outColor;

const vec3 COL_HIGHLIGHT = vec3(0.9686 * 0.9686, 0.9020 * 0.9020, 0.7686 * 0.7686);
const vec3 COL_GOLD      = vec3(0.9059 * 0.9059, 0.7412 * 0.7412, 0.3922 * 0.3922);

void main() {
  if (vAlpha <= 0.001) discard;
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(p, p);
  if (d2 > 1.0) discard;

  float falloff = vSoftDisc > 0.5
    ? pow(1.0 - d2, 2.2)
    : exp(-d2 * 5.2) + 0.55 * exp(-d2 * 16.0);

  vec3 col = mix(COL_GOLD, COL_HIGHLIGHT, vSoftDisc > 0.5 ? 0.35 : exp(-d2 * 8.0));
  outColor = vec4(col * falloff * vBright * vAlpha * 0.65, 1.0);
}
`;

export const BOKEH_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aSeed; // x: startX, y: startY, z: sizeRand, w: speedRand

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uScrollParallax;
uniform float uAlpha;

out float vAlpha;

void main() {
  if (uAlpha <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }

  float driftX = fract(aSeed.x - uTime * (0.008 + 0.012 * aSeed.w) - uScrollParallax * (0.04 + 0.06 * aSeed.z));
  float floatY = aSeed.y + sin(uTime * (0.35 + 0.4 * aSeed.w) + aSeed.x * 12.0) * 0.035;

  vec2 ndc = vec2(driftX * 2.0 - 1.0, 1.0 - floatY * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);

  float sz = (10.0 + aSeed.z * aSeed.z * 150.0) * clamp(uRes.x / 1440.0, 0.55, 1.15);
  gl_PointSize = sz * uDpr;
  vAlpha = uAlpha * (0.32 + 0.68 * (1.0 - aSeed.z * 0.6));
}
`;

export const BOKEH_FRAG = `#version 300 es
precision highp float;

in float vAlpha;
out vec4 outColor;

const vec3 COL_GOLD = vec3(0.9059 * 0.9059, 0.7412 * 0.7412, 0.3922 * 0.3922);
const vec3 COL_HIGH = vec3(0.9686 * 0.9686, 0.9020 * 0.9020, 0.7686 * 0.7686);

void main() {
  if (vAlpha <= 0.001) discard;
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float disc = smoothstep(1.0, 0.25, r) * (0.72 + 0.28 * smoothstep(0.6, 0.95, r));
  vec3 col = mix(COL_GOLD, COL_HIGH, 0.25);
  outColor = vec4(col * disc * vAlpha * 0.14, 1.0);
}
`;

export const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID & 1) * 2, (gl_VertexID >> 1) * 2);
  vUv = pos;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

// Separable 9-tap Gaussian blur
export const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir; // texelSize * axis
out vec4 outColor;

void main() {
  vec3 acc = texture(uTex, vUv).rgb * 0.227027027;
  acc += texture(uTex, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
  acc += texture(uTex, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
  acc += texture(uTex, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
  acc += texture(uTex, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
  outColor = vec4(acc, 1.0);
}
`;

// Composite with 1 - exp(-c * 0.95) over linear #0e0904 stage background
export const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSharp;
uniform sampler2D uBlur4;
uniform sampler2D uBlur8;
uniform float uUseBlur8;
out vec4 outColor;

// #0e0904 in linear space
const vec3 STAGE_LIN = vec3(
  (14.0 / 255.0) * (14.0 / 255.0),
  (9.0 / 255.0) * (9.0 / 255.0),
  (4.0 / 255.0) * (4.0 / 255.0)
);

void main() {
  vec3 sharp = texture(uSharp, vUv).rgb;
  vec3 b4 = texture(uBlur4, vUv).rgb;
  vec3 b8 = uUseBlur8 > 0.5 ? texture(uBlur8, vUv).rgb : b4 * 0.7;

  vec3 c = sharp + b4 * 0.26 + b8 * 0.34;
  vec3 mapped = 1.0 - exp(-c * 0.95);
  vec3 lin = STAGE_LIN + mapped * (1.0 - STAGE_LIN);
  vec3 srgb = pow(clamp(lin, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(srgb, 1.0);
}
`;
