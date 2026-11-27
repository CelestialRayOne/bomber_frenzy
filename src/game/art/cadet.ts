// The space cadet: a chibi humanoid in a full suit (owner: default blue, skins later). Painted as rig parts per
// facing; src/game/view/rigs.ts animates them. All sizes in world px (T = 96 per tile).
import { type C2D, type RGB, ellipse, fillLine, glow, hex, lgrad, radial, rgba, rr, shade } from './paint';

export type Facing = 'front' | 'back' | 'side';
const INK = 'rgba(8,10,26,0.95)';
const LW = 3;

export interface CadetColors {
  suit: RGB;
  trim: RGB;
  visor: RGB;
  light: RGB;
}

export const CADET_BLUE: CadetColors = { suit: hex('#2f7bff'), trim: hex('#eef4ff'), visor: hex('#13204a'), light: hex('#3ee8ff') };

export interface PartSpec {
  key: string;
  w: number;
  h: number;
  /** Pivot inside the texture (0..1). */
  ox: number;
  oy: number;
  paint: (ctx: C2D, w: number, h: number) => void;
}

export function cadetParts(prefix: string, c: CadetColors): PartSpec[] {
  const parts: PartSpec[] = [];
  const add = (key: string, w: number, h: number, ox: number, oy: number, paint: PartSpec['paint']) =>
    parts.push({ key: `${prefix}_${key}`, w, h, ox, oy, paint });

  // ---- Head (helmet) ----
  add('head_front', 72, 70, 0.5, 0.92, (ctx, w, h) => helmet(ctx, w, h, c, 'front'));
  add('head_back', 72, 70, 0.5, 0.92, (ctx, w, h) => helmet(ctx, w, h, c, 'back'));
  add('head_side', 72, 70, 0.5, 0.92, (ctx, w, h) => helmet(ctx, w, h, c, 'side'));
  add('crack', 72, 70, 0.5, 0.92, (ctx, w, h) => visorCrack(ctx, w, h));
  // ---- Torso ----
  add('torso_front', 50, 42, 0.5, 0.08, (ctx, w, h) => torso(ctx, w, h, c, 'front'));
  add('torso_back', 50, 42, 0.5, 0.08, (ctx, w, h) => torso(ctx, w, h, c, 'back'));
  add('torso_side', 40, 42, 0.5, 0.08, (ctx, w, h) => torso(ctx, w, h, c, 'side'));
  // ---- Backpack ----
  add('pack_back', 52, 46, 0.5, 0.12, (ctx, w, h) => pack(ctx, w, h, c, 'back'));
  add('pack_front', 58, 26, 0.5, 0.2, (ctx, w, h) => pack(ctx, w, h, c, 'front'));
  add('pack_side', 26, 44, 0.5, 0.12, (ctx, w, h) => pack(ctx, w, h, c, 'side'));
  // ---- Limbs ----
  add('arm', 18, 34, 0.5, 0.12, (ctx, w, h) => arm(ctx, w, h, c, false));
  add('arm_dark', 18, 34, 0.5, 0.12, (ctx, w, h) => arm(ctx, w, h, c, true));
  add('leg', 20, 30, 0.5, 0.08, (ctx, w, h) => leg(ctx, w, h, c, false, 'front'));
  add('leg_dark', 20, 30, 0.5, 0.08, (ctx, w, h) => leg(ctx, w, h, c, true, 'front'));
  add('leg_side', 22, 30, 0.45, 0.08, (ctx, w, h) => leg(ctx, w, h, c, false, 'side'));
  add('leg_side_dark', 22, 30, 0.45, 0.08, (ctx, w, h) => leg(ctx, w, h, c, true, 'side'));
  add('shadow', 64, 22, 0.5, 0.5, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, 0, w / 2, [[0, [0, 0, 16], 0.55], [1, [0, 0, 16], 0]]);
    ellipse(ctx, w / 2, h / 2, w / 2, h / 2);
    ctx.fill();
  });
  return parts;
}

function helmet(ctx: C2D, w: number, h: number, c: CadetColors, f: Facing): void {
  const cx = w / 2;
  const cy = h * 0.52;
  const r = w * 0.4;
  // Antenna.
  const ax = f === 'side' ? cx - r * 0.35 : cx + r * 0.45;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax, cy - r * 0.7);
  ctx.lineTo(ax + 4, cy - r * 1.18);
  ctx.stroke();
  ctx.strokeStyle = rgba(shade(c.trim, -0.2));
  ctx.lineWidth = 2.5;
  ctx.stroke();
  glow(ctx, ax + 4, cy - r * 1.2, 10, c.light, 0.8);
  ctx.fillStyle = rgba(shade(c.light, 0.4));
  ctx.beginPath();
  ctx.arc(ax + 4, cy - r * 1.2, 4, 0, Math.PI * 2);
  fillLine(ctx, ctx.fillStyle, INK, 2);
  // Ear pods.
  if (f !== 'side') {
    for (const s of [-1, 1]) {
      rr(ctx, cx + s * r - 7, cy - 8, 14, 20, 5);
      fillLine(ctx, lgrad(ctx, 0, cy - 8, 0, cy + 12, [[0, shade(c.suit, 0.25)], [1, shade(c.suit, -0.3)]]), INK, LW);
    }
  } else {
    ctx.beginPath();
    ctx.arc(cx - r * 0.1, cy + 2, 10, 0, Math.PI * 2);
    fillLine(ctx, lgrad(ctx, 0, cy - 8, 0, cy + 12, [[0, shade(c.suit, 0.25)], [1, shade(c.suit, -0.3)]]), INK, LW);
  }
  // Shell.
  ellipse(ctx, cx, cy, r, r * 0.95);
  fillLine(ctx, radial(ctx, cx - r * 0.35, cy - r * 0.45, 2, r * 1.5, [[0, shade(c.trim, 0.3)], [0.55, c.trim], [1, shade(c.trim, -0.35)]]), INK, LW);
  // Suit-coloured crest stripe.
  ctx.save();
  ellipse(ctx, cx, cy, r, r * 0.95);
  ctx.clip();
  ctx.fillStyle = rgba(c.suit);
  if (f === 'side') ctx.fillRect(cx - r, cy - r * 1.05, r * 2, r * 0.32);
  else ctx.fillRect(cx - r * 0.16, cy - r, r * 0.32, f === 'back' ? r * 2 : r * 0.55);
  ctx.restore();
  if (f === 'back') {
    // Back of the helmet: vents.
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = rgba(shade(c.trim, -0.45));
      rr(ctx, cx - 14, cy + 2 + k * 7, 28, 3.5, 2);
      ctx.fill();
    }
    return;
  }
  // Visor.
  const vx = f === 'side' ? cx + r * 0.28 : cx;
  const vw = f === 'side' ? r * 0.72 : r * 0.78;
  const vh = r * 0.58;
  const vy = cy + r * 0.08;
  rr(ctx, vx - vw, vy - vh, vw * 2 - (f === 'side' ? vw * 0.5 : 0), vh * 2, vh * 0.95);
  fillLine(ctx, lgrad(ctx, vx - vw, vy - vh, vx + vw, vy + vh, [[0, shade(c.visor, 0.25)], [0.45, c.visor], [1, shade(c.visor, -0.3)]]), INK, LW);
  ctx.save();
  rr(ctx, vx - vw, vy - vh, vw * 2 - (f === 'side' ? vw * 0.5 : 0), vh * 2, vh * 0.95);
  ctx.clip();
  // Reflections: cyan band + magenta rim (vibrant sci-fi look).
  ctx.fillStyle = rgba(c.light, 0.55);
  ctx.beginPath();
  ctx.moveTo(vx - vw, vy - vh * 0.1);
  ctx.lineTo(vx + vw, vy - vh * 0.8);
  ctx.lineTo(vx + vw, vy - vh * 0.45);
  ctx.lineTo(vx - vw, vy + vh * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,90,200,0.35)';
  ellipse(ctx, vx + vw * 0.2, vy + vh * 0.95, vw * 1.2, vh * 0.35);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, vx - vw * 0.5, vy - vh * 0.45, vw * 0.22, vh * 0.16, -0.4);
  ctx.fill();
  // Eyes glinting behind the visor (friendly).
  if (f === 'front') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(160,240,255,0.85)';
      ellipse(ctx, vx + s * vw * 0.36, vy + vh * 0.05, 4, 6);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(160,240,255,0.85)';
    ellipse(ctx, vx + vw * 0.28, vy + vh * 0.05, 3.5, 6);
    ctx.fill();
  }
  ctx.restore();
}

function visorCrack(ctx: C2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h * 0.56;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 4);
  ctx.lineTo(cx - 16, cy - 12);
  ctx.moveTo(cx - 4, cy - 4);
  ctx.lineTo(cx + 10, cy - 14);
  ctx.lineTo(cx + 18, cy - 10);
  ctx.moveTo(cx - 4, cy - 4);
  ctx.lineTo(cx + 2, cy + 12);
  ctx.moveTo(cx - 4, cy - 4);
  ctx.lineTo(cx - 20, cy + 4);
  ctx.moveTo(cx + 10, cy - 14);
  ctx.lineTo(cx + 12, cy - 4);
  ctx.stroke();
}

function torso(ctx: C2D, w: number, h: number, c: CadetColors, f: Facing): void {
  const x = 3;
  const y = 2;
  const tw = w - 6;
  const th = h - 6;
  rr(ctx, x, y, tw, th, 12);
  fillLine(ctx, lgrad(ctx, 0, y, 0, y + th, [[0, shade(c.suit, 0.25)], [1, shade(c.suit, -0.3)]]), INK, LW);
  // Collar.
  ctx.fillStyle = rgba(c.trim);
  rr(ctx, w / 2 - tw * 0.3, y, tw * 0.6, 7, 3);
  fillLine(ctx, ctx.fillStyle, INK, 2);
  // Belt.
  ctx.fillStyle = rgba(shade(c.trim, -0.25));
  ctx.fillRect(x + 2, y + th - 10, tw - 4, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + th - 10, tw - 4, 6);
  if (f === 'front') {
    // Chest plate with a glowing core.
    rr(ctx, w / 2 - 11, y + 9, 22, 15, 4);
    fillLine(ctx, lgrad(ctx, 0, y + 9, 0, y + 24, [[0, c.trim], [1, shade(c.trim, -0.3)]]), INK, 2);
    glow(ctx, w / 2, y + 16, 10, c.light, 0.9);
    ctx.fillStyle = rgba(shade(c.light, 0.5));
    ctx.beginPath();
    ctx.arc(w / 2, y + 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f === 'side') {
    ctx.fillStyle = rgba(c.light, 0.9);
    rr(ctx, w * 0.55, y + 12, 6, 10, 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, x + 5, y + 4, tw * 0.3, th * 0.5, 6);
  ctx.fill();
}

function pack(ctx: C2D, w: number, h: number, c: CadetColors, f: Facing): void {
  if (f === 'front') {
    // Shoulder tank tops peeking over the shoulders.
    for (const s of [-1, 1]) {
      rr(ctx, w / 2 + s * 18 - 7, 2, 14, h - 4, 6);
      fillLine(ctx, lgrad(ctx, 0, 0, 0, h, [[0, shade(c.trim, 0.1)], [1, shade(c.trim, -0.4)]]), INK, 2.5);
    }
    return;
  }
  if (f === 'side') {
    rr(ctx, 3, 3, w - 6, h - 6, 7);
    fillLine(ctx, lgrad(ctx, 0, 0, w, 0, [[0, shade(c.trim, -0.4)], [1, shade(c.trim, 0.1)]]), INK, LW);
    ctx.fillStyle = rgba(c.light, 0.9);
    ctx.fillRect(w / 2 - 2, 12, 4, 10);
    return;
  }
  rr(ctx, 3, 3, w - 6, h - 6, 10);
  fillLine(ctx, lgrad(ctx, 0, 0, 0, h, [[0, shade(c.trim, 0.15)], [1, shade(c.trim, -0.35)]]), INK, LW);
  // Twin tanks.
  for (const s of [-1, 1]) {
    rr(ctx, w / 2 + s * 11 - 8, 7, 16, h - 16, 7);
    fillLine(ctx, lgrad(ctx, w / 2 + s * 11 - 8, 0, w / 2 + s * 11 + 8, 0, [[0, shade(c.suit, 0.2)], [1, shade(c.suit, -0.35)]]), INK, 2.5);
  }
  ctx.fillStyle = rgba(c.light);
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.arc(w / 2, 12 + k * 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, w / 2, 20, 12, c.light, 0.4);
}

function arm(ctx: C2D, w: number, h: number, c: CadetColors, dark: boolean): void {
  const k = dark ? -0.25 : 0;
  rr(ctx, 3, 2, w - 6, h - 12, 6);
  fillLine(ctx, lgrad(ctx, 0, 0, w, 0, [[0, shade(c.suit, 0.2 + k)], [1, shade(c.suit, -0.3 + k)]]), INK, LW);
  // Cuff stripe.
  ctx.fillStyle = rgba(shade(c.trim, k));
  ctx.fillRect(4, h - 17, w - 8, 4);
  // Glove.
  ctx.beginPath();
  ctx.arc(w / 2, h - 8, 7, 0, Math.PI * 2);
  fillLine(ctx, radial(ctx, w / 2 - 2, h - 10, 1, 8, [[0, shade(c.trim, 0.3 + k)], [1, shade(c.trim, -0.25 + k)]]), INK, LW);
}

function leg(ctx: C2D, w: number, h: number, c: CadetColors, dark: boolean, f: Facing): void {
  const k = dark ? -0.25 : 0;
  rr(ctx, 4, 1, w - 8, h - 10, 5);
  fillLine(ctx, lgrad(ctx, 0, 0, w, 0, [[0, shade(c.suit, 0.15 + k)], [1, shade(c.suit, -0.35 + k)]]), INK, LW);
  // Chunky boot.
  if (f === 'side') rr(ctx, 1, h - 13, w - 1, 12, 5);
  else rr(ctx, 1, h - 13, w - 2, 12, 5);
  fillLine(ctx, lgrad(ctx, 0, h - 13, 0, h, [[0, shade(c.trim, 0.2 + k)], [1, shade(c.trim, -0.35 + k)]]), INK, LW);
  ctx.fillStyle = rgba(c.light, dark ? 0.5 : 0.9);
  ctx.fillRect(w / 2 - 3, h - 9, 6, 2);
}
