import {
  STRAND_VERT,
  STRAND_FRAG,
  BEAD_VERT,
  BEAD_FRAG,
  BOKEH_VERT,
  BOKEH_FRAG,
  FULLSCREEN_VERT,
  BLUR_FRAG,
  COMPOSITE_FRAG,
} from './fibreShaders';
import type { StoryState } from './tracks';

interface RenderTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error('Failed to create WebGL shader');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || 'unknown shader error';
    gl.deleteShader(sh);
    throw new Error(log);
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Failed to create WebGL program');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'unknown link error';
    gl.deleteProgram(prog);
    throw new Error(log);
  }
  return prog;
}

function detectSoftwareGl(gl: WebGL2RenderingContext): boolean {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  if (!ext) return false;
  const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
  return /SwiftShader|llvmpipe|Software|Mesa|Basic Render/i.test(renderer);
}

export class FibreRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  public readonly isSoftwareGl: boolean;
  private useFloatFbo: boolean;

  private strandProg: WebGLProgram;
  private beadProg: WebGLProgram;
  private bokehProg: WebGLProgram;
  private blurProg: WebGLProgram;
  private compProg: WebGLProgram;

  private strandLocs: Record<string, WebGLUniformLocation | null> = {};
  private beadLocs: Record<string, WebGLUniformLocation | null> = {};
  private bokehLocs: Record<string, WebGLUniformLocation | null> = {};
  private blurLocs: Record<string, WebGLUniformLocation | null> = {};
  private compLocs: Record<string, WebGLUniformLocation | null> = {};

  private ribbonVertCount: number;
  private ribbonVbo: WebGLBuffer;
  private heroVao: WebGLVertexArrayObject;
  private brushVao: WebGLVertexArrayObject;
  private beamVao: WebGLVertexArrayObject;
  private lineVao: WebGLVertexArrayObject;
  private irisVao: WebGLVertexArrayObject;
  private heroBeadVao: WebGLVertexArrayObject;
  private brushBeadVao: WebGLVertexArrayObject;
  private nodeBeadVao: WebGLVertexArrayObject;
  private bokehVao: WebGLVertexArrayObject;
  private fsVao: WebGLVertexArrayObject;

  private heroCount: number;
  private brushCount: number;
  private beamCount: number;
  private irisCount: number;
  private beadCount: number;
  private bokehCount = 30;

  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];
  private rtSharp: RenderTarget | null = null;
  private rtQ1: RenderTarget | null = null;
  private rtQ2: RenderTarget | null = null;
  private rtE1: RenderTarget | null = null;
  private rtE2: RenderTarget | null = null;

  private width = 1;
  private height = 1;
  private dpr = 1;
  private disposed = false;
  private readonly isMobileDevice: boolean;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      throw new Error('WebGL2 unavailable');
    }
    this.gl = gl;
    this.isSoftwareGl = detectSoftwareGl(gl);
    this.isMobileDevice =
      typeof navigator !== 'undefined' &&
      /Mobi|Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    // Require BOTH float color buffer AND linear float texture filtering (prevents black FBO on iOS Safari / Adreno)
    const floatExt =
      !this.isSoftwareGl && !this.isMobileDevice
        ? gl.getExtension('EXT_color_buffer_float')
        : null;
    const floatLinearExt = floatExt ? gl.getExtension('OES_texture_float_linear') : null;
    this.useFloatFbo = Boolean(floatExt && floatLinearExt);

    this.strandProg = createProgram(gl, STRAND_VERT, STRAND_FRAG);
    this.beadProg = createProgram(gl, BEAD_VERT, BEAD_FRAG);
    this.bokehProg = createProgram(gl, BOKEH_VERT, BOKEH_FRAG);
    this.blurProg = createProgram(gl, FULLSCREEN_VERT, BLUR_FRAG);
    this.compProg = createProgram(gl, FULLSCREEN_VERT, COMPOSITE_FRAG);

    const strandUniforms = [
      'uRes', 'uDpr', 'uTime', 'uMode', 'uCamDolly', 'uCamYaw',
      'uOrigin', 'uLength', 'uSpread', 'uReveal', 'uDensity', 'uAlpha',
      'uWidth', 'uFocus', 'uDof', 'uWaveAmp', 'uDroop', 'uCurl',
      'uWallX', 'uWallDim', 'uIsBrush',
      'uBeamRadius', 'uBeamRoll', 'uHourglassMorph', 'uHourglassTwist',
      'uTubeMorph', 'uTubeScale', 'uTubeZ', 'uTubeXDrift', 'uTubeTiltX',
      'uIrisInner', 'uIrisOuter', 'uIrisTilt',
    ];
    for (const u of strandUniforms) {
      this.strandLocs[u] = gl.getUniformLocation(this.strandProg, u);
    }

    const beadUniforms = [
      'uRes', 'uDpr', 'uTime', 'uCamDolly', 'uCamYaw',
      'uOrigin', 'uLength', 'uSpread', 'uWaveAmp', 'uDroop',
      'uCurl', 'uWallX', 'uAlpha', 'uIsBrush', 'uNodeOnly',
    ];
    for (const u of beadUniforms) {
      this.beadLocs[u] = gl.getUniformLocation(this.beadProg, u);
    }

    for (const u of ['uRes', 'uDpr', 'uTime', 'uScrollParallax', 'uAlpha']) {
      this.bokehLocs[u] = gl.getUniformLocation(this.bokehProg, u);
    }
    for (const u of ['uTex', 'uDir']) {
      this.blurLocs[u] = gl.getUniformLocation(this.blurProg, u);
    }
    for (const u of ['uSharp', 'uBlur4', 'uBlur8', 'uUseBlur8']) {
      this.compLocs[u] = gl.getUniformLocation(this.compProg, u);
    }

    // Software WebGL & mobile GPUs use leaner vertex/instance counts to avoid memory eviction
    const liteMode = this.isSoftwareGl || this.isMobileDevice;
    const segs = liteMode ? 44 : 96;
    this.heroCount = liteMode ? 170 : 300;
    this.brushCount = liteMode ? 220 : 460;
    this.beamCount = liteMode ? 140 : 250;
    this.irisCount = liteMode ? 320 : 720;
    this.beadCount = liteMode ? 160 : 300;

    // Build triangle-strip ribbon geometry: (segs + 1) * 2 vertices
    this.ribbonVertCount = (segs + 1) * 2;
    const ribData = new Float32Array(this.ribbonVertCount * 2);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      ribData[i * 4 + 0] = u;
      ribData[i * 4 + 1] = -1;
      ribData[i * 4 + 2] = u;
      ribData[i * 4 + 3] = 1;
    }
    this.ribbonVbo = this.createBuffer(ribData);

    const heroSeeds = this.generateSeeds(this.heroCount, 101);
    const brushSeeds = this.generateSeeds(this.brushCount, 202);
    const beamSeeds = this.generateSeeds(this.beamCount, 303);
    const lineSeeds = this.generateSeeds(1, 404);
    const irisSeeds = this.generateSeeds(this.irisCount, 505);

    this.heroVao = this.createStrandVao(heroSeeds);
    this.brushVao = this.createStrandVao(brushSeeds);
    this.beamVao = this.createStrandVao(beamSeeds);
    this.lineVao = this.createStrandVao(lineSeeds);
    this.irisVao = this.createStrandVao(irisSeeds);

    this.heroBeadVao = this.createBeadVao(heroSeeds, this.beadCount);
    this.brushBeadVao = this.createBeadVao(brushSeeds, this.beadCount);
    this.nodeBeadVao = this.createBeadVao(lineSeeds, 1);

    const bokehData = new Float32Array(this.bokehCount * 4);
    const rng = mulberry32(808);
    for (let i = 0; i < this.bokehCount; i++) {
      bokehData[i * 4 + 0] = rng();
      bokehData[i * 4 + 1] = 0.08 + rng() * 0.84;
      bokehData[i * 4 + 2] = rng();
      bokehData[i * 4 + 3] = rng();
    }
    this.bokehVao = this.createBokehVao(bokehData);

    const fsVao = gl.createVertexArray();
    if (!fsVao) throw new Error('Failed to create fullscreen VAO');
    this.fsVao = fsVao;
    this.vaos.push(fsVao);

    this.resize(
      canvas.clientWidth || window.innerWidth || 360,
      canvas.clientHeight || window.innerHeight || 640
    );
  }

  private createBuffer(data: Float32Array): WebGLBuffer {
    const gl = this.gl;
    const buf = gl.createBuffer();
    if (!buf) throw new Error('Failed to create buffer');
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    this.buffers.push(buf);
    return buf;
  }

  private generateSeeds(count: number, seed: number): Float32Array {
    const rng = mulberry32(seed);
    const data = new Float32Array(count * 8);
    for (let i = 0; i < count; i++) {
      data[i * 8 + 0] = (i + rng()) / count;
      data[i * 8 + 1] = rng();
      data[i * 8 + 2] = rng();
      data[i * 8 + 3] = rng();
      data[i * 8 + 4] = rng();
      data[i * 8 + 5] = rng();
      data[i * 8 + 6] = rng();
      data[i * 8 + 7] = rng();
    }
    return data;
  }

  private createStrandVao(seedData: Float32Array): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Failed to create strand VAO');
    this.vaos.push(vao);
    gl.bindVertexArray(vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.ribbonVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    const instBuf = this.createBuffer(seedData);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(2, 1);

    gl.bindVertexArray(null);
    return vao;
  }

  private createBeadVao(seedData: Float32Array, count: number): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Failed to create bead VAO');
    this.vaos.push(vao);
    gl.bindVertexArray(vao);

    const slice = seedData.subarray(0, Math.min(seedData.length, count * 8));
    const buf = this.createBuffer(slice);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);

    gl.bindVertexArray(null);
    return vao;
  }

  private createBokehVao(data: Float32Array): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Failed to create bokeh VAO');
    this.vaos.push(vao);
    gl.bindVertexArray(vao);

    const buf = this.createBuffer(data);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);

    gl.bindVertexArray(null);
    return vao;
  }

  private createTarget(w: number, h: number): RenderTarget {
    const gl = this.gl;
    const width = Math.max(2, Math.floor(w));
    const height = Math.max(2, Math.floor(h));
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) throw new Error('Failed to create FBO');

    const attach = (useFloat: boolean): number => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const internalFormat = useFloat ? gl.RGBA16F : gl.RGBA8;
      const type = useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    };

    let status = attach(this.useFloatFbo);
    if (status !== gl.FRAMEBUFFER_COMPLETE && this.useFloatFbo) {
      this.useFloatFbo = false;
      status = attach(false);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      throw new Error(`Incomplete WebGL2 FBO status: ${status}`);
    }

    return { fbo, tex, width, height };
  }

  private deleteTarget(rt: RenderTarget | null): void {
    if (!rt) return;
    this.gl.deleteFramebuffer(rt.fbo);
    this.gl.deleteTexture(rt.tex);
  }

  public resize(cssWidth: number, cssHeight: number): void {
    if (this.disposed) return;
    const safeCssW = Math.max(320, cssWidth || window.innerWidth || 320);
    const safeCssH = Math.max(400, cssHeight || window.innerHeight || 400);
    const rawDpr = window.devicePixelRatio || 1;
    this.dpr = this.isSoftwareGl
      ? 1.0
      : this.isMobileDevice
        ? Math.min(rawDpr, 1.25)
        : Math.min(rawDpr, 1.6);
    const w = Math.max(2, Math.floor(safeCssW * this.dpr));
    const h = Math.max(2, Math.floor(safeCssH * this.dpr));
    if (w === this.width && h === this.height && this.rtSharp) return;

    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;

    this.deleteTarget(this.rtSharp);
    this.deleteTarget(this.rtQ1);
    this.deleteTarget(this.rtQ2);
    this.deleteTarget(this.rtE1);
    this.deleteTarget(this.rtE2);

    this.rtSharp = this.createTarget(w, h);
    this.rtQ1 = this.createTarget(w / 4, h / 4);
    this.rtQ2 = this.createTarget(w / 4, h / 4);
    if (!this.isSoftwareGl && !this.isMobileDevice) {
      this.rtE1 = this.createTarget(w / 8, h / 8);
      this.rtE2 = this.createTarget(w / 8, h / 8);
    } else {
      this.rtE1 = null;
      this.rtE2 = null;
    }
  }

  public render(state: StoryState, timeSec: number, scrollUnit: number): void {
    if (this.disposed || !this.rtSharp || !this.rtQ1 || !this.rtQ2) return;
    const gl = this.gl;

    // 1. Render all glowing fibres, beads & bokeh additively into linear sharp target
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtSharp.fbo);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // Bokeh discs
    if (state.bokehAlpha > 0.002) {
      gl.useProgram(this.bokehProg);
      gl.uniform2f(this.bokehLocs.uRes, this.width, this.height);
      gl.uniform1f(this.bokehLocs.uDpr, this.dpr);
      gl.uniform1f(this.bokehLocs.uTime, timeSec);
      gl.uniform1f(this.bokehLocs.uScrollParallax, scrollUnit);
      gl.uniform1f(this.bokehLocs.uAlpha, state.bokehAlpha);
      gl.bindVertexArray(this.bokehVao);
      gl.drawArrays(gl.POINTS, 0, this.bokehCount);
    }

    // Strands program
    gl.useProgram(this.strandProg);
    gl.uniform2f(this.strandLocs.uRes, this.width, this.height);
    gl.uniform1f(this.strandLocs.uDpr, this.dpr);
    gl.uniform1f(this.strandLocs.uTime, timeSec);
    gl.uniform1f(this.strandLocs.uCamDolly, state.camDolly);
    gl.uniform1f(this.strandLocs.uCamYaw, state.camYaw);

    // Hero Fan (mode 0)
    if (state.heroAlpha > 0.005 && state.heroLength > 0.005) {
      gl.uniform1i(this.strandLocs.uMode, 0);
      gl.uniform2f(this.strandLocs.uOrigin, state.heroOriginX, state.heroOriginY);
      gl.uniform1f(this.strandLocs.uLength, 2.1 * state.heroLength);
      gl.uniform1f(this.strandLocs.uSpread, state.heroSpread);
      gl.uniform1f(this.strandLocs.uReveal, 1.0);
      gl.uniform1f(this.strandLocs.uDensity, state.heroDensity);
      gl.uniform1f(this.strandLocs.uAlpha, state.heroAlpha * 1.15);
      gl.uniform1f(this.strandLocs.uWidth, 2.25);
      gl.uniform1f(this.strandLocs.uFocus, state.heroFocus);
      gl.uniform1f(this.strandLocs.uDof, 3.2);
      gl.uniform1f(this.strandLocs.uWaveAmp, state.heroWaveAmp);
      gl.uniform1f(this.strandLocs.uDroop, 0.14);
      gl.uniform1f(this.strandLocs.uCurl, state.heroCurl);
      gl.uniform1f(this.strandLocs.uWallX, state.heroWallX);
      gl.uniform1f(this.strandLocs.uWallDim, state.heroWallDim);
      gl.uniform1f(this.strandLocs.uIsBrush, 0.0);
      gl.bindVertexArray(this.heroVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount, this.heroCount);
    }

    // Single connecting Line (mode 2)
    if (state.lineReveal > 0.005) {
      gl.uniform1i(this.strandLocs.uMode, 2);
      gl.uniform2f(this.strandLocs.uOrigin, state.nodeX, 0.5);
      gl.uniform1f(this.strandLocs.uReveal, state.lineReveal);
      gl.uniform1f(this.strandLocs.uDensity, 1.0);
      gl.uniform1f(this.strandLocs.uAlpha, 2.6 * state.lineReveal);
      gl.uniform1f(this.strandLocs.uWidth, 3.8);
      gl.uniform1f(this.strandLocs.uFocus, 6.0 - state.camDolly * 0.5);
      gl.uniform1f(this.strandLocs.uDof, 1.2);
      gl.bindVertexArray(this.lineVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount, 1);
    }

    // Node Brush (mode 0, isBrush = 1)
    if (state.brushAlpha > 0.005 && state.brushReveal > 0.005) {
      gl.uniform1i(this.strandLocs.uMode, 0);
      gl.uniform2f(this.strandLocs.uOrigin, state.brushOriginX, state.brushOriginY);
      gl.uniform1f(this.strandLocs.uLength, 1.35);
      gl.uniform1f(this.strandLocs.uSpread, state.brushSpread);
      gl.uniform1f(this.strandLocs.uReveal, state.brushReveal);
      gl.uniform1f(this.strandLocs.uDensity, 1.0);
      gl.uniform1f(this.strandLocs.uAlpha, state.brushAlpha * 0.96);
      gl.uniform1f(this.strandLocs.uWidth, state.brushWidth);
      gl.uniform1f(this.strandLocs.uFocus, state.brushFocus);
      gl.uniform1f(this.strandLocs.uDof, 2.8);
      gl.uniform1f(this.strandLocs.uWaveAmp, 0.12);
      gl.uniform1f(this.strandLocs.uDroop, state.brushDroop);
      gl.uniform1f(this.strandLocs.uCurl, 0.24);
      gl.uniform1f(this.strandLocs.uWallX, state.wall2X);
      gl.uniform1f(this.strandLocs.uWallDim, state.wall2Active);
      gl.uniform1f(this.strandLocs.uIsBrush, 1.0);
      gl.bindVertexArray(this.brushVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount, this.brushCount);
    }

    // Beam -> Hourglass -> Catmull-Rom Satin Tube (mode 1)
    if (state.beamAlpha > 0.005 && state.beamReveal > 0.005) {
      gl.uniform1i(this.strandLocs.uMode, 1);
      gl.uniform2f(this.strandLocs.uOrigin, state.beamAnchorX, 0.5);
      gl.uniform1f(this.strandLocs.uReveal, state.beamReveal);
      gl.uniform1f(this.strandLocs.uDensity, 1.0);
      gl.uniform1f(this.strandLocs.uAlpha, state.beamAlpha * 1.18);
      gl.uniform1f(this.strandLocs.uWidth, state.beamWidth);
      gl.uniform1f(this.strandLocs.uFocus, state.beamFocus);
      gl.uniform1f(this.strandLocs.uDof, 2.2);
      gl.uniform1f(this.strandLocs.uBeamRadius, state.beamRadius);
      gl.uniform1f(this.strandLocs.uBeamRoll, state.beamRoll);
      gl.uniform1f(this.strandLocs.uHourglassMorph, state.hourglassMorph);
      gl.uniform1f(this.strandLocs.uHourglassTwist, state.hourglassTwist);
      gl.uniform1f(this.strandLocs.uTubeMorph, state.tubeMorph);
      gl.uniform1f(this.strandLocs.uTubeScale, state.tubeScale);
      gl.uniform1f(this.strandLocs.uTubeZ, state.tubeZ);
      gl.uniform1f(this.strandLocs.uTubeXDrift, state.tubeXDrift);
      gl.uniform1f(this.strandLocs.uTubeTiltX, state.tubeTiltX);
      gl.bindVertexArray(this.beamVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount, this.beamCount);
    }

    // Radial Golden Iris (mode 3)
    if (state.irisAlpha > 0.005) {
      gl.uniform1i(this.strandLocs.uMode, 3);
      gl.uniform2f(this.strandLocs.uOrigin, 0.5, state.irisY);
      gl.uniform1f(this.strandLocs.uReveal, 1.0);
      gl.uniform1f(this.strandLocs.uDensity, 1.0);
      gl.uniform1f(this.strandLocs.uAlpha, state.irisAlpha * 1.05);
      gl.uniform1f(this.strandLocs.uWidth, 2.1);
      gl.uniform1f(this.strandLocs.uFocus, 6.0);
      gl.uniform1f(this.strandLocs.uDof, 1.6);
      gl.uniform1f(this.strandLocs.uIrisInner, state.irisInner);
      gl.uniform1f(this.strandLocs.uIrisOuter, state.irisOuter);
      gl.uniform1f(this.strandLocs.uIrisTilt, state.irisTilt);
      gl.bindVertexArray(this.irisVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.ribbonVertCount, this.irisCount);
    }

    // Particle Wall Beads & Wall Node Glow
    gl.useProgram(this.beadProg);
    gl.uniform2f(this.beadLocs.uRes, this.width, this.height);
    gl.uniform1f(this.beadLocs.uDpr, this.dpr);
    gl.uniform1f(this.beadLocs.uTime, timeSec);
    gl.uniform1f(this.beadLocs.uCamDolly, state.camDolly);
    gl.uniform1f(this.beadLocs.uCamYaw, state.camYaw);

    if (state.heroBeadAlpha > 0.005) {
      gl.uniform2f(this.beadLocs.uOrigin, state.heroOriginX, state.heroOriginY);
      gl.uniform1f(this.beadLocs.uLength, 2.1 * state.heroLength);
      gl.uniform1f(this.beadLocs.uSpread, state.heroSpread);
      gl.uniform1f(this.beadLocs.uWaveAmp, state.heroWaveAmp);
      gl.uniform1f(this.beadLocs.uDroop, 0.14);
      gl.uniform1f(this.beadLocs.uCurl, state.heroCurl);
      gl.uniform1f(this.beadLocs.uWallX, state.heroWallX);
      gl.uniform1f(this.beadLocs.uAlpha, state.heroBeadAlpha);
      gl.uniform1f(this.beadLocs.uIsBrush, 0.0);
      gl.uniform1f(this.beadLocs.uNodeOnly, 0.0);
      gl.bindVertexArray(this.heroBeadVao);
      gl.drawArrays(gl.POINTS, 0, Math.min(this.beadCount, this.heroCount));
    }

    if (state.nodeGlow > 0.005) {
      gl.uniform2f(this.beadLocs.uOrigin, state.nodeX, 0.5);
      gl.uniform1f(this.beadLocs.uAlpha, state.nodeGlow);
      gl.uniform1f(this.beadLocs.uNodeOnly, 1.0);
      gl.bindVertexArray(this.nodeBeadVao);
      gl.drawArrays(gl.POINTS, 0, 1);
    }

    if (state.wall2BeadAlpha > 0.005 && state.brushAlpha > 0.01) {
      gl.uniform2f(this.beadLocs.uOrigin, state.brushOriginX, state.brushOriginY);
      gl.uniform1f(this.beadLocs.uLength, 1.35);
      gl.uniform1f(this.beadLocs.uSpread, state.brushSpread);
      gl.uniform1f(this.beadLocs.uWaveAmp, 0.12);
      gl.uniform1f(this.beadLocs.uDroop, state.brushDroop);
      gl.uniform1f(this.beadLocs.uCurl, 0.24);
      gl.uniform1f(this.beadLocs.uWallX, state.wall2X);
      gl.uniform1f(this.beadLocs.uAlpha, state.wall2BeadAlpha * state.brushAlpha);
      gl.uniform1f(this.beadLocs.uIsBrush, 1.0);
      gl.uniform1f(this.beadLocs.uNodeOnly, 0.0);
      gl.bindVertexArray(this.brushBeadVao);
      gl.drawArrays(gl.POINTS, 0, Math.min(this.beadCount, this.brushCount));
    }

    gl.disable(gl.BLEND);

    // 2. Separable 9-tap Gaussian bloom at 1/4 resolution (2 passes)
    gl.useProgram(this.blurProg);
    gl.bindVertexArray(this.fsVao);
    gl.uniform1i(this.blurLocs.uTex, 0);

    // Horizontal 1/4
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtQ1.fbo);
    gl.viewport(0, 0, this.rtQ1.width, this.rtQ1.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.rtSharp.tex);
    gl.uniform2f(this.blurLocs.uDir, 1.25 / this.rtQ1.width, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Vertical 1/4
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtQ2.fbo);
    gl.viewport(0, 0, this.rtQ2.width, this.rtQ2.height);
    gl.bindTexture(gl.TEXTURE_2D, this.rtQ1.tex);
    gl.uniform2f(this.blurLocs.uDir, 0.0, 1.25 / this.rtQ2.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 3. Separable 9-tap Gaussian bloom at 1/8 resolution (hardware GPU)
    const hasE = Boolean(this.rtE1 && this.rtE2);
    if (this.rtE1 && this.rtE2) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtE1.fbo);
      gl.viewport(0, 0, this.rtE1.width, this.rtE1.height);
      gl.bindTexture(gl.TEXTURE_2D, this.rtQ2.tex);
      gl.uniform2f(this.blurLocs.uDir, 1.4 / this.rtE1.width, 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtE2.fbo);
      gl.viewport(0, 0, this.rtE2.width, this.rtE2.height);
      gl.bindTexture(gl.TEXTURE_2D, this.rtE1.tex);
      gl.uniform2f(this.blurLocs.uDir, 0.0, 1.4 / this.rtE2.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // 4. Composite & exponential tone map onto screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.compProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.rtSharp.tex);
    gl.uniform1i(this.compLocs.uSharp, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.rtQ2.tex);
    gl.uniform1i(this.compLocs.uBlur4, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.rtE2 ? this.rtE2.tex : this.rtQ2.tex);
    gl.uniform1i(this.compLocs.uBlur8, 2);
    gl.uniform1f(this.compLocs.uUseBlur8, hasE ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    this.deleteTarget(this.rtSharp);
    this.deleteTarget(this.rtQ1);
    this.deleteTarget(this.rtQ2);
    this.deleteTarget(this.rtE1);
    this.deleteTarget(this.rtE2);
    for (const b of this.buffers) gl.deleteBuffer(b);
    for (const v of this.vaos) gl.deleteVertexArray(v);
    gl.deleteProgram(this.strandProg);
    gl.deleteProgram(this.beadProg);
    gl.deleteProgram(this.bokehProg);
    gl.deleteProgram(this.blurProg);
    gl.deleteProgram(this.compProg);
  }
}
