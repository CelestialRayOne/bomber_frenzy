// Robot rig parts. One silhouette and colour per kind (owner: unique distinct colours).
import type { RobotKind } from '../../core/types';
import type { PartSpec } from './cadet';
import { type C2D, type RGB, chamfer, ellipse, fillLine, glow, hex, lgrad, radial, rgba, rr, shade } from './paint';

const INK = 'rgba(8,8,20,0.95)';
const LW = 3;

export const ROBOT_COLORS: Readonly<Record<RobotKind, RGB>> = {
  walker: hex('#ffd23a'),
  laser: hex('#ff3d4f'),
  hunter: hex('#3dff7a'),
  charger: hex('#ff8a1f'),
  phantom: hex('#b46bff'),
  // Owner: the splitter is silver now (a chrome bomb-kicker); its minis a lighter chrome.
  splitter: hex('#c3cddf'),
  mini: hex('#dfe7f5'),
  // Easter-egg void bots: near-black with burning red details (owner: very menacing).
  void: hex('#1b1622'),
};

const DARK: RGB = hex('#2a2f45');
const STEEL: RGB = hex('#b9c3d8');

function plate(ctx: C2D, x: number, y: number, w: number, h: number, c: RGB, r = 8): void {
  rr(ctx, x, y, w, h, r);
  fillLine(ctx, lgrad(ctx, 0, y, 0, y + h, [[0, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.35)]]), INK, LW);
}

function eye(ctx: C2D, x: number, y: number, r: number, iris: RGB): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillLine(ctx, '#0b0f22', INK, LW);
  glow(ctx, x, y, r * 1.8, iris, 0.55);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = radial(ctx, x - r * 0.2, y - r * 0.2, 0, r * 0.7, [[0, shade(iris, 0.7)], [1, iris]]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

const CYAN: RGB = hex('#7ff6ff');
const REDEYE: RGB = hex('#ff3040');

export function robotParts(kind: RobotKind): PartSpec[] {
  const c = ROBOT_COLORS[kind];
  const out: PartSpec[] = [];
  const add = (key: string, w: number, h: number, ox: number, oy: number, paint: PartSpec['paint']) =>
    out.push({ key: `r_${kind}_${key}`, w, h, ox, oy, paint });
  const leg = (dark: boolean) => (ctx: C2D, w: number, h: number) => {
    const k = dark ? -0.3 : 0;
    rr(ctx, w / 2 - 5, 0, 10, h - 8, 4);
    fillLine(ctx, rgba(shade(DARK, 0.3 + k)), INK, LW);
    rr(ctx, 1, h - 11, w - 2, 10, 4);
    fillLine(ctx, lgrad(ctx, 0, h - 11, 0, h, [[0, shade(c, 0.2 + k)], [1, shade(c, -0.4 + k)]]), INK, LW);
  };

  switch (kind) {
    case 'void': {
      // Owner: humanoid, wielding claws. A tall, gaunt figure: horned skull-like head, broad shoulders, narrow
      // waist, long digitigrade legs and long arms ending in three-talon claws. Near-black with burning red seams.
      const RED: RGB = hex('#ff2a3a');
      const metal = (ctx: C2D, x0: number, x1: number, h: number) =>
        lgrad(ctx, x0, 0, x1, h, [[0, hex('#4a4058')], [0.45, c], [1, hex('#050308')]]);
      const seam = (ctx: C2D, pts: [number, number][]) => {
        ctx.strokeStyle = rgba(RED, 0.95);
        ctx.lineWidth = 1.8;
        ctx.shadowColor = rgba(RED);
        ctx.shadowBlur = 6;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.shadowBlur = 0;
      };
      const body = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        const cx = f === 'side' ? w / 2 + 3 : w / 2;
        const sh = f === 'side' ? 13 : 25; // half shoulder width
        const wa = f === 'side' ? 9 : 11; // half waist width
        // Torso: broad shoulders tapering to a narrow waist, then the pelvis.
        ctx.beginPath();
        ctx.moveTo(cx - 5, 30);
        ctx.lineTo(cx - sh, 36);
        ctx.lineTo(cx - sh + 3, 46);
        ctx.lineTo(cx - wa, 62);
        ctx.lineTo(cx - wa - 3, h - 4);
        ctx.lineTo(cx + wa + 3, h - 4);
        ctx.lineTo(cx + wa, 62);
        ctx.lineTo(cx + sh - 3, 46);
        ctx.lineTo(cx + sh, 36);
        ctx.lineTo(cx + 5, 30);
        ctx.closePath();
        fillLine(ctx, metal(ctx, cx - sh, cx + sh, h), INK, LW);
        // Ribs / spine.
        if (f === 'back') {
          seam(ctx, [[cx, 34], [cx, h - 8]]);
          for (let k = 0; k < 3; k++) seam(ctx, [[cx - 9 + k, 42 + k * 7], [cx + 9 - k, 42 + k * 7]]);
        } else {
          for (let k = 0; k < 3; k++) {
            const y = 42 + k * 6;
            const hw = (f === 'side' ? 7 : 13) - k * 2;
            seam(ctx, [[cx - hw, y], [cx, y + 3], [cx + hw, y]]);
          }
          // Core: a burning slit in the chest.
          glow(ctx, cx, 39, 7, [255, 40, 60], 0.8);
        }
        // Neck.
        rr(ctx, cx - 3.5, 22, 7, 10, 2);
        fillLine(ctx, '#120c16', INK, 2);
        // Head: an angular skull-helm.
        const hx = f === 'side' ? cx + 4 : cx;
        ctx.beginPath();
        ctx.moveTo(hx - 11, 6);
        ctx.lineTo(hx + 11, 6);
        ctx.lineTo(hx + 13, 15);
        ctx.lineTo(hx + 7, 26);
        ctx.lineTo(hx - 7, 26);
        ctx.lineTo(hx - 13, 15);
        ctx.closePath();
        fillLine(ctx, metal(ctx, hx - 13, hx + 13, 30), INK, LW);
        if (f !== 'back') {
          // Eye socket (the glowing eye is its own part) and a jagged jaw.
          ctx.beginPath();
          ctx.ellipse(f === 'side' ? hx + 6 : hx, 14, f === 'side' ? 4 : 8, 4.5, 0, 0, Math.PI * 2);
          fillLine(ctx, '#050208', INK, 1.5);
          ctx.fillStyle = rgba(RED, 0.9);
          for (let k = 0; k < 3; k++) {
            const mx = (f === 'side' ? hx + 1 : hx - 6) + k * 4;
            ctx.beginPath();
            ctx.moveTo(mx, 21);
            ctx.lineTo(mx + 2, 25);
            ctx.lineTo(mx + 4, 21);
            ctx.closePath();
            ctx.fill();
          }
        }
      };
      add('body_front', 60, 78, 0.5, 1, body('front'));
      add('body_back', 60, 78, 0.5, 1, body('back'));
      add('body_side', 60, 78, 0.5, 1, body('side'));
      // Long digitigrade legs: thigh, a backward knee, a clawed foot.
      const vleg = (dark: boolean) => (ctx: C2D, w: number, h: number) => {
        const k = dark ? -0.3 : 0;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4, 0);
        ctx.lineTo(w / 2 + 4, 0);
        ctx.lineTo(w / 2 + 5, h * 0.45);
        ctx.lineTo(w / 2 + 1, h - 8);
        ctx.lineTo(w / 2 - 3, h - 8);
        ctx.lineTo(w / 2 - 1, h * 0.45);
        ctx.closePath();
        fillLine(ctx, rgba(shade(c, 0.45 + k)), INK, 2.5);
        ctx.fillStyle = rgba(RED, dark ? 0.45 : 0.85);
        ctx.beginPath();
        ctx.arc(w / 2 + 2, h * 0.45, 2, 0, Math.PI * 2);
        ctx.fill();
        // Three-toed claw foot.
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(w / 2 - 1, h - 9);
          ctx.lineTo(w / 2 + dx - 2, h - 1);
          ctx.lineTo(w / 2 + dx + 2, h - 1);
          ctx.closePath();
          fillLine(ctx, rgba(shade(c, 0.3 + k)), INK, 1.8);
        }
      };
      add('leg', 20, 36, 0.5, 0.03, vleg(false));
      add('leg_dark', 20, 36, 0.5, 0.03, vleg(true));
      // Long, thin arm (shoulder to wrist).
      add('arm', 12, 30, 0.5, 0.08, (ctx, w, h) => {
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4.5, 1);
        ctx.lineTo(w / 2 + 4.5, 1);
        ctx.lineTo(w / 2 + 3, h - 2);
        ctx.lineTo(w / 2 - 3, h - 2);
        ctx.closePath();
        fillLine(ctx, rgba(shade(c, 0.45)), INK, 2.5);
        ctx.fillStyle = rgba(RED, 0.85);
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      // The claw: a small hand with three long, curved talons, edges glowing red.
      add('jaw', 26, 30, 0.5, 0.06, (ctx, w, h) => {
        rr(ctx, w / 2 - 5, 0, 10, 8, 3);
        fillLine(ctx, '#2a2330', INK, 2);
        for (const [dx, bend, len] of [[-6, -5, 0.85], [0, 1, 1], [6, 6, 0.85]] as const) {
          const bx = w / 2 + dx * 0.7;
          const tx = w / 2 + dx + bend;
          const ty = 6 + (h - 7) * len;
          ctx.beginPath();
          ctx.moveTo(bx - 2.4, 6);
          ctx.quadraticCurveTo(bx + dx * 0.4 - 2, ty * 0.6, tx, ty);
          ctx.quadraticCurveTo(bx + dx * 0.4 + 3, ty * 0.6, bx + 2.4, 6);
          ctx.closePath();
          fillLine(ctx, lgrad(ctx, 0, 6, 0, ty, [[0, hex('#3a3040')], [1, hex('#d8d0e0')]]), INK, 1.8);
          ctx.strokeStyle = rgba(RED, 0.75);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
      // Horns instead of an antenna.
      add('antenna', 40, 22, 0.5, 0.96, (ctx, w, h) => {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + s * 8, h);
          ctx.quadraticCurveTo(w / 2 + s * 18, h * 0.55, w / 2 + s * 17, 1);
          ctx.quadraticCurveTo(w / 2 + s * 12, h * 0.6, w / 2 + s * 2, h);
          ctx.closePath();
          fillLine(ctx, lgrad(ctx, 0, 0, 0, h, [[0, hex('#ff5060')], [0.4, hex('#3a3040')], [1, hex('#120c16')]]), INK, 2.2);
        }
      });
      add('eye', 26, 26, 0.5, 0.5, (ctx, w, h) => {
        glow(ctx, w / 2, h / 2, w / 2, [255, 40, 60], 0.95);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd0d4';
        ctx.fill();
        ctx.fillStyle = '#ff1030';
        ctx.fillRect(w / 2 - 1.5, h / 2 - 6, 3, 12);
      });
      add('aura', 90, 90, 0.5, 0.5, (ctx, w, h) => {
        glow(ctx, w / 2, h / 2, w / 2, [255, 20, 40], 0.45);
      });
      break;
    }
    case 'walker': {
      // Boxy one-eyed bot with antenna and pincer arms.
      const body = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        const bw = f === 'side' ? w - 22 : w - 8;
        plate(ctx, (w - bw) / 2, 12, bw, h - 16, c, 12);
        // Face screen.
        if (f !== 'back') {
          const fx = f === 'side' ? w * 0.6 : w / 2;
          rr(ctx, fx - (f === 'side' ? 12 : 20), 22, f === 'side' ? 20 : 40, 28, 8);
          fillLine(ctx, '#1a1f38', INK, 2.5);
          // The eye itself is a separate part (it looks around and blinks).
          // Vents.
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = rgba(shade(c, -0.45));
            rr(ctx, w / 2 - 16 + (f === 'side' ? 6 : 0), 56 + k * 5, f === 'side' ? 20 : 32, 2.5, 1);
            ctx.fill();
          }
        } else {
          rr(ctx, w / 2 - 14, 26, 28, 22, 5);
          fillLine(ctx, rgba(shade(c, -0.2)), INK, 2);
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = rgba(shade(c, -0.5));
            ctx.fillRect(w / 2 - 10, 30 + k * 6, 20, 2.5);
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        rr(ctx, (w - bw) / 2 + 5, 16, bw * 0.35, 6, 3);
        ctx.fill();
      };
      add('body_front', 62, 76, 0.5, 1, body('front'));
      add('body_back', 62, 76, 0.5, 1, body('back'));
      add('body_side', 62, 76, 0.5, 1, body('side'));
      add('leg', 18, 24, 0.5, 0.05, leg(false));
      add('leg_dark', 18, 24, 0.5, 0.05, leg(true));
      add('arm', 12, 22, 0.5, 0.1, (ctx, w, h) => {
        rr(ctx, w / 2 - 4, 0, 8, h - 2, 3);
        fillLine(ctx, rgba(STEEL), INK, 2.5);
        ctx.fillStyle = rgba(shade(STEEL, -0.35));
        ctx.fillRect(w / 2 - 3, h * 0.45, 6, 2.5);
      });
      // One pincer jaw (two per arm, mirrored, so the claw opens and snaps).
      add('jaw', 12, 16, 0.2, 0.1, (ctx, w, h) => {
        ctx.beginPath();
        ctx.moveTo(2, 1);
        ctx.quadraticCurveTo(w + 1, h * 0.35, w * 0.55, h - 1);
        ctx.lineTo(w * 0.3, h - 3);
        ctx.quadraticCurveTo(w * 0.55, h * 0.4, 1, 6);
        ctx.closePath();
        fillLine(ctx, rgba(shade(c, -0.1)), INK, 2.2);
      });
      add('antenna', 16, 24, 0.5, 0.96, (ctx, w, h) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w / 2, h);
        ctx.quadraticCurveTo(w / 2 + 2, h * 0.5, w / 2, 9);
        ctx.stroke();
        ctx.strokeStyle = rgba(STEEL);
        ctx.lineWidth = 2;
        ctx.stroke();
        glow(ctx, w / 2, 7, 8, [255, 80, 60], 0.8);
        ctx.beginPath();
        ctx.arc(w / 2, 7, 4.5, 0, Math.PI * 2);
        fillLine(ctx, '#ff5a3c', INK, 2);
      });
      add('eye', 24, 24, 0.5, 0.5, (ctx, w, h) => eye(ctx, w / 2, h / 2, 9, CYAN));
      break;
    }
    case 'laser': {
      // Tracked base with a lens turret.
      const base = (f: 'front' | 'side') => (ctx: C2D, w: number, h: number) => {
        if (f === 'side') {
          rr(ctx, 2, 6, w - 4, h - 8, 12);
          fillLine(ctx, rgba(DARK), INK, LW);
          // Tread teeth along the top and bottom (the wheels are separate, spinning parts).
          ctx.fillStyle = rgba(shade(DARK, 0.35));
          for (let k = 0; k < 9; k++) {
            ctx.fillRect(6 + k * ((w - 16) / 8), 7, 3, 3);
            ctx.fillRect(6 + k * ((w - 16) / 8), h - 6, 3, 3);
          }
        } else {
          for (const s of [0, w - 16]) {
            rr(ctx, s, 4, 16, h - 6, 6);
            fillLine(ctx, rgba(DARK), INK, LW);
            for (let k = 0; k < 3; k++) ctx.fillRect(s + 3, 9 + k * 7, 10, 2.5);
          }
          plate(ctx, 12, 0, w - 24, h - 8, shade(c, -0.25), 6);
        }
      };
      add('base_front', 66, 26, 0.5, 1, base('front'));
      add('base_side', 66, 26, 0.5, 1, base('side'));
      const turret = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        ctx.beginPath();
        ellipse(ctx, w / 2, h * 0.58, w * 0.42, h * 0.36);
        fillLine(ctx, radial(ctx, w * 0.38, h * 0.4, 2, w * 0.6, [[0, shade(c, 0.45)], [0.6, c], [1, shade(c, -0.4)]]), INK, LW);
        // Fins.
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + s * w * 0.34, h * 0.36);
          ctx.lineTo(w / 2 + s * w * 0.48, h * 0.12);
          ctx.lineTo(w / 2 + s * w * 0.42, h * 0.48);
          ctx.closePath();
          fillLine(ctx, rgba(shade(c, -0.2)), INK, 2.5);
        }
        if (f === 'back') {
          ctx.fillStyle = rgba(shade(c, -0.5));
          for (let k = 0; k < 3; k++) ctx.fillRect(w / 2 - 12, h * 0.5 + k * 6, 24, 3);
          return;
        }
        const lx = f === 'side' ? w * 0.72 : w / 2;
        // Barrel + lens.
        if (f === 'side') {
          rr(ctx, lx - 6, h * 0.5, 24, 12, 4);
          fillLine(ctx, rgba(STEEL), INK, 2.5);
        }
        ctx.beginPath();
        ctx.arc(lx, h * 0.6, 13, 0, Math.PI * 2);
        fillLine(ctx, rgba(STEEL), INK, LW);
        eye(ctx, lx, h * 0.6, 9, [255, 70, 90]);
      };
      add('turret_front', 70, 56, 0.5, 0.95, turret('front'));
      add('turret_back', 70, 56, 0.5, 0.95, turret('back'));
      add('turret_side', 70, 56, 0.5, 0.95, turret('side'));
      add('dish', 26, 18, 0.5, 0.95, (ctx, w, h) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w / 2, h);
        ctx.lineTo(w / 2, h * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.38, w * 0.44, h * 0.3, 0, Math.PI, 0);
        ctx.closePath();
        fillLine(ctx, lgrad(ctx, 0, 0, 0, h, [[0, shade(STEEL, 0.3)], [1, shade(STEEL, -0.3)]]), INK, 2.2);
        glow(ctx, w / 2, h * 0.3, 5, [255, 70, 90], 0.9);
      });
      add('charge', 48, 48, 0.5, 0.5, (ctx, w, h) => {
        glow(ctx, w / 2, h / 2, w / 2, [255, 60, 80], 0.9);
        glow(ctx, w / 2, h / 2, w / 4, [255, 230, 230], 0.9);
      });
      break;
    }
    case 'hunter': {
      // Low insectoid with four legs and twin eyes.
      const body = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        const bw = f === 'side' ? w - 6 : w - 10;
        ellipse(ctx, w / 2, h * 0.55, bw / 2, h * 0.38);
        fillLine(ctx, radial(ctx, w * 0.4, h * 0.35, 2, w * 0.6, [[0, shade(c, 0.45)], [0.6, c], [1, shade(c, -0.45)]]), INK, LW);
        // Carapace split.
        ctx.strokeStyle = rgba(shade(c, -0.5));
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (f === 'side') {
          ctx.moveTo(10, h * 0.45);
          ctx.quadraticCurveTo(w / 2, h * 0.2, w - 10, h * 0.45);
        } else {
          ctx.moveTo(w / 2, h * 0.2);
          ctx.lineTo(w / 2, h * 0.88);
        }
        ctx.stroke();
        if (f === 'back') return;
        const ex = f === 'side' ? w * 0.76 : w / 2;
        rr(ctx, ex - (f === 'side' ? 12 : 22), h * 0.5, f === 'side' ? 20 : 44, 18, 8);
        fillLine(ctx, '#10182a', INK, 2.5);
        if (f === 'side') eye(ctx, ex, h * 0.5 + 9, 6, CYAN);
        else for (const s of [-1, 1]) eye(ctx, ex + s * 11, h * 0.5 + 9, 6, CYAN);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ellipse(ctx, w * 0.35, h * 0.32, 10, 5, -0.4);
        ctx.fill();
      };
      add('body_front', 72, 54, 0.5, 0.85, body('front'));
      add('body_back', 72, 54, 0.5, 0.85, body('back'));
      add('body_side', 72, 54, 0.5, 0.85, body('side'));
      add('eyes_red', 72, 54, 0.5, 0.85, (ctx, w, h) => {
        for (const s of [-1, 1]) eye(ctx, w / 2 + s * 11, h * 0.5 + 9, 6, REDEYE);
      });
      add('leg', 14, 18, 0.5, 0.12, (ctx, w, h) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w / 2, 3);
        ctx.lineTo(w / 2, h - 3);
        ctx.stroke();
        ctx.strokeStyle = rgba(shade(c, -0.2));
        ctx.lineWidth = 5.5;
        ctx.stroke();
      });
      add('shin', 12, 20, 0.5, 0.1, (ctx, w, h) => {
        ctx.beginPath();
        ctx.moveTo(w / 2 - 4, 2);
        ctx.lineTo(w / 2 + 4, 2);
        ctx.lineTo(w / 2 + 1, h - 1);
        ctx.lineTo(w / 2 - 1, h - 1);
        ctx.closePath();
        fillLine(ctx, rgba(shade(DARK, 0.35)), INK, 2.2);
        ctx.beginPath();
        ctx.arc(w / 2, 3, 3.5, 0, Math.PI * 2);
        fillLine(ctx, rgba(shade(c, -0.1)), INK, 2);
      });
      break;
    }
    case 'charger': {
      // Heavy bull on treads with a ram plate and horns.
      const body = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        // Treads.
        if (f === 'side') {
          rr(ctx, 4, h - 22, w - 8, 20, 10);
          fillLine(ctx, rgba(DARK), INK, LW);
        } else {
          for (const s of [2, w - 18]) {
            rr(ctx, s, h - 26, 16, 24, 6);
            fillLine(ctx, rgba(DARK), INK, LW);
          }
        }
        chamfer(ctx, f === 'side' ? 8 : 10, 14, f === 'side' ? w - 16 : w - 20, h - 36, 12);
        fillLine(ctx, lgrad(ctx, 0, 14, 0, h - 22, [[0, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.4)]]), INK, LW);
        // Horns.
        for (const s of f === 'side' ? [1] : [-1, 1]) {
          const hx = f === 'side' ? w - 16 : w / 2 + s * 20;
          ctx.beginPath();
          ctx.moveTo(hx - 6 * s, 18);
          ctx.quadraticCurveTo(hx + 10 * s, 12, hx + 12 * s, 0);
          ctx.quadraticCurveTo(hx + 4 * s, 12, hx + 6 * s, 24);
          ctx.closePath();
          fillLine(ctx, rgba(shade(STEEL, 0.3)), INK, 2.5);
        }
        if (f === 'back') {
          // Exhausts.
          for (const s of [-1, 1]) {
            rr(ctx, w / 2 + s * 12 - 5, 18, 10, 16, 3);
            fillLine(ctx, rgba(STEEL), INK, 2.5);
          }
          return;
        }
        // Ram plate + visor slit.
        const fx = f === 'side' ? w - 18 : w / 2;
        rr(ctx, fx - (f === 'side' ? 8 : 22), 26, f === 'side' ? 14 : 44, 14, 4);
        fillLine(ctx, '#151a2c', INK, 2.5);
        ctx.fillStyle = '#ffe14a';
        glow(ctx, fx, 33, 16, [255, 220, 60], 0.5);
        rr(ctx, fx - (f === 'side' ? 5 : 16), 31, f === 'side' ? 8 : 32, 4, 2);
        ctx.fill();
        ctx.fillStyle = rgba(shade(c, -0.45));
        for (let k = 0; k < 3; k++) ctx.fillRect(fx - (f === 'side' ? 4 : 14) + k * (f === 'side' ? 4 : 11), 44, 6, 3);
      };
      add('body_front', 78, 70, 0.5, 1, body('front'));
      add('body_back', 78, 70, 0.5, 1, body('back'));
      add('body_side', 84, 70, 0.5, 1, body('side'));
      add('puff', 22, 22, 0.5, 0.5, (ctx, w, h) => {
        ctx.fillStyle = radial(ctx, w / 2, h / 2, 0, w / 2, [[0, [150, 150, 170], 0.85], [1, [90, 90, 110], 0]]);
        ellipse(ctx, w / 2, h / 2, w / 2, h / 2);
        ctx.fill();
      });
      add('flame', 26, 26, 0.5, 0.5, (ctx, w, h) => {
        glow(ctx, w / 2, h / 2, w / 2, [255, 150, 40], 0.9);
        glow(ctx, w / 2, h / 2, w / 4, [255, 255, 200], 0.9);
      });
      break;
    }
    case 'phantom': {
      // Floating dome drone with tendrils; translucent in the view.
      const dome = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        ctx.beginPath();
        ctx.moveTo(6, h * 0.7);
        ctx.quadraticCurveTo(6, 4, w / 2, 4);
        ctx.quadraticCurveTo(w - 6, 4, w - 6, h * 0.7);
        ctx.quadraticCurveTo(w * 0.75, h * 0.9, w / 2, h * 0.78);
        ctx.quadraticCurveTo(w * 0.25, h * 0.9, 6, h * 0.7);
        ctx.closePath();
        fillLine(ctx, radial(ctx, w * 0.4, h * 0.3, 2, w * 0.7, [[0, shade(c, 0.55)], [0.6, c], [1, shade(c, -0.45)]]), INK, LW);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ellipse(ctx, w * 0.36, h * 0.25, 10, 6, -0.5);
        ctx.fill();
        if (f === 'back') return;
        const ex = f === 'side' ? w * 0.68 : w / 2;
        // Dark socket; the glowing eye is a separate part.
        ctx.beginPath();
        ctx.arc(ex, h * 0.42, 12, 0, Math.PI * 2);
        fillLine(ctx, '#1a0f33', INK, 2.5);
        // Grin slit.
        ctx.strokeStyle = '#1a0f33';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ex, h * 0.52, 12, 0.3, Math.PI - 0.3);
        ctx.stroke();
      };
      add('dome_front', 64, 60, 0.5, 0.8, dome('front'));
      add('dome_back', 64, 60, 0.5, 0.8, dome('back'));
      add('dome_side', 64, 60, 0.5, 0.8, dome('side'));
      add('eye', 26, 26, 0.5, 0.5, (ctx, w, h) => eye(ctx, w / 2, h / 2, 9, [230, 200, 255]));
      add('tendril', 14, 30, 0.5, 0.05, (ctx, w, h) => {
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(w, h * 0.5, w / 2, h);
        ctx.quadraticCurveTo(0, h * 0.5, w - 2, 0);
        ctx.closePath();
        fillLine(ctx, lgrad(ctx, 0, 0, 0, h, [[0, shade(c, -0.1)], [1, shade(c, 0.3), 0.2]]), 'rgba(8,8,20,0.6)', 2);
      });
      break;
    }
    case 'splitter':
    case 'mini': {
      // Chrome bomb-kicker: a rounded steel torso with a dark visor band, shoulder plates, a seam down the middle
      // where it splits in two, and heavy kicking boots.
      const big = kind === 'splitter';
      const s = big ? 1 : 0.72;
      const body = (f: 'front' | 'back' | 'side') => (ctx: C2D, w: number, h: number) => {
        const bw = f === 'side' ? w - 16 : w - 10;
        const x0 = (w - bw) / 2;
        // Shoulder plates.
        if (f !== 'side') {
          for (const k of [-1, 1]) {
            rr(ctx, w / 2 + k * bw * 0.42 - 9 * s, 10 * s, 18 * s, 14 * s, 5 * s);
            fillLine(ctx, lgrad(ctx, 0, 8, 0, 26 * s, [[0, shade(c, 0.35)], [1, shade(c, -0.45)]]), INK, 2.5);
          }
        }
        rr(ctx, x0, 6 * s, bw, h - 10 * s, 16 * s);
        fillLine(ctx, lgrad(ctx, x0, 0, x0 + bw, h, [[0, [255, 255, 255]], [0.35, c], [0.7, shade(c, -0.25)], [1, shade(c, -0.55)]]), INK, LW);
        // Chrome glint.
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        rr(ctx, x0 + 6 * s, 10 * s, bw * 0.18, h * 0.5, 4 * s);
        ctx.fill();
        if (big && f !== 'side') {
          ctx.strokeStyle = rgba(shade(c, -0.55));
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(w / 2, 10 * s);
          ctx.lineTo(w / 2, h - 8 * s);
          ctx.stroke();
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = rgba(shade(c, -0.4));
            ctx.beginPath();
            ctx.arc(w / 2 + (k % 2 ? 4 : -4), 18 * s + k * 9 * s, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (f === 'back') {
          rr(ctx, w / 2 - 12 * s, h * 0.38, 24 * s, 12 * s, 4);
          fillLine(ctx, rgba(shade(c, -0.35)), INK, 2);
          return;
        }
        // Visor band with eyes.
        const vx = f === 'side' ? x0 + bw * 0.45 : x0 + 6 * s;
        const vw = f === 'side' ? bw * 0.55 : bw - 12 * s;
        rr(ctx, vx, h * 0.3, vw, 14 * s + 4, 6 * s);
        fillLine(ctx, '#121a30', INK, 2.5);
        glow(ctx, vx + vw / 2, h * 0.3 + 7 * s + 2, vw * 0.6, [90, 220, 255], 0.35);
        ctx.fillStyle = 'rgba(140,240,255,0.95)';
        if (f === 'side') {
          rr(ctx, vx + vw - 14 * s, h * 0.3 + 4 * s, 9 * s, 6 * s + 2, 3);
          ctx.fill();
        } else {
          for (const k of big ? [-1, 1] : [0]) {
            rr(ctx, w / 2 + k * 11 * s - 5 * s, h * 0.3 + 4 * s, 10 * s, 6 * s + 2, 3);
            ctx.fill();
          }
        }
      };
      const W = Math.round(64 * s + 8);
      const H = Math.round(60 * s + 8);
      add('body_front', W, H, 0.5, 0.92, body('front'));
      add('body_back', W, H, 0.5, 0.92, body('back'));
      add('body_side', W, H, 0.5, 0.92, body('side'));
      // Heavy kicking boot on a short steel leg.
      add('leg', Math.round(22 * s + 4), Math.round(22 * s + 4), 0.5, 0.05, (ctx, w, h) => {
        rr(ctx, w / 2 - 4, 0, 8, h - 9, 3);
        fillLine(ctx, rgba(shade(DARK, 0.4)), INK, 2.5);
        rr(ctx, 1, h - 12, w - 2, 11, 5);
        fillLine(ctx, lgrad(ctx, 0, h - 12, 0, h, [[0, shade(c, 0.3)], [1, shade(c, -0.5)]]), INK, 2.5);
        ctx.fillStyle = 'rgba(140,240,255,0.9)';
        ctx.fillRect(w / 2 - 3, h - 6, 6, 2);
      });
      // Small chest light (pulses; brighter just before a kick).
      add('core', Math.round(18 * s + 6), Math.round(18 * s + 6), 0.5, 0.5, (ctx, w, h) => {
        glow(ctx, w / 2, h / 2, w / 2, [255, 255, 255], 0.5);
        glow(ctx, w / 2, h / 2, w / 3, [120, 230, 255], 0.9);
      });
      break;
    }
  }
  if (kind === 'laser' || kind === 'charger') {
    out.push({
      key: `r_${kind}_wheel`, w: 16, h: 16, ox: 0.5, oy: 0.5,
      paint: (ctx, w, h) => {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 6.5, 0, Math.PI * 2);
        fillLine(ctx, rgba(STEEL), INK, 2);
        ctx.strokeStyle = rgba(shade(STEEL, -0.45));
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI;
          ctx.moveTo(w / 2 - Math.cos(a) * 5, h / 2 - Math.sin(a) * 5);
          ctx.lineTo(w / 2 + Math.cos(a) * 5, h / 2 + Math.sin(a) * 5);
        }
        ctx.stroke();
      },
    });
  }
  out.push({
    key: `r_${kind}_shadow`, w: 70, h: 22, ox: 0.5, oy: 0.5,
    paint: (ctx, w, h) => {
      ctx.fillStyle = radial(ctx, w / 2, h / 2, 0, w / 2, [[0, [0, 0, 16], 0.5], [1, [0, 0, 16], 0]]);
      ellipse(ctx, w / 2, h / 2, w / 2, h / 2);
      ctx.fill();
    },
  });
  return out;
}
