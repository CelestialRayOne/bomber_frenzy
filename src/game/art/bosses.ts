// Boss bodies (one per boss) plus a few orbiting/rotating extra parts. Bosses hover; the view bobs them.
import type { BossKind } from '../../core/types';
import type { PartSpec } from './cadet';
import { type C2D, type RGB, chamfer, ellipse, fillLine, glow, hex, lgrad, radial, rgba, rr, shade, star } from './paint';

const INK = 'rgba(6,6,18,0.95)';
const LW = 4;
export const BOSS_W = 250;
export const BOSS_H = 250;

function eye(ctx: C2D, x: number, y: number, r: number, iris: RGB, lid = 0): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillLine(ctx, '#0a0d1e', INK, LW);
  glow(ctx, x, y, r * 2, iris, 0.5);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.65, 0, Math.PI * 2);
  ctx.fillStyle = radial(ctx, x - r * 0.2, y - r * 0.2, 0, r * 0.7, [[0, shade(iris, 0.75)], [1, iris]]);
  ctx.fill();
  ctx.fillStyle = '#080812';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
  if (lid > 0) {
    ctx.fillStyle = rgba([20, 20, 40]);
    ctx.fillRect(x - r, y - r, r * 2, r * lid);
  }
}

function metal(ctx: C2D, c: RGB, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  return lgrad(ctx, x0, y0, x1, y1, [[0, shade(c, 0.4)], [0.45, c], [1, shade(c, -0.45)]]);
}

function bolt(ctx: C2D, x: number, y: number, r = 4): void {
  ctx.fillStyle = 'rgba(10,10,20,0.8)';
  ctx.beginPath();
  ctx.arc(x, y + 1, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,236,250,0.95)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
}

type Painter = (ctx: C2D, w: number, h: number) => void;

const P: Record<BossKind, { body: Painter; extra?: { key: string; w: number; h: number; paint: Painter } }> = {
  gearhead: {
    body: (ctx, w, h) => {
      const c = hex('#ffcf2e');
      const cx = w / 2;
      const cy = h * 0.48;
      // Hammer arms.
      for (const s of [-1, 1]) {
        rr(ctx, cx + s * 92 - 14, cy - 10, 28, 70, 10);
        fillLine(ctx, metal(ctx, hex('#6b7590'), cx + s * 92 - 14, 0, cx + s * 92 + 14, 0), INK, LW);
        rr(ctx, cx + s * 92 - 26, cy + 52, 52, 40, 10);
        fillLine(ctx, metal(ctx, hex('#3d4560'), 0, cy + 52, 0, cy + 92), INK, LW);
        ctx.fillStyle = '#ffcf2e';
        ctx.fillRect(cx + s * 92 - 22, cy + 66, 44, 8);
      }
      // Gear body.
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const r = i % 2 ? 78 : 92;
        const a2 = a + Math.PI / (teeth * 2);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r);
      }
      ctx.closePath();
      fillLine(ctx, metal(ctx, c, cx - 90, cy - 90, cx + 90, cy + 90), INK, LW);
      ctx.beginPath();
      ctx.arc(cx, cy, 58, 0, Math.PI * 2);
      fillLine(ctx, radial(ctx, cx, cy, 10, 60, [[0, hex('#3a3f55')], [1, hex('#1a1d2c')]]), INK, LW);
      // Hazard ring.
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 8;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      eye(ctx, cx, cy, 34, hex('#ff3a3a'));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        bolt(ctx, cx + Math.cos(a) * 48, cy + Math.sin(a) * 48, 4);
      }
    },
  },
  hauler: {
    body: (ctx, w, h) => {
      const c = hex('#1fd1c1');
      const cx = w / 2;
      // Crate on the back.
      rr(ctx, cx - 70, 20, 140, 70, 8);
      fillLine(ctx, metal(ctx, hex('#ff8a2a'), 0, 20, 0, 90), INK, LW);
      ctx.strokeStyle = '#2a1b4d';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 60, 30);
      ctx.lineTo(cx + 60, 80);
      ctx.moveTo(cx + 60, 30);
      ctx.lineTo(cx - 60, 80);
      ctx.stroke();
      // Cab.
      chamfer(ctx, cx - 96, 80, 192, 120, 24);
      fillLine(ctx, metal(ctx, c, 0, 80, 0, 200), INK, LW);
      // Windshield eyes.
      chamfer(ctx, cx - 70, 98, 140, 46, 14);
      fillLine(ctx, lgrad(ctx, 0, 98, 0, 144, [[0, hex('#7ff6ff')], [1, hex('#1a4f7a')]]), INK, LW);
      eye(ctx, cx - 32, 121, 16, hex('#ffd23a'));
      eye(ctx, cx + 32, 121, 16, hex('#ffd23a'));
      // Forks.
      for (const s of [-1, 1]) {
        rr(ctx, cx + s * 52 - 9, 180, 18, 50, 4);
        fillLine(ctx, metal(ctx, hex('#c9d2e6'), 0, 180, 0, 230), INK, LW);
      }
      // Hazard bumper.
      rr(ctx, cx - 90, 172, 180, 18, 6);
      fillLine(ctx, '#ffd23a', INK, LW);
      ctx.fillStyle = '#111';
      for (let k = 0; k < 8; k++) ctx.fillRect(cx - 84 + k * 22, 174, 10, 14);
      glow(ctx, cx - 80, 160, 18, hex('#ff5a3c'), 0.7);
      glow(ctx, cx + 80, 160, 18, hex('#ff5a3c'), 0.7);
    },
  },
  weaver: {
    body: (ctx, w, h) => {
      const c = hex('#c74bff');
      const cx = w / 2;
      const cy = h * 0.48;
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? -1 : 1;
        const k = i % 4;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + s * 30, cy + k * 10 - 10);
        ctx.quadraticCurveTo(cx + s * (90 + k * 4), cy - 70 + k * 30, cx + s * (110 + k * 2), cy + 30 + k * 26);
        ctx.stroke();
        ctx.strokeStyle = rgba(shade(c, -0.2));
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ellipse(ctx, cx, cy, 70, 62);
      fillLine(ctx, radial(ctx, cx - 20, cy - 25, 5, 90, [[0, shade(c, 0.5)], [0.6, c], [1, shade(c, -0.5)]]), INK, LW);
      // Portal core.
      ellipse(ctx, cx, cy + 8, 38, 34);
      fillLine(ctx, radial(ctx, cx, cy + 8, 2, 38, [[0, hex('#ffffff')], [0.3, hex('#ff6bd8')], [0.7, hex('#3a0f6a')], [1, hex('#12052a')]]), INK, LW);
      for (const s of [-1, 0, 1]) eye(ctx, cx + s * 26, cy - 34 + Math.abs(s) * 6, 10, hex('#7ff6ff'));
    },
    extra: {
      key: 'ring', w: 230, h: 120,
      paint: (ctx, w, h) => {
        ctx.strokeStyle = 'rgba(255,107,216,0.85)';
        ctx.lineWidth = 6;
        ellipse(ctx, w / 2, h / 2, w / 2 - 8, h / 2 - 8);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          glow(ctx, w / 2 + Math.cos(a) * (w / 2 - 8), h / 2 + Math.sin(a) * (h / 2 - 8), 12, hex('#ff6bd8'), 0.9);
        }
      },
    },
  },
  flicker: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      const cy = h * 0.46;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 100);
      ctx.lineTo(cx + 72, cy);
      ctx.lineTo(cx, cy + 100);
      ctx.lineTo(cx - 72, cy);
      ctx.closePath();
      fillLine(ctx, lgrad(ctx, cx - 72, cy - 100, cx + 72, cy + 100, [[0, hex('#c9f7ff')], [0.4, hex('#3ee8ff')], [0.7, hex('#ff3fa4')], [1, hex('#5a0f4a')]]), INK, LW);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 100);
      ctx.lineTo(cx, cy + 100);
      ctx.moveTo(cx - 72, cy);
      ctx.lineTo(cx + 72, cy);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let y = cy - 90; y < cy + 90; y += 8) ctx.fillRect(cx - 70, y, 140, 3);
      eye(ctx, cx, cy, 26, hex('#ff3fa4'));
    },
    extra: {
      key: 'shard', w: 40, h: 60,
      paint: (ctx, w, h) => {
        ctx.beginPath();
        ctx.moveTo(w / 2, 2);
        ctx.lineTo(w - 4, h / 2);
        ctx.lineTo(w / 2, h - 2);
        ctx.lineTo(4, h / 2);
        ctx.closePath();
        fillLine(ctx, lgrad(ctx, 0, 0, w, h, [[0, hex('#c9f7ff')], [1, hex('#ff3fa4')]]), INK, 3);
      },
    },
  },
  prism: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      ctx.beginPath();
      ctx.moveTo(cx, 20);
      ctx.lineTo(cx + 105, 210);
      ctx.lineTo(cx - 105, 210);
      ctx.closePath();
      fillLine(ctx, lgrad(ctx, cx - 100, 20, cx + 100, 210, [[0, hex('#ffffff')], [0.25, hex('#7ff6ff')], [0.5, hex('#ff6bd8')], [0.75, hex('#ffd23a')], [1, hex('#3a2a6b')]]), INK, LW);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, 20);
      ctx.lineTo(cx - 20, 210);
      ctx.moveTo(cx, 20);
      ctx.lineTo(cx + 40, 210);
      ctx.stroke();
      rr(ctx, cx - 112, 200, 224, 26, 8);
      fillLine(ctx, metal(ctx, hex('#5c6382'), 0, 200, 0, 226), INK, LW);
      eye(ctx, cx, 140, 30, hex('#ff3a4a'));
      glow(ctx, cx, 140, 70, hex('#ff3a4a'), 0.25);
    },
  },
  leviathan: {
    body: (ctx, w, h) => {
      const c = hex('#1f7bd1');
      const cx = w / 2;
      const cy = h * 0.55;
      // Lure.
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 70);
      ctx.quadraticCurveTo(cx + 10, cy - 130, cx + 60, cy - 105);
      ctx.stroke();
      ctx.strokeStyle = '#8fb6d8';
      ctx.lineWidth = 3;
      ctx.stroke();
      glow(ctx, cx + 62, cy - 100, 26, hex('#7fffe0'), 0.9);
      ctx.beginPath();
      ctx.arc(cx + 62, cy - 100, 9, 0, Math.PI * 2);
      fillLine(ctx, '#e8fff8', INK, 3);
      // Fins.
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 70, cy - 20);
        ctx.lineTo(cx + s * 118, cy - 50);
        ctx.lineTo(cx + s * 100, cy + 30);
        ctx.closePath();
        fillLine(ctx, metal(ctx, hex('#16b8a8'), 0, cy - 50, 0, cy + 30), INK, LW);
      }
      ellipse(ctx, cx, cy, 92, 74);
      fillLine(ctx, radial(ctx, cx - 30, cy - 30, 5, 110, [[0, shade(c, 0.45)], [0.6, c], [1, shade(c, -0.55)]]), INK, LW);
      // Jaw with teeth.
      ctx.beginPath();
      ctx.moveTo(cx - 70, cy + 18);
      ctx.quadraticCurveTo(cx, cy + 80, cx + 70, cy + 18);
      ctx.quadraticCurveTo(cx, cy + 40, cx - 70, cy + 18);
      ctx.closePath();
      fillLine(ctx, '#150a1c', INK, LW);
      ctx.fillStyle = '#eef4ff';
      for (let k = 0; k < 9; k++) {
        const x = cx - 56 + k * 14;
        ctx.beginPath();
        ctx.moveTo(x - 5, cy + 26 + Math.abs(k - 4) * -1.5);
        ctx.lineTo(x + 5, cy + 26 + Math.abs(k - 4) * -1.5);
        ctx.lineTo(x, cy + 40);
        ctx.closePath();
        ctx.fill();
      }
      eye(ctx, cx - 36, cy - 24, 16, hex('#ffe27a'));
      eye(ctx, cx + 36, cy - 24, 16, hex('#ffe27a'));
      for (const k of [0, 1, 2]) {
        ctx.beginPath();
        ctx.arc(cx - 60 + k * 10, cy - 50 + k * 4, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(200,255,250,0.7)';
        ctx.fill();
      }
    },
  },
  meteor: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      const cy = h * 0.52;
      ctx.beginPath();
      const pts = 14;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const r = 84 + ((i * 37) % 17);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92);
      }
      ctx.closePath();
      fillLine(ctx, radial(ctx, cx - 30, cy - 30, 5, 110, [[0, hex('#9a86b8')], [0.6, hex('#5a4b78')], [1, hex('#2a2238')]]), INK, LW);
      // Molten cracks.
      ctx.strokeStyle = '#ff8a3a';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#ff8a3a';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(cx - 70, cy - 20);
      ctx.lineTo(cx - 30, cy);
      ctx.lineTo(cx - 40, cy + 40);
      ctx.moveTo(cx + 60, cy - 40);
      ctx.lineTo(cx + 30, cy - 10);
      ctx.lineTo(cx + 54, cy + 30);
      ctx.moveTo(cx - 10, cy + 60);
      ctx.lineTo(cx + 10, cy + 80);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Faceplate.
      chamfer(ctx, cx - 50, cy - 40, 100, 50, 12);
      fillLine(ctx, '#1b1426', INK, LW);
      eye(ctx, cx - 22, cy - 15, 14, hex('#ffb46b'));
      eye(ctx, cx + 22, cy - 15, 14, hex('#ffb46b'));
    },
    extra: {
      key: 'rock', w: 44, h: 40,
      paint: (ctx, w, h) => {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = (i % 2 ? 16 : 19);
          ctx.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.9);
        }
        ctx.closePath();
        fillLine(ctx, radial(ctx, w * 0.4, h * 0.4, 1, 20, [[0, hex('#ffb46b')], [0.4, hex('#7a5a8a')], [1, hex('#2a2238')]]), INK, 3);
      },
    },
  },
  locomotor: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      // Smokestack.
      rr(ctx, cx - 18, 10, 36, 50, 6);
      fillLine(ctx, metal(ctx, hex('#3d4560'), cx - 18, 0, cx + 18, 0), INK, LW);
      rr(ctx, cx - 26, 6, 52, 14, 5);
      fillLine(ctx, '#5c6382', INK, LW);
      // Boiler face.
      ellipse(ctx, cx, 120, 100, 80);
      fillLine(ctx, radial(ctx, cx - 30, 90, 5, 120, [[0, hex('#ff8a8a')], [0.5, hex('#e02a3a')], [1, hex('#6a0a18')]]), INK, LW);
      ellipse(ctx, cx, 120, 70, 54);
      fillLine(ctx, radial(ctx, cx, 120, 4, 70, [[0, hex('#4a5068')], [1, hex('#1a1d2c')]]), INK, LW);
      // Headlight eyes.
      for (const s of [-1, 1]) {
        glow(ctx, cx + s * 32, 110, 30, hex('#fff2a0'), 0.7);
        eye(ctx, cx + s * 32, 110, 16, hex('#fff2a0'));
      }
      // Grill mouth.
      rr(ctx, cx - 36, 140, 72, 22, 6);
      fillLine(ctx, '#0d0f18', INK, 3);
      ctx.fillStyle = '#c9d2e6';
      for (let k = 0; k < 6; k++) ctx.fillRect(cx - 32 + k * 12, 143, 5, 16);
      // Cow catcher.
      ctx.beginPath();
      ctx.moveTo(cx - 90, 190);
      ctx.lineTo(cx + 90, 190);
      ctx.lineTo(cx + 60, 236);
      ctx.lineTo(cx - 60, 236);
      ctx.closePath();
      fillLine(ctx, metal(ctx, hex('#c9d2e6'), 0, 190, 0, 236), INK, LW);
      ctx.strokeStyle = '#3d4560';
      ctx.lineWidth = 4;
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        ctx.moveTo(cx - 80 + k * 26.6, 192);
        ctx.lineTo(cx - 54 + k * 18, 234);
        ctx.stroke();
      }
    },
  },
  sludge: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      // Barrel tank.
      rr(ctx, cx - 92, 70, 184, 150, 30);
      fillLine(ctx, metal(ctx, hex('#3b4a32'), cx - 92, 0, cx + 92, 0), INK, LW);
      ctx.fillStyle = '#ffd23a';
      ctx.fillRect(cx - 90, 160, 180, 18);
      ctx.fillStyle = '#111';
      for (let k = 0; k < 9; k++) ctx.fillRect(cx - 86 + k * 20, 160, 9, 18);
      // Glass dome with goo.
      ellipse(ctx, cx, 80, 80, 66);
      fillLine(ctx, radial(ctx, cx - 20, 60, 5, 90, [[0, hex('#e8ffb0')], [0.5, hex('#9bff4a')], [1, hex('#2f7a10')]]), INK, LW);
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.arc(cx - 40 + k * 16, 70 + (k % 3) * 14, 5 + (k % 2) * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(240,255,200,0.75)';
        ctx.fill();
      }
      eye(ctx, cx - 26, 90, 14, hex('#ff3fa4'));
      eye(ctx, cx + 26, 90, 14, hex('#ff3fa4'));
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ellipse(ctx, cx - 36, 44, 22, 10, -0.5);
      ctx.fill();
      // Drips.
      ctx.fillStyle = '#9bff4a';
      for (const x of [cx - 70, cx - 10, cx + 54]) {
        ctx.beginPath();
        ctx.moveTo(x - 6, 140);
        ctx.quadraticCurveTo(x, 170, x, 176);
        ctx.quadraticCurveTo(x, 170, x + 6, 140);
        ctx.fill();
      }
    },
  },
  inferno: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      const cy = h * 0.5;
      glow(ctx, cx, cy, 120, hex('#ff5a1a'), 0.45);
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0, Math.PI * 2);
      fillLine(ctx, radial(ctx, cx - 30, cy - 30, 5, 110, [[0, hex('#5a5f78')], [0.7, hex('#2a2d3e')], [1, hex('#101220')]]), INK, LW);
      // Furnace window.
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 56, 0, Math.PI * 2);
      fillLine(ctx, radial(ctx, cx, cy + 10, 4, 56, [[0, hex('#fff6c0')], [0.4, hex('#ffb02e')], [0.8, hex('#ff3a1a')], [1, hex('#6a1005')]]), INK, LW);
      ctx.fillStyle = '#1a1d2c';
      for (let k = 0; k < 5; k++) ctx.fillRect(cx - 50 + k * 22, cy - 40, 10, 100);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      for (let k = 0; k < 5; k++) ctx.strokeRect(cx - 50 + k * 22, cy - 40, 10, 100);
      eye(ctx, cx - 30, cy - 52, 13, hex('#ffd23a'), 0.3);
      eye(ctx, cx + 30, cy - 52, 13, hex('#ffd23a'), 0.3);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bolt(ctx, cx + Math.cos(a) * 76, cy + Math.sin(a) * 76, 4);
      }
    },
    extra: {
      key: 'halo', w: 250, h: 250,
      paint: (ctx, w, h) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const x = w / 2 + Math.cos(a) * 104;
          const y = h / 2 + Math.sin(a) * 104;
          glow(ctx, x, y, 22, hex('#ff7a1a'), 0.8);
          glow(ctx, x, y, 10, hex('#fff2a0'), 0.9);
        }
      },
    },
  },
  hydra: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      // Base.
      chamfer(ctx, cx - 100, 150, 200, 80, 20);
      fillLine(ctx, metal(ctx, hex('#5c6382'), 0, 150, 0, 230), INK, LW);
      ctx.fillStyle = '#ff3a4a';
      ctx.fillRect(cx - 80, 196, 160, 8);
      // Three necks with turret heads.
      const heads: [number, number][] = [[cx - 70, 70], [cx, 34], [cx + 70, 70]];
      for (const [x, y] of heads) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(cx + (x - cx) * 0.4, 160);
        ctx.quadraticCurveTo(x, 130, x, y + 20);
        ctx.stroke();
        ctx.strokeStyle = '#8f98b5';
        ctx.lineWidth = 11;
        ctx.stroke();
      }
      for (const [x, y] of heads) {
        chamfer(ctx, x - 32, y - 18, 64, 46, 12);
        fillLine(ctx, metal(ctx, hex('#c23040'), 0, y - 18, 0, y + 28), INK, LW);
        eye(ctx, x, y + 5, 13, hex('#ffd23a'));
      }
    },
  },
  hive: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      const cy = h * 0.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        ctx.lineTo(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104);
      }
      ctx.closePath();
      fillLine(ctx, metal(ctx, hex('#ffb02e'), cx - 100, cy - 100, cx + 100, cy + 100), INK, LW);
      const cell = 20;
      for (let r = -3; r <= 3; r++) {
        for (let q = -3; q <= 3; q++) {
          const x = cx + q * cell * 1.73 + (r % 2 ? cell * 0.86 : 0);
          const y = cy + r * cell * 1.5;
          if (Math.hypot(x - cx, y - cy) > 80) continue;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
            ctx.lineTo(x + Math.cos(a) * cell * 0.88, y + Math.sin(a) * cell * 0.88);
          }
          ctx.closePath();
          const lit = ((q * 7 + r * 3) & 3) === 0;
          fillLine(ctx, lit ? radial(ctx, x, y, 1, cell, [[0, hex('#ffd6f0')], [1, hex('#ff5fc0')]]) : '#3a2410', INK, 2.5);
        }
      }
      eye(ctx, cx, cy, 24, hex('#ff5fc0'));
    },
  },
  solar: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      const cy = h * 0.5;
      glow(ctx, cx, cy, 124, hex('#ffd23a'), 0.5);
      star(ctx, cx, cy, 70, 118, 12, 0);
      fillLine(ctx, radial(ctx, cx, cy, 10, 118, [[0, hex('#fff6c0')], [0.6, hex('#ffc93c')], [1, hex('#c46a10')]]), INK, LW);
      ctx.beginPath();
      ctx.arc(cx, cy, 66, 0, Math.PI * 2);
      fillLine(ctx, radial(ctx, cx - 20, cy - 20, 5, 70, [[0, hex('#fffbe0')], [1, hex('#ffb02e')]]), INK, LW);
      // Mask.
      chamfer(ctx, cx - 48, cy - 30, 96, 52, 16);
      fillLine(ctx, '#2a1a08', INK, LW);
      eye(ctx, cx - 22, cy - 5, 14, hex('#ffffff'));
      eye(ctx, cx + 22, cy - 5, 14, hex('#ffffff'));
      ctx.fillStyle = '#2a1a08';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + 34);
      ctx.lineTo(cx + 20, cy + 34);
      ctx.lineTo(cx, cy + 48);
      ctx.closePath();
      ctx.fill();
    },
  },
  reaper: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      // Scythe.
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(cx + 70, 240);
      ctx.lineTo(cx + 96, 20);
      ctx.stroke();
      ctx.strokeStyle = '#8f98b5';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 96, 20);
      ctx.quadraticCurveTo(cx - 20, -4, cx - 60, 60);
      ctx.quadraticCurveTo(cx + 10, 30, cx + 92, 46);
      ctx.closePath();
      fillLine(ctx, lgrad(ctx, cx - 60, 0, cx + 96, 60, [[0, hex('#ffffff')], [1, hex('#b06bff')]]), INK, LW);
      // Hood and cloak.
      ctx.beginPath();
      ctx.moveTo(cx, 40);
      ctx.quadraticCurveTo(cx + 80, 50, cx + 80, 140);
      ctx.lineTo(cx + 95, 236);
      ctx.lineTo(cx + 40, 214);
      ctx.lineTo(cx, 240);
      ctx.lineTo(cx - 40, 214);
      ctx.lineTo(cx - 95, 236);
      ctx.lineTo(cx - 80, 140);
      ctx.quadraticCurveTo(cx - 80, 50, cx, 40);
      ctx.closePath();
      fillLine(ctx, lgrad(ctx, 0, 40, 0, 240, [[0, hex('#3a2a5c')], [1, hex('#0c0618')]]), INK, LW);
      ellipse(ctx, cx, 110, 50, 46);
      fillLine(ctx, '#05030c', INK, LW);
      glow(ctx, cx - 18, 108, 20, hex('#b06bff'), 0.9);
      glow(ctx, cx + 18, 108, 20, hex('#b06bff'), 0.9);
      ctx.fillStyle = '#efe0ff';
      ellipse(ctx, cx - 18, 108, 8, 5);
      ctx.fill();
      ellipse(ctx, cx + 18, 108, 8, 5);
      ctx.fill();
    },
  },
  omega: {
    body: (ctx, w, h) => {
      const cx = w / 2;
      // Shoulder cannons.
      for (const s of [-1, 1]) {
        rr(ctx, cx + s * 86 - 26, 60, 52, 96, 14);
        fillLine(ctx, metal(ctx, hex('#d9e2f5'), 0, 60, 0, 156), INK, LW);
        ctx.beginPath();
        ctx.arc(cx + s * 86, 80, 14, 0, Math.PI * 2);
        fillLine(ctx, '#12162a', INK, 3);
        glow(ctx, cx + s * 86, 80, 16, hex(s < 0 ? '#3ee8ff' : '#ff3fa4'), 0.9);
      }
      // Torso.
      chamfer(ctx, cx - 72, 90, 144, 130, 30);
      fillLine(ctx, metal(ctx, hex('#eef4ff'), 0, 90, 0, 220), INK, LW);
      ctx.beginPath();
      ctx.moveTo(cx, 120);
      ctx.lineTo(cx + 30, 160);
      ctx.lineTo(cx, 200);
      ctx.lineTo(cx - 30, 160);
      ctx.closePath();
      fillLine(ctx, radial(ctx, cx, 160, 2, 40, [[0, hex('#ffffff')], [0.5, hex('#3ee8ff')], [1, hex('#1a3a8a')]]), INK, 3);
      // Head with halo.
      ctx.strokeStyle = 'rgba(255,201,60,0.95)';
      ctx.lineWidth = 6;
      ellipse(ctx, cx, 30, 54, 14);
      ctx.stroke();
      chamfer(ctx, cx - 40, 30, 80, 70, 16);
      fillLine(ctx, metal(ctx, hex('#c9d2e6'), 0, 30, 0, 100), INK, LW);
      rr(ctx, cx - 32, 52, 64, 20, 8);
      fillLine(ctx, lgrad(ctx, cx - 32, 0, cx + 32, 0, [[0, hex('#3ee8ff')], [1, hex('#ff3fa4')]]), INK, 3);
      glow(ctx, cx, 62, 40, hex('#ff3fa4'), 0.35);
    },
  },
};

export function bossParts(kind: BossKind): PartSpec[] {
  const p = P[kind];
  const out: PartSpec[] = [{ key: `b_${kind}`, w: BOSS_W, h: BOSS_H, ox: 0.5, oy: 0.95, paint: p.body }];
  if (p.extra) out.push({ key: `b_${kind}_${p.extra.key}`, w: p.extra.w, h: p.extra.h, ox: 0.5, oy: 0.5, paint: p.extra.paint });
  return out;
}

export function bossExtraKey(kind: BossKind): string | null {
  const e = P[kind].extra;
  return e ? `b_${kind}_${e.key}` : null;
}
