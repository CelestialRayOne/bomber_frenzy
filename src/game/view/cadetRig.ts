// The cadet rig: jointed legs and arms, weight shift instead of a bounce, a lagging head, a swaying jetpack with
// thrusters, and a scarf that streams behind. On death the suit jolts, then bursts into loose parts that scatter,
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
  private readonly scarfRoot: Ctr;
  private readonly scarfJ: Ctr[] = [];
  private headLag = 0;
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
    // Scarf: three segments, each hanging from the previous one.
    this.scarfRoot = scene.add.container(0, 0);
    let parent: Ctr = this.scarfRoot;
    for (let k = 0; k < 3; k++) {
      const j = scene.add.container(0, k === 0 ? 0 : 14);
      const seg = this.img('scarf');
      j.add(seg);
      parent.add(j);
      this.scarfJ.push(j);
      parent = j;
    }
    this.root.add([this.shadow, this.scarfRoot, this.pack, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.torso,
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
        ? [this.shadow, this.scarfRoot, this.pack, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.torso,
          this.armF.root, this.armN.root, this.padF, this.padN, this.head, this.crack]
        : f === 'back'
          ? [this.shadow, ...this.jets, this.legF.root, this.legN.root, this.pelvis, this.armF.root, this.armN.root, this.torso,
            this.padF, this.padN, this.pack, this.scarfRoot, this.head, this.crack]
          : [this.shadow, this.armF.root, this.padF, this.legF.root, ...this.jets, this.pack, this.scarfRoot, this.pelvis, this.torso,
            this.legN.root, this.head, this.crack, this.armN.root, this.padN];
    for (const o of order) this.root.bringToTop(o);
    this.crack.setVisible(false);
  }

  update(pose: CadetPose): void {
    if (pose.dead) {
      this.die(pose);
      return;
    }
    let f = facingOf(pose.dir);
    if (pose.won && pose.wonT >= 0.3) f = 'front';
    this.arrange(f);
    const r = this.root;
    r.scaleX = (f === 'side' && pose.dir === 3 ? -1 : 1) * this.base;
    r.scaleY = this.base;
    r.rotation = 0;
    const t = pose.time;
    const mv = pose.moving ? 1 : 0;
    const ph = pose.anim * Math.PI * 2 * 1.7;
    const sn = Math.sin(ph);
    const co = Math.cos(ph);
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
    this.scarfJ.forEach((j, k) => {
      if (k) j.y = 14 - k * 1.5;
      j.setScale(k ? 0.9 : 1);
    });

    if (f === 'side') {
      // Weight shift: highest when a leg passes under the body, lowest at heel strike (a soft pixel, not a bounce).
      const bodyY = -mv * Math.abs(co) * 1.2 + (1 - mv) * breathe * 0.5 + lift;
      const legs: [Limb, number, number][] = [[this.legN, 2, ph], [this.legF, -3, ph + Math.PI]];
      for (const [l, x, p] of legs) {
        l.root.setPosition(x, HIP_Y + lift);
        // Thigh swings; the knee folds during the swing so the foot clears the floor.
        l.root.rotation = -0.55 * Math.sin(p) * mv;
        l.joint.rotation = mv * 1.05 * Math.max(0, Math.cos(p)) ** 1.3;
      }
      if (kick) {
        this.legN.root.rotation = -1.25 * kick;
        this.legN.joint.rotation = 0.15 * kick;
      }
      this.pelvis.setPosition(0, -29 + bodyY).setScale(0.62, 1);
      this.torso.setPosition(0, -27 + bodyY).setRotation(0.07 * mv - kick * 0.12);
      this.torso.scaleY = 1 + (1 - mv) * breathe * 0.015;
      const arms: [Limb, number, number][] = [[this.armN, 3, ph], [this.armF, -4, ph + Math.PI]];
      for (const [l, x, p] of arms) {
        l.root.setPosition(x + mv * 1.5, -58 + bodyY);
        l.root.rotation = 0.6 * Math.sin(p) * mv + (1 - mv) * (0.06 + breathe * 0.03) - armUp * 2.6;
        l.joint.rotation = -(0.3 + 0.5 * Math.max(0, -Math.sin(p))) * mv - (1 - mv) * 0.15 - armUp * 0.3;
      }
      if (kick) this.armN.root.rotation += kick * 0.8;
      this.padN.setPosition(3 + mv * 1.5, -60 + bodyY).setRotation(this.armN.root.rotation * 0.25);
      this.padF.setPosition(-4 + mv * 1.5, -60 + bodyY).setRotation(this.armF.root.rotation * 0.25);
      this.headLag += (bodyY - this.headLag) * 0.25;
      this.head.setPosition(2 + mv * 2, -59 + this.headLag).setRotation(0.05 * mv + (1 - mv) * Math.sin(t * 0.8) * 0.03);
      this.crack.setPosition(this.head.x, this.head.y).setRotation(this.head.rotation);
      this.pack.setPosition(-17 - mv, -62 + bodyY).setRotation(-0.05 * mv + Math.sin(ph * 2 - 0.8) * 0.03 * mv);
      this.jets.forEach((j, i) => j.setVisible(i === 0 && mv > 0).setPosition(-17 - mv, -26 + bodyY).setRotation(0.6)
        .setScale(0.8 + Math.random() * 0.35, 0.7 + Math.random() * 0.5).setAlpha(0.85));
      // Scarf streams behind while running, hangs and stirs when standing.
      this.scarfRoot.setPosition(-8, -61 + bodyY).setRotation(mv ? 1.0 + Math.sin(t * 7) * 0.08 : 0.25 + Math.sin(t * 1.7) * 0.06);
      this.scarfJ.forEach((j, k) => {
        if (k) j.rotation = mv ? -0.22 + Math.sin(t * 17 - k * 1.4) * 0.38 : 0.04 + Math.sin(t * 2.6 - k) * 0.08;
      });
    } else {
      const back = f === 'back';
      // Front/back: limbs swing towards and away from the camera (foreshortening), hips shift onto the planted
      // foot, shoulders counter-rotate, and the head follows a beat later.
      const sway = mv * sn * 1.8;
      const bodyY = -mv * Math.abs(sn) * 1.0 + (1 - mv) * breathe * 0.5 + lift;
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
      this.pelvis.setPosition(sway, -29 + bodyY).setRotation(sn * 0.05 * mv).setScale(1);
      this.torso.setPosition(sway * 0.8, -27 + bodyY).setRotation(-sn * 0.035 * mv);
      this.torso.scaleY = 1 + (1 - mv) * breathe * 0.015;
      [this.armF, this.armN].forEach((l, i) => {
        const side = i === 0 ? -1 : 1;
        const fwd = mv * Math.sin(ph + i * Math.PI + Math.PI);
        const toward = Math.max(0, back ? -fwd : fwd);
        l.root.setPosition(side * 23 + sway * 0.8, -58 + bodyY - toward * 2.5);
        l.a.scaleY = 1 - Math.abs(fwd) * 0.35;
        l.joint.y = CADET_LIMBS.upperArm * l.a.scaleY;
        l.root.rotation = -side * (0.14 + (1 - mv) * breathe * 0.03) + side * Math.max(0, fwd) * 0.12 - side * armUp * 2.7;
        l.b.scaleY = 1 - toward * 0.4;
        l.joint.rotation = side * 0.08 * mv;
      });
      this.padF.setPosition(-23 + sway * 0.8, -60 + bodyY).setRotation(this.armF.root.rotation * 0.3);
      this.padN.setPosition(23 + sway * 0.8, -60 + bodyY).setRotation(this.armN.root.rotation * 0.3);
      this.headLag += (sway - this.headLag) * 0.2;
      this.head.setPosition(this.headLag * 0.7, -59 + bodyY * 0.7)
        .setRotation(-Math.sin(ph - 0.6) * 0.04 * mv + (1 - mv) * Math.sin(t * 0.8) * 0.03);
      this.crack.setPosition(this.head.x, this.head.y).setRotation(this.head.rotation);
      this.pack.setPosition(sway * 0.8, back ? -62 + bodyY : -55 + bodyY).setRotation(back ? Math.sin(ph - 0.7) * 0.035 * mv : 0);
      this.jets.forEach((j, i) => j.setVisible(back && mv > 0).setPosition(sway * 0.8 + (i ? 11 : -11), -27 + bodyY).setRotation(0)
        .setScale(0.75 + Math.random() * 0.3, 0.6 + Math.random() * 0.5).setAlpha(0.85));
      const flap = mv ? 1 : 0;
      this.scarfRoot.setPosition(back ? 2 + sway : 9 + sway * 0.8, (back ? -61 : -57) + bodyY)
        .setRotation(back ? Math.sin(t * (flap ? 9 : 2)) * (flap ? 0.2 : 0.06) : 0.5 + Math.sin(t * (flap ? 8 : 2)) * (flap ? 0.15 : 0.05));
      this.scarfJ.forEach((j, k) => {
        if (k) j.rotation = Math.sin(t * (flap ? 13 : 2.6) - k * 1.3) * (flap ? 0.3 : 0.08);
      });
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

  destroy(): void {
    for (const d of this.debris) d.img.destroy();
    this.root.destroy();
  }
}
