// The cadet rig: jointed legs and arms, weight shift instead of a bounce, a lagging head, a swaying jetpack with
// thrusters,. On death the suit jolts, then bursts into loose parts that scatter,
// bounce and lie crumpled on the floor (owner: metal parts scatter and crumble).
import Phaser from 'phaser';
import type { Dir } from '../../core/types';
import { CADET_LIMBS } from '../art/cadet';
import { ORIGINS } from '../art/textures';

type Img = Phaser.GameObjects.Image;
type Ctr = Phaser.GameObjects.Container;
type Facing = 'front' | 'back' | 'side';

export interface CadetPose {
  dir: Dir;
  moving: boolean;
  anim: number;
  kick: number;
  flash: number;
  ghost: boolean;
  dead: boolean;
  deadT: number;
  won: boolean;
  wonT: number;
  time: number;
}

/** Two-segment limb: `root` sits at the hip/shoulder, `joint` at the knee/elbow. */
interface Limb {
  root: Ctr;
  a: Img;
  joint: Ctr;
  b: Img;
}

interface Piece {
  img: Img;
  vx: number;
  vy: number;
  vr: number;
  ground: number;
  bounced: boolean;
  t: number;
  sy: number;
}

const HIP_Y = -26;

function facingOf(d: Dir): Facing {
  return d === 2 ? 'front' : d === 0 ? 'back' : 'side';
}

function fill(imgs: Img[], color: number | null): void {
  for (const i of imgs) {
    if (color === null) {
      i.clearTint();
      i.setTintMode(Phaser.TintModes.MULTIPLY);
    } else {
      i.setTint(color);
      i.setTintMode(Phaser.TintModes.FILL);
    }
  }
}

export class CadetRig {
  readonly root: Ctr;
  base = 1;
  private readonly scene: Phaser.Scene;
  private readonly prefix: string;
  private facing: Facing | null = null;
  private readonly imgs: Img[] = [];
  private readonly shadow: Img;
  private readonly torso: Img;
  private readonly pelvis: Img;
  private readonly head: Img;
  private readonly crack: Img;
  private readonly pack: Img;
  private readonly padN: Img;
  private readonly padF: Img;
  private readonly jets: Img[];
  private readonly legN: Limb;
  private readonly legF: Limb;
  private readonly armN: Limb;
  private readonly armF: Limb;
  private headLag = 0;
  /** Seconds standing still (idle routines start after a while) and the previous frame's time. */
  private idleT = 0;
  private lastT = -1;
  private readonly debris: Piece[] = [];
  private broken = false;
  private lastDeadT = 0;

  constructor(scene: Phaser.Scene, prefix = 'cadet') {
    this.scene = scene;
    this.prefix = prefix;
    this.root = scene.add.container(0, 0);
    this.shadow = this.img('shadow');
    this.torso = this.img('torso_front');
    this.pelvis = this.img('pelvis');
    this.head = this.img('head_front');
    this.crack = this.img('crack');
    this.pack = this.img('pack_front');
    this.padN = this.img('pad');
    this.padF = this.img('pad');
    this.jets = [this.img('jet'), this.img('jet')];
    for (const j of this.jets) j.setBlendMode(Phaser.BlendModes.ADD);
    this.legN = this.limb('thigh', 'shin', CADET_LIMBS.thigh);
    this.legF = this.limb('thigh', 'shin', CADET_LIMBS.thigh);
    this.armN = this.limb('upper', 'fore', CADET_LIMBS.upperArm);
    this.armF = this.limb('upper', 'fore', CADET_LIMBS.upperArm);
    this.root.add([this.shadow, this.pack, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.torso,
      this.armF.root, this.armN.root, this.padF, this.padN, this.head, this.crack]);
  }

  private img(key: string): Img {
    const k = `${this.prefix}_${key}`;
    const i = this.scene.add.image(0, 0, k);
    const o = ORIGINS.get(k);
    if (o) i.setOrigin(o.ox, o.oy);
    this.imgs.push(i);
    return i;
  }

  private limb(a: string, b: string, len: number): Limb {
    const root = this.scene.add.container(0, 0);
    const ia = this.img(a);
    const joint = this.scene.add.container(0, len);
    const ib = this.img(b);
    joint.add(ib);
    root.add([ia, joint]);
    return { root, a: ia, joint, b: ib };
  }

  private tex(img: Img, key: string): void {
    const k = `${this.prefix}_${key}`;
    if (img.texture.key === k) return;
    img.setTexture(k);
    const o = ORIGINS.get(k);
    if (o) img.setOrigin(o.ox, o.oy);
  }

  private arrange(f: Facing): void {
    if (this.facing === f) return;
    this.facing = f;
    const side = f === 'side';
    this.tex(this.torso, `torso_${f}`);
    this.tex(this.head, `head_${f}`);
    this.tex(this.pack, `pack_${f}`);
    const dark = side ? '_dark' : '';
    this.tex(this.legN.a, 'thigh');
    this.tex(this.legN.b, side ? 'shin_side' : 'shin');
    this.tex(this.legF.a, `thigh${dark}`);
    this.tex(this.legF.b, side ? 'shin_side_dark' : 'shin');
    this.tex(this.armN.a, 'upper');
    this.tex(this.armN.b, 'fore');
    this.tex(this.armF.a, `upper${dark}`);
    this.tex(this.armF.b, `fore${dark}`);
    this.tex(this.padF, side ? 'pad_dark' : 'pad');
    const order: Phaser.GameObjects.GameObject[] =
      f === 'front'
        ? [this.shadow, this.pack, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.torso,
          this.armF.root, this.armN.root, this.padF, this.padN, this.head, this.crack]
        : f === 'back'
          ? [this.shadow, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.armF.root, this.armN.root, this.torso,
            this.padF, this.padN, this.pack, this.head, this.crack]
          : [this.shadow, this.armF.root, this.padF, this.legF.root, ...this.jets, this.pack, this.pelvis, this.torso,
            this.legN.root, this.head, this.crack, this.armN.root, this.padN];
    for (const o of order) this.root.bringToTop(o);
    this.crack.setVisible(false);
  }

  update(pose: CadetPose): void {
    if (pose.dead) {
      this.die(pose);
      return;
    }
    const t = pose.time;
    const dt = this.lastT < 0 ? 0 : Phaser.Math.Clamp(t - this.lastT, 0, 0.1);
    this.lastT = t;
    this.idleT = pose.moving || pose.won || pose.kick > 0 ? 0 : this.idleT + dt;
    let f = facingOf(pose.dir);
    // Standing around for a while: turn to the camera and start fidgeting.
    if (this.idleT > 1.6) f = 'front';
    if (pose.won && pose.wonT >= 0.3) f = 'front';
    this.arrange(f);
    const r = this.root;
    r.scaleX = (f === 'side' && pose.dir === 3 ? -1 : 1) * this.base;
    r.scaleY = this.base;
    r.rotation = 0;
    const mv = pose.moving ? 1 : 0;
    // Stride clock with a little drift, and swing sizes that wander, so no two steps are quite the same.
    const ph = pose.anim * Math.PI * 2 * 1.7 + Math.sin(t * 1.3) * 0.18;
    const sn = Math.sin(ph);
    const co = Math.cos(ph);
    const swingAmp = 1 + Math.sin(t * 0.9 + 1.7) * 0.15;
    const breathe = Math.sin(t * 2.4);
    let lift = 0;
    let armUp = 0;
    if (pose.won) {
      lift = -Math.abs(Math.sin(pose.wonT * Math.PI * 2.4)) * 22;
      armUp = 1;
    }
    const kick = pose.kick > 0 ? Math.sin((1 - pose.kick / 0.3) * Math.PI) : 0;
    for (const img of this.imgs) {
      img.rotation = 0;
      img.setScale(1);
    }
    for (const l of [this.legN, this.legF, this.armN, this.armF]) {
      l.root.setRotation(0).setScale(1);
      l.joint.setRotation(0);
    }

    if (f === 'side') {
      // Runs leaning into it; weight shift instead of a bounce; shoulders roll with the arms.
      const lean = 0.17 * mv - kick * 0.12;
      const leanX = 31 * Math.sin(lean);
      const bodyY = -mv * Math.abs(co) * 1.4 + (1 - mv) * breathe * 0.5 + lift;
      const legs: [Limb, number, number][] = [[this.legN, 2, ph], [this.legF, -3, ph + Math.PI]];
      for (const [l, x, p] of legs) {
        l.root.setPosition(x + mv * 1.5, HIP_Y + lift);
        // Thigh swings; the knee folds during the swing so the foot clears the floor, and kicks back at push-off.
        l.root.rotation = -0.62 * Math.sin(p) * mv;
        l.joint.rotation = mv * (1.15 * Math.max(0, Math.cos(p)) ** 1.3 + 0.25 * Math.max(0, -Math.sin(p - 0.6)));
      }
      if (kick) {
        this.legN.root.rotation = -1.25 * kick;
        this.legN.joint.rotation = 0.15 * kick;
      }
      this.pelvis.setPosition(mv * 1.5, -29 + bodyY).setScale(0.62, 1);
      this.torso.setPosition(mv * 1.5, -27 + bodyY).setRotation(lean);
      // Shoulder roll: the chest narrows as the near shoulder swings back.
      this.torso.scaleX = 1 - 0.05 * Math.abs(sn) * mv;
      this.torso.scaleY = 1 + (1 - mv) * breathe * 0.015;
      const arms: [Limb, number, number][] = [[this.armN, 3, ph], [this.armF, -4, ph + Math.PI]];
      for (const [l, x, p] of arms) {
        const sw = Math.sin(p);
        l.root.setPosition(x + leanX + mv * 1.5 - sw * 1.6 * mv, -58 + bodyY + Math.abs(sw) * 1.2 * mv);
        l.root.rotation = 0.68 * swingAmp * sw * mv + (1 - mv) * (0.06 + breathe * 0.03) - armUp * 2.6;
        l.joint.rotation = -(0.45 + 0.6 * Math.max(0, -sw)) * mv - (1 - mv) * 0.15 - armUp * 0.3;
      }
      if (kick) this.armN.root.rotation += kick * 0.8;
      this.padN.setPosition(this.armN.root.x, -60 + bodyY + Math.abs(Math.sin(ph)) * 1.2 * mv).setRotation(lean + this.armN.root.rotation * 0.3);
      this.padF.setPosition(this.armF.root.x, -60 + bodyY).setRotation(lean + this.armF.root.rotation * 0.3);
      this.headLag += (bodyY - this.headLag) * 0.25;
      this.head.setPosition(2 + leanX * 1.05 + mv * 1.5, -59 + this.headLag)
        .setRotation(0.06 * mv + Math.sin(ph * 2 - 1) * 0.025 * mv + (1 - mv) * Math.sin(t * 0.8) * 0.03);
      this.crack.setPosition(this.head.x, this.head.y).setRotation(this.head.rotation);
      this.pack.setPosition(-17 + leanX * 0.6, -62 + bodyY).setRotation(lean * 0.8 + Math.sin(ph * 2 - 0.8) * 0.035 * mv);
      this.jets.forEach((j, i) => j.setVisible(i === 0 && mv > 0).setPosition(-17 + leanX * 0.3, -26 + bodyY).setRotation(0.6)
        .setScale(0.8 + Math.random() * 0.35, 0.7 + Math.random() * 0.5).setAlpha(0.85));
    } else {
      const back = f === 'back';
      // Limbs swing towards and away from the camera; the hips shift onto the planted foot while the shoulders
      // dip and twist the other way; the head follows a beat later.
      const sway = mv * sn * 2;
      const bodyY = -mv * Math.abs(sn) * 1.1 + (1 - mv) * breathe * 0.5 + lift;
      [this.legF, this.legN].forEach((l, i) => {
        const p = ph + i * Math.PI;
        const up = mv * Math.max(0, Math.sin(p));
        const side = i === 0 ? -1 : 1;
        l.root.setPosition(side * 8 + sway * 0.3, HIP_Y + lift);
        l.a.scaleY = 1 - up * 0.55;
        l.joint.y = CADET_LIMBS.thigh * l.a.scaleY;
        l.b.setScale(1 + up * (back ? -0.06 : 0.1), 1 - up * 0.12);
        l.root.rotation = -side * up * 0.07;
      });
      if (kick) {
        this.legN.a.scaleY = 1 - kick * 0.6;
        this.legN.joint.y = CADET_LIMBS.thigh * this.legN.a.scaleY;
        this.legN.b.setScale(1 + kick * 0.2, 1 + kick * 0.15);
      }
      // Running toward/away from the camera reads as a lean: the chest drops a touch.
      this.pelvis.setPosition(sway, -29 + bodyY).setRotation(sn * 0.06 * mv).setScale(1);
      this.torso.setPosition(sway * 0.8, -27 + bodyY + mv * 1.5).setRotation(-sn * 0.06 * mv);
      this.torso.scaleY = 1 - mv * 0.04 + (1 - mv) * breathe * 0.015;
      [this.armF, this.armN].forEach((l, i) => {
        const side = i === 0 ? -1 : 1;
        const fwd = mv * swingAmp * Math.sin(ph + i * Math.PI + Math.PI);
        const toward = Math.max(0, back ? -fwd : fwd);
        // Shoulders rise and fall against each other with the stride.
        const shoulder = side * sn * 2 * mv;
        l.root.setPosition(side * 23 + sway * 0.8, -58 + bodyY + mv * 1.5 - toward * 2.5 + shoulder);
        l.a.scaleY = 1 - Math.abs(fwd) * 0.35;
        l.joint.y = CADET_LIMBS.upperArm * l.a.scaleY;
        l.root.rotation = -side * (0.14 + (1 - mv) * breathe * 0.03) + side * Math.max(0, fwd) * 0.14 - side * armUp * 2.7;
        l.b.scaleY = 1 - toward * 0.4;
        l.joint.rotation = side * 0.1 * mv;
      });
      this.padF.setPosition(-23 + sway * 0.8, -60 + bodyY + mv * 1.5 - sn * 2 * mv).setRotation(this.armF.root.rotation * 0.3 - sn * 0.06 * mv);
      this.padN.setPosition(23 + sway * 0.8, -60 + bodyY + mv * 1.5 + sn * 2 * mv).setRotation(this.armN.root.rotation * 0.3 - sn * 0.06 * mv);
      this.headLag += (sway - this.headLag) * 0.2;
      this.head.setPosition(this.headLag * 0.7, -59 + bodyY * 0.7 + mv * 1.5)
        .setRotation(-Math.sin(ph - 0.6) * 0.045 * mv + (1 - mv) * Math.sin(t * 0.8) * 0.03);
      this.crack.setPosition(this.head.x, this.head.y).setRotation(this.head.rotation);
      this.pack.setPosition(sway * 0.8, back ? -62 + bodyY : -55 + bodyY).setRotation(back ? Math.sin(ph - 0.7) * 0.04 * mv : 0);
      this.jets.forEach((j, i) => j.setVisible(back && mv > 0).setPosition(sway * 0.8 + (i ? 11 : -11), -27 + bodyY).setRotation(0)
        .setScale(0.75 + Math.random() * 0.3, 0.6 + Math.random() * 0.5).setAlpha(0.85));
      if (f === 'front' && this.idleT > 2.6) this.fidget(this.idleT - 2.6, t);
    }
    this.shadow.setPosition(0, 2).setScale(1 + lift / 60, 1).setVisible(true);
    this.shadow.alpha = 1;
    r.alpha = pose.ghost ? 0.55 + Math.sin(t * 18) * 0.12 : 1;
    if (pose.flash > 0.12) fill(this.imgs, 0xffffff);
    else if (pose.flash > 0) fill(this.imgs, 0xff6070);
    else if (pose.ghost) {
      for (const img of this.imgs) {
        img.setTint(0x9ff4ff);
        img.setTintMode(Phaser.TintModes.MULTIPLY);
      }
    } else fill(this.imgs, null);
  }

  /**
   * Idle routines (owner: more idles, a bit funny), one every few seconds while standing still, facing the camera:
   * look around, a big stretch, impatient foot tapping, scratching the helmet, a wave, checking an imaginary watch.
   */
  private fidget(k: number, t: number): void {
    const LEN = 4.2;
    const which = Math.floor(k / LEN) % 6;
    const u = (k % LEN) / LEN;
    const env = Phaser.Math.Clamp(Math.min(u / 0.15, (1 - u) / 0.15), 0, 1);
    const e = env * env * (3 - 2 * env);
    const R = this.armN;
    const L = this.armF;
    switch (which) {
      case 0: {
        // Look left, look right, shrug.
        const look = Math.sin(u * Math.PI * 2) * e;
        this.head.x += look * 4;
        this.head.rotation += look * 0.16;
        const shrug = Math.max(0, Math.sin((u - 0.75) * Math.PI * 4)) * (u > 0.75 ? 1 : 0) * e;
        for (const a of [R, L]) a.root.y -= shrug * 4;
        this.padN.y -= shrug * 4;
        this.padF.y -= shrug * 4;
        break;
      }
      case 1: {
        // Big stretch on tiptoes, a wobble at the top.
        const up = e;
        R.root.rotation = Phaser.Math.Linear(R.root.rotation, -2.75, up);
        L.root.rotation = Phaser.Math.Linear(L.root.rotation, 2.75, up);
        R.joint.rotation = up * 0.3;
        L.joint.rotation = -up * 0.3;
        const rise = up * 4;
        this.torso.y -= rise;
        this.torso.scaleY *= 1 + up * 0.05;
        this.head.y -= rise + up * 2;
        this.head.rotation += Math.sin(t * 3) * 0.05 * up;
        for (const a of [R, L]) a.root.y -= rise;
        this.padN.y -= rise;
        this.padF.y -= rise;
        this.pack.y -= rise;
        break;
      }
      case 2: {
        // Hands on hips, tapping a foot.
        R.root.rotation = Phaser.Math.Linear(R.root.rotation, -0.75, e);
        L.root.rotation = Phaser.Math.Linear(L.root.rotation, 0.75, e);
        R.joint.rotation = 1.9 * e;
        L.joint.rotation = -1.9 * e;
        const tap = Math.max(0, Math.sin(t * 13)) * e;
        this.legN.a.scaleY = 1 - tap * 0.35;
        this.legN.joint.y = CADET_LIMBS.thigh * this.legN.a.scaleY;
        this.head.rotation += -0.06 * e;
        break;
      }
      case 3: {
        // Scratch the helmet, puzzled head tilt.
        R.root.rotation = Phaser.Math.Linear(R.root.rotation, -2.45, e);
        R.joint.rotation = -1.5 * e + Math.sin(t * 28) * 0.18 * e;
        this.head.rotation += 0.12 * e;
        break;
      }
      case 4: {
        // Wave at the camera.
        R.root.rotation = Phaser.Math.Linear(R.root.rotation, -2.6, e);
        R.joint.rotation = Math.sin(t * 11) * 0.55 * e;
        this.head.rotation += Math.sin(t * 5.5) * 0.05 * e;
        break;
      }
      default: {
        // Check the (imaginary) watch, then a little sigh.
        L.root.rotation = Phaser.Math.Linear(L.root.rotation, 0.55, e);
        L.joint.rotation = -2.1 * e;
        this.head.rotation += -0.18 * e;
        this.head.x -= 3 * e;
        const sigh = Math.max(0, Math.sin((u - 0.6) * Math.PI * 2.5)) * (u > 0.6 ? 1 : 0) * e;
        this.torso.scaleY *= 1 - sigh * 0.04;
        this.head.y += sigh * 2;
        break;
      }
    }
  }

  /** Death: a violent jolt (0-0.5 s), then the suit bursts into parts that scatter and settle on the floor. */
  private die(pose: CadetPose): void {
    const t = pose.deadT;
    const dt = Phaser.Math.Clamp(t - this.lastDeadT, 0, 0.05);
    this.lastDeadT = t;
    if (t < 0.5 && !this.broken) {
      const j = Math.min(1, t / 0.5);
      this.root.x += (Math.random() - 0.5) * 6 * j;
      this.root.y += -Math.sin(j * Math.PI) * 10;
      this.armN.root.rotation = Math.sin(t * 45) * 0.9;
      this.armF.root.rotation = -Math.sin(t * 41 + 1) * 0.9;
      this.legN.root.rotation = Math.sin(t * 38) * 0.3;
      this.head.rotation = Math.sin(t * 33) * 0.18;
      this.crack.setVisible(t > 0.18 && this.facing !== 'back').setRotation(this.head.rotation);
      fill(this.imgs, t < 0.08 ? 0xffffff : Math.floor(t * 22) % 2 ? 0xff4a5a : 0xffffff);
      return;
    }
    if (!this.broken) this.breakApart();
    for (const d of this.debris) {
      d.t += dt;
      d.vy += 1100 * dt;
      d.img.x += d.vx * dt;
      d.img.y += d.vy * dt;
      d.img.rotation += d.vr * dt;
      if (d.img.y > d.ground && d.vy > 0) {
        d.img.y = d.ground;
        if (!d.bounced) {
          d.bounced = true;
          d.vy *= -0.38;
          d.vx *= 0.55;
          d.vr *= 0.5;
        } else {
          d.vy = 0;
          d.vx *= 0.8;
          d.vr *= 0.75;
        }
      }
      // Crumple: settled parts flatten a little and go dull (they stay on the floor).
      if (d.bounced && d.vy === 0) {
        const k = Phaser.Math.Clamp((d.t - 0.6) / 1.5, 0, 1);
        d.img.scaleY = d.sy * (1 - k * 0.25);
        d.img.setTint(Phaser.Display.Color.GetColor(Math.round(200 - k * 70), Math.round(205 - k * 70), Math.round(225 - k * 60)));
        d.img.setTintMode(Phaser.TintModes.MULTIPLY);
      }
    }
  }

  private breakApart(): void {
    this.broken = true;
    const scene = this.scene;
    const cx = this.root.x;
    const ground = this.root.y;
    const depth = this.root.depth;
    fill(this.imgs, null);
    for (const img of this.imgs) {
      if (!img.visible || img === this.shadow || this.jets.includes(img) || img === this.crack) continue;
      const m = img.getWorldTransformMatrix();
      img.parentContainer?.remove(img);
      scene.add.existing(img);
      img.setPosition(m.tx, m.ty).setScale(m.scaleX, m.scaleY).setRotation(m.rotation).setDepth(depth + 1);
      const dx = m.tx - cx;
      const big = img === this.head || img === this.torso || img === this.pack;
      const sp = big ? 120 + Math.random() * 90 : 170 + Math.random() * 200;
      const ang = -Math.PI / 2 + Phaser.Math.Clamp(dx / 30, -1, 1) * 0.9 + (Math.random() - 0.5) * 0.9;
      this.debris.push({
        img, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (big ? 60 : 0), vr: (Math.random() - 0.5) * (big ? 8 : 16),
        ground: ground + (Math.random() - 0.4) * 26, bounced: false, t: 0, sy: m.scaleY,
      });
    }
    // Loose bolts and bent plates.
    for (let k = 0; k < 12; k++) {
      const img = scene.add.image(cx + (Math.random() - 0.5) * 30, ground - 40 - Math.random() * 30, `${this.prefix}_${k % 3 ? 'bolt' : 'shard'}`)
        .setDepth(depth + 1).setScale(this.base);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      const sp = 180 + Math.random() * 260;
      this.debris.push({
        img, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, vr: (Math.random() - 0.5) * 24, ground: ground + (Math.random() - 0.4) * 34,
        bounced: false, t: 0, sy: this.base,
      });
    }
    this.root.setVisible(false);
  }

  /** Fades the broken-off pieces (used by the void bots' evil twins, whose remains don't stay). */
  fadeDebris(alpha: number): void {
    for (const d of this.debris) d.img.setAlpha(alpha);
  }

  destroy(): void {
    for (const d of this.debris) d.img.destroy();
    this.root.destroy();
  }
}
