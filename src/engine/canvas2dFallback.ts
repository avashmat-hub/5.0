import type { StoryState } from './tracks';

/**
 * High-compatibility HTML5 Canvas 2D fallback renderer for devices without WebGL2
 * or where the mobile GPU context is restricted/lost. Draws glowing golden light
 * fibres, hourglass pinch, and radial iris using the exact stage palette.
 */
export class Canvas2DFibreFallback {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 320;
  private height = 400;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.resize(
      canvas.clientWidth || window.innerWidth || 320,
      canvas.clientHeight || window.innerHeight || 400
    );
  }

  public resize(cssW: number, cssH: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(320, Math.floor(cssW || 320));
    this.height = Math.max(400, Math.floor(cssH || 400));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public render(state: StoryState, timeSec: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0e0904';
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';

    // Hero Fan / Brush ribbons
    if (state.heroAlpha > 0.02 || state.brushAlpha > 0.02) {
      const alpha = Math.max(state.heroAlpha, state.brushAlpha);
      const ox = w * (state.heroAlpha >= state.brushAlpha ? Math.min(1.04, state.heroOriginX) : state.brushOriginX);
      const oy = h * (state.heroAlpha >= state.brushAlpha ? state.heroOriginY : state.brushOriginY);
      const count = 44;

      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1) - 0.5;
        const spread = (state.heroAlpha >= state.brushAlpha ? state.heroSpread : state.brushSpread) * 0.48;
        const angle = Math.PI + frac * spread * 1.15;
        const len = w * 1.05 * Math.max(0.35, state.heroLength);
        const wave = Math.sin(timeSec * 1.1 + i * 0.65) * 28;
        const cx = ox + Math.cos(angle) * len * 0.5;
        const cy = oy + Math.sin(angle) * len * 0.38 + wave;
        const ex = ox + Math.cos(angle) * len;
        const ey = oy + Math.sin(angle) * len * 0.78 + wave * 1.4;

        const grad = ctx.createLinearGradient(ox, oy, ex, ey);
        grad.addColorStop(0, `rgba(247, 230, 196, ${0.32 * alpha})`);
        grad.addColorStop(0.45, `rgba(231, 189, 100, ${0.18 * alpha})`);
        grad.addColorStop(1, 'rgba(165, 110, 54, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 5 === 0 ? 2.1 : 1.1;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
      }
    }

    // Hourglass / Beam
    if (state.beamAlpha > 0.02) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const spreadX = w * 0.24 * (0.5 + 0.5 * state.hourglassMorph);
      const count = 36;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const x1 = cx + Math.cos(a - state.hourglassTwist * 0.5) * spreadX;
        const x2 = cx + Math.cos(a + state.hourglassTwist * 0.5) * spreadX;
        ctx.strokeStyle = `rgba(231, 189, 100, ${0.16 * state.beamAlpha})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x2, h);
        ctx.stroke();
      }
    }

    // Radial Golden Iris
    if (state.irisAlpha > 0.02) {
      const cx = w * 0.5;
      const cy = h * state.irisY;
      const rIn = Math.min(w, h) * state.irisInner * 0.42;
      const rOut = Math.min(w, h) * state.irisOuter * 0.72;
      const rays = 90;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + Math.sin(timeSec * 0.3 + i) * 0.015;
        const x1 = cx + Math.cos(ang) * rIn;
        const y1 = cy + Math.sin(ang) * rIn * 0.85;
        const x2 = cx + Math.cos(ang) * rOut;
        const y2 = cy + Math.sin(ang) * rOut * 0.85;
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, `rgba(247, 230, 196, ${0.42 * state.irisAlpha})`);
        grad.addColorStop(0.5, `rgba(231, 189, 100, ${0.22 * state.irisAlpha})`);
        grad.addColorStop(1, 'rgba(165, 110, 54, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  public dispose(): void {
    // Nothing to release for Canvas 2D
  }
}
