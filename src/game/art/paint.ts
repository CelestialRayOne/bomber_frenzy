// Canvas 2D painting helpers for the code-drawn art. Colours are [r, g, b] (0..255).

export type C2D = CanvasRenderingContext2D;
export type RGB = readonly [number, number, number];

export function hex(s: string): RGB {
  const v = parseInt(s.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function rgba(c: RGB, a = 1): string {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Lighten (k > 0) towards white or darken (k < 0) towards black. */
export function shade(c: RGB, k: number): RGB {
  return k >= 0 ? mix(c, [255, 255, 255], k) : mix(c, [0, 0, 0], -k);
}

export function toInt(c: RGB): number {
  return (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);
}

/** Deterministic PRNG for painters. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rr(ctx: C2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

/** Bevelled-corner rectangle (sci-fi panel). */
export function chamfer(ctx: C2D, x: number, y: number, w: number, h: number, c: number): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

export function vgrad(ctx: C2D, y0: number, y1: number, stops: [number, RGB, number?][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c, a] of stops) g.addColorStop(t, rgba(c, a ?? 1));
  return g;
}

export function hgrad(ctx: C2D, x0: number, x1: number, stops: [number, RGB, number?][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [t, c, a] of stops) g.addColorStop(t, rgba(c, a ?? 1));
  return g;
}

export function lgrad(ctx: C2D, x0: number, y0: number, x1: number, y1: number, stops: [number, RGB, number?][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c, a] of stops) g.addColorStop(t, rgba(c, a ?? 1));
  return g;
}

export function radial(ctx: C2D, x: number, y: number, r0: number, r1: number, stops: [number, RGB, number?][]): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [t, c, a] of stops) g.addColorStop(t, rgba(c, a ?? 1));
  return g;
}

/** Soft glow disc. */
export function glow(ctx: C2D, x: number, y: number, r: number, c: RGB, a = 0.6): void {
  ctx.save();
  ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, c, a], [0.45, c, a * 0.45], [1, c, 0]]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function ellipse(ctx: C2D, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

/** Fill the current path, then outline it (dark ink contour gives the crisp cartoon look). */
export function fillLine(ctx: C2D, fill: string | CanvasGradient, line = 'rgba(8,10,24,0.95)', width = 3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (width > 0) {
    ctx.lineWidth = width;
    ctx.strokeStyle = line;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/** A screw head / rivet. */
export function rivet(ctx: C2D, x: number, y: number, r: number, c: RGB): void {
  ctx.fillStyle = rgba(shade(c, -0.55));
  ctx.beginPath();
  ctx.arc(x, y + r * 0.25, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = radial(ctx, x - r * 0.35, y - r * 0.35, 0, r * 1.2, [[0, shade(c, 0.6)], [1, c]]);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
  ctx.fill();
}

/** Specular highlight streak inside a shape. */
export function shine(ctx: C2D, x: number, y: number, w: number, h: number, a = 0.35): void {
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ellipse(ctx, x, y, w, h, -0.5);
  ctx.fill();
  ctx.restore();
}

export interface Canvas {
  canvas: HTMLCanvasElement;
  ctx: C2D;
}

export function makeCanvas(w: number, h: number): Canvas {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  const ctx = canvas.getContext('2d') as C2D;
  return { canvas, ctx };
}

/** Run `fn` with the context translated and scaled, then restore. */
export function at(ctx: C2D, x: number, y: number, rot: number, sx: number, sy: number, fn: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  fn();
  ctx.restore();
}

/** Hazard stripes clipped to a rect. */
export function stripes(ctx: C2D, x: number, y: number, w: number, h: number, a: RGB, b: RGB, band: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = rgba(a);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = rgba(b);
  for (let k = -h; k < w + h; k += band * 2) {
    ctx.beginPath();
    ctx.moveTo(x + k, y + h);
    ctx.lineTo(x + k + band, y + h);
    ctx.lineTo(x + k + band + h, y);
    ctx.lineTo(x + k + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Five-point star path. */
export function star(ctx: C2D, x: number, y: number, r0: number, r1: number, n = 5, rot = -Math.PI / 2): void {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r0 : r1;
    const a = rot + (i * Math.PI) / n;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
