// Animated rigs: images per body part, posed in code every frame. Death animations break robots apart into
// debris that fades away (owner: complex animations, leftovers disappear after a short time).
import Phaser from 'phaser';
import type { Dir, RobotKind } from '../../core/types';
import type { BossState, Robot } from '../../core/world';
import { ORIGINS } from '../art/textures';
import { bossExtraKey } from '../art/bosses';

type Img = Phaser.GameObjects.Image;

function part(scene: Phaser.Scene, key: string): Img {
  const img = scene.add.image(0, 0, key);
  const o = ORIGINS.get(key);
  if (o) img.setOrigin(o.ox, o.oy);
  return img;
}

function facingOf(d: Dir): 'front' | 'back' | 'side' {
  return d === 2 ? 'front' : d === 0 ? 'back' : 'side';
}

export function flashFill(imgs: Img[], color: number | null): void {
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

// ---- Cadet ------------------------------------------------------------------------------------------------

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

export class CadetRig {
  readonly root: Phaser.GameObjects.Container;
  private readonly p: Record<string, Img> = {};
  private facing: 'front' | 'back' | 'side' | null = null;
  private readonly prefix: string;
  base = 1;

  constructor(scene: Phaser.Scene, prefix = 'cadet') {
    this.prefix = prefix;
    this.root = scene.add.container(0, 0);
    const keys = ['shadow', 'pack_front', 'pack_back', 'pack_side', 'leg', 'leg_dark', 'leg_side', 'leg_side_dark', 'arm', 'arm_dark',
      'torso_front', 'torso_back', 'torso_side', 'head_front', 'head_back', 'head_side', 'crack'];
    for (const k of keys) this.p[k] = part(scene, `${prefix}_${k}`);
    // Second copies for the two legs/arms in front/back views.
    this.p.leg2 = part(scene, `${prefix}_leg`);
    this.p.arm2 = part(scene, `${prefix}_arm`);
    this.root.add(Object.values(this.p));
  }

  private arrange(f: 'front' | 'back' | 'side'): void {
    if (this.facing === f) return;
    this.facing = f;
    for (const img of Object.values(this.p)) img.setVisible(false);
    const p = this.p;
    const order: Img[] =
      f === 'front' ? [p.shadow!, p.pack_front!, p.leg!, p.leg2!, p.torso_front!, p.arm!, p.arm2!, p.head_front!, p.crack!]
        : f === 'back' ? [p.shadow!, p.leg!, p.leg2!, p.arm!, p.arm2!, p.torso_back!, p.pack_back!, p.head_back!]
          : [p.shadow!, p.arm_dark!, p.leg_side_dark!, p.pack_side!, p.torso_side!, p.leg_side!, p.head_side!, p.arm!, p.crack!];
    for (const img of order) {
      img.setVisible(true);
      this.root.bringToTop(img);
    }
    p.crack!.setVisible(false);
  }

  update(pose: CadetPose): void {
    const p = this.p;
    let f = facingOf(pose.dir);
    // Death: spin through facings while falling.
    if (pose.dead) {
      const t = pose.deadT;
      if (t < 0.9 && t > 0.2) f = (['front', 'side', 'back', 'side'] as const)[Math.floor(t * 12) % 4]!;
      else f = 'front';
    }
    if (pose.won) f = pose.wonT < 0.3 ? f : 'front';
    this.arrange(f);
    this.root.scaleX = (f === 'side' && pose.dir === 3 ? -1 : 1) * this.base;
    const walk = pose.moving ? pose.anim * Math.PI * 2 * 1.7 : 0;
    const sw = Math.sin(walk);
    const bob = pose.moving ? -Math.abs(Math.cos(walk)) * 4 : Math.sin(pose.time * 2.2) * 1.2;
    const all = Object.values(p);
    for (const img of all) {
      img.rotation = 0;
      img.scaleY = 1;
      img.scaleX = 1;
    }
    let lift = 0;
    let lean = 0;
    let armUp = 0;
    if (pose.won) {
      const t = pose.wonT;
      lift = -Math.abs(Math.sin(t * Math.PI * 2.4)) * 22;
      armUp = 1;
    }
    const kick = pose.kick > 0 ? Math.sin((1 - pose.kick / 0.3) * Math.PI) : 0;
    if (f === 'side') {
      lean = kick * -0.12;
      p.leg_side!.setPosition(4, -26 + lift);
      p.leg_side_dark!.setPosition(-3, -26 + lift);
      p.leg_side!.rotation = sw * 0.55 - kick * 1.3;
      p.leg_side_dark!.rotation = -sw * 0.55;
      p.torso_side!.setPosition(0, -62 + bob + lift);
      p.pack_side!.setPosition(-19, -60 + bob + lift);
      p.head_side!.setPosition(2, -54 + bob + lift);
      p.arm!.setPosition(4, -56 + bob + lift);
      p.arm_dark!.setPosition(-4, -56 + bob + lift);
      p.arm!.rotation = -sw * 0.7 + kick * 0.8 - armUp * 2.6;
      p.arm_dark!.rotation = sw * 0.7 - armUp * 2.6;
      p.crack!.setPosition(6, -54 + bob + lift);
    } else {
      const back = f === 'back';
      const legY = -26 + lift;
      p.leg!.setPosition(-10, legY - (pose.moving ? Math.max(0, sw) * 5 : 0));
      p.leg2!.setPosition(10, legY - (pose.moving ? Math.max(0, -sw) * 5 : 0));
      if (kick) p.leg2!.setPosition(10, legY - kick * 12).setScale(1, 1 + kick * 0.25);
      const torso = back ? p.torso_back! : p.torso_front!;
      torso.setPosition(0, -62 + bob + lift);
      p.pack_front!.setPosition(0, -64 + bob + lift);
      p.pack_back!.setPosition(0, -60 + bob + lift);
      const head = back ? p.head_back! : p.head_front!;
      head.setPosition(0, -55 + bob + lift);
      p.crack!.setPosition(0, -55 + bob + lift);
      p.arm!.setPosition(-26, -58 + bob + lift);
      p.arm2!.setPosition(26, -58 + bob + lift);
      p.arm!.rotation = 0.12 + sw * 0.35 + armUp * 2.7;
      p.arm2!.rotation = -0.12 - sw * 0.35 - armUp * 2.7;
    }
    this.root.rotation = lean;
    // Death sequence.
    if (pose.dead) {
      const t = pose.deadT;
      p.crack!.setVisible(t > 0.35);
      const fall = Phaser.Math.Clamp((t - 0.9) / 0.4, 0, 1);
      const hop = t < 0.5 ? -Math.sin((t / 0.5) * Math.PI) * 26 : 0;
      this.root.rotation = fall * (Math.PI / 2) * 0.92;
      this.root.y += 0;
      const deflate = Phaser.Math.Clamp((t - 1.4) / 0.6, 0, 1);
      for (const img of all) if (img !== p.shadow) img.y += hop - fall * 10;
      this.root.scaleY = (1 - deflate * 0.45) * this.base;
      this.root.alpha = 1 - Phaser.Math.Clamp((t - 1.8) / 0.4, 0, 1) * 0.6;
      flashFill(all, t < 0.12 ? 0xffffff : t < 1.4 && Math.floor(t * 14) % 2 === 0 ? 0xff5a6a : null);
      p.shadow!.setVisible(true);
      return;
    }
    this.root.scaleY = this.base;
    this.root.alpha = pose.ghost ? 0.55 + Math.sin(pose.time * 18) * 0.12 : 1;
    if (pose.flash > 0.12) flashFill(all, 0xffffff);
    else if (pose.flash > 0) flashFill(all, 0xff6070);
    else if (pose.ghost) {
      for (const img of all) {
        img.setTint(0x9ff4ff);
        img.setTintMode(Phaser.TintModes.MULTIPLY);
      }
    } else flashFill(all, null);
    p.shadow!.setPosition(0, 2).setScale(1 - (-lift / 60), 1);
    p.shadow!.alpha = 1;
  }

  destroy(): void {
    this.root.destroy();
  }
}

// ---- Robots --------------------------------------------------------------------------------------------

export interface Debris {
  img: Img;
  vx: number;
  vy: number;
  vr: number;
  ground: number;
  bounced: boolean;
  t: number;
}

export class RobotRig {
  readonly root: Phaser.GameObjects.Container;
  readonly kind: RobotKind;
  private readonly p: Record<string, Img> = {};
  private facing: 'front' | 'back' | 'side' | null = null;
  dying = false;
  deathT = 0;
  base = 1;
  debris: Debris[] = [];
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, kind: RobotKind) {
    this.scene = scene;
    this.kind = kind;
    this.root = scene.add.container(0, 0);
    const k = (s: string) => `r_${kind}_${s}`;
    const add = (name: string, key: string) => {
      this.p[name] = part(scene, key);
    };
    add('shadow', k('shadow'));
    switch (kind) {
      case 'walker':
        add('legL', k('leg'));
        add('legR', k('leg'));
        add('legBack', k('leg_dark'));
        add('armL', k('arm'));
        add('armR', k('arm'));
        for (const f of ['front', 'back', 'side']) add(`body_${f}`, k(`body_${f}`));
        break;
      case 'laser':
        add('base_front', k('base_front'));
        add('base_side', k('base_side'));
        for (const f of ['front', 'back', 'side']) add(`turret_${f}`, k(`turret_${f}`));
        add('charge', k('charge'));
        this.p.charge!.setBlendMode(Phaser.BlendModes.ADD);
        break;
      case 'hunter':
        for (let i = 0; i < 4; i++) add(`leg${i}`, k('leg'));
        for (const f of ['front', 'back', 'side']) add(`body_${f}`, k(`body_${f}`));
        add('eyes', k('eyes_red'));
        break;
      case 'charger':
        add('flame', k('flame'));
        this.p.flame!.setBlendMode(Phaser.BlendModes.ADD);
        for (const f of ['front', 'back', 'side']) add(`body_${f}`, k(`body_${f}`));
        break;
      case 'phantom':
        for (let i = 0; i < 3; i++) add(`t${i}`, k('tendril'));
        for (const f of ['front', 'back', 'side']) add(`dome_${f}`, k(`dome_${f}`));
        break;
      case 'splitter':
      case 'mini':
        add('legL', k('leg'));
        add('legR', k('leg'));
        for (const f of ['front', 'back', 'side']) add(`body_${f}`, k(`body_${f}`));
        break;
    }
    this.root.add(Object.values(this.p));
  }

  private body(f: string): Img | undefined {
    return this.p[`body_${f}`] ?? this.p[`turret_${f}`] ?? this.p[`dome_${f}`];
  }

  private arrange(f: 'front' | 'back' | 'side'): void {
    if (this.facing === f) return;
    this.facing = f;
    const p = this.p;
    for (const [name, img] of Object.entries(p)) {
      if (name.startsWith('body_') || name.startsWith('turret_') || name.startsWith('dome_') || name.startsWith('base_')) img.setVisible(false);
    }
    this.body(f)?.setVisible(true);
    if (this.kind === 'laser') {
      (f === 'side' ? p.base_side! : p.base_front!).setVisible(true);
      this.root.bringToTop(f === 'side' ? p.base_side! : p.base_front!);
      this.root.bringToTop(this.body(f)!);
      this.root.bringToTop(p.charge!);
    } else {
      this.root.bringToTop(this.body(f)!);
      if (p.eyes) this.root.bringToTop(p.eyes);
      if (this.kind === 'walker') {
        p.legBack!.setVisible(f === 'side');
        if (f === 'back') {
          this.root.sendToBack(p.armL!);
          this.root.sendToBack(p.armR!);
        } else {
          this.root.bringToTop(p.armL!);
          this.root.bringToTop(p.armR!);
        }
        this.root.sendToBack(p.legBack!);
      }
      if (this.kind === 'charger') {
        if (f === 'front') this.root.sendToBack(p.flame!);
        else this.root.bringToTop(p.flame!);
      }
    }
    this.root.sendToBack(p.shadow!);
  }

  update(r: Robot, time: number, inBrick: boolean, playerDir: { x: number; y: number }): void {
    if (this.dying) return;
    const p = this.p;
    const f = facingOf(r.dir);
    this.arrange(f);
    this.root.scaleX = (f === 'side' && r.dir === 3 ? -1 : 1) * this.base;
    this.root.scaleY = this.base;
    const a = r.anim;
    const walking = r.state === 'walk' && r.awake && (Math.abs(r.x - r.tx) + Math.abs(r.y - r.ty) > 1e-3);
    const ph = a * Math.PI * 2 * (r.kind === 'mini' ? 3 : r.kind === 'hunter' && r.alert > 0 ? 3.2 : 1.8);
    const sw = walking ? Math.sin(ph) : 0;
    const attack = r.state === 'attack' ? 1 - r.timer / 0.4 : 0;
    const strike = attack > 0.6 ? 1 : attack / 0.6;
    const lunge = r.state === 'attack' ? Math.sin(attack * Math.PI) * 8 : 0;
    const lx = playerDir.x * lunge;
    const ly = playerDir.y * lunge * 0.6;
    const imgs = Object.values(p);
    for (const img of imgs) {
      img.rotation = 0;
      img.setScale(1);
    }
    let bodyY: number;
    switch (this.kind) {
      case 'walker': {
        const b = this.body(f)!;
        bodyY = walking ? -Math.abs(Math.cos(ph)) * 4 : Math.sin(time * 3 + r.id) * 1;
        b.setPosition(lx, -18 + bodyY + ly);
        if (f === 'side') {
          p.legL!.setPosition(4, -22).setRotation(sw * 0.6);
          p.legBack!.setPosition(-6, -22).setRotation(-sw * 0.6);
          p.legR!.setVisible(false);
          p.armL!.setVisible(true).setPosition(6 + lx, -52 + bodyY).setRotation(-sw * 0.5 - strike * 1.6);
          p.armR!.setVisible(false);
        } else {
          p.legR!.setVisible(true);
          p.legL!.setPosition(-13, -22 - Math.max(0, sw) * 5);
          p.legR!.setPosition(13, -22 - Math.max(0, -sw) * 5);
          p.armR!.setVisible(true);
          p.armL!.setPosition(-33 + lx, -52 + bodyY + ly).setRotation(0.25 + sw * 0.3 - strike * (f === 'front' ? -0.9 : 0.9));
          p.armR!.setPosition(33 + lx, -52 + bodyY + ly).setRotation(-0.25 - sw * 0.3 + strike * (f === 'front' ? -0.9 : 0.9));
        }
        break;
      }
      case 'laser': {
        const charging = r.state === 'charge' ? 1 - r.timer / 0.8 : 0;
        const firing = r.state === 'fire';
        const shake = charging > 0 ? (Math.random() - 0.5) * 3 * charging : 0;
        const base = f === 'side' ? p.base_side! : p.base_front!;
        base.setPosition(0, 0);
        const t = this.body(f)!;
        t.setPosition(shake + lx, -18 + Math.sin(time * 4 + r.id) * 1.5 + ly - (firing ? -3 : 0));
        const lensX = f === 'side' ? 22 : 0;
        const lensY = -18 - 56 * 0.95 + 56 * 0.6;
        p.charge!.setVisible(charging > 0 || firing).setPosition(lensX + shake, lensY + (f === 'back' ? -6 : 0));
        p.charge!.setScale(firing ? 1.6 : 0.3 + charging * 1.1).setAlpha(firing ? 1 : 0.5 + charging * 0.5);
        if (f === 'back') p.charge!.setVisible(false);
        break;
      }
      case 'hunter': {
        const b = this.body(f)!;
        bodyY = walking ? -Math.abs(Math.cos(ph)) * 3 : Math.sin(time * 4 + r.id) * 1;
        b.setPosition(lx, -12 + bodyY + ly);
        const spots = f === 'side' ? [[-20, -16], [-8, -14], [8, -14], [20, -16]] : [[-26, -18], [-14, -12], [14, -12], [26, -18]];
        for (let i = 0; i < 4; i++) {
          const leg = p[`leg${i}`]!;
          const s = i % 2 ? 1 : -1;
          leg.setPosition(spots[i]![0]!, spots[i]![1]!);
          leg.rotation = (f === 'side' ? 0.5 * (i < 2 ? 1 : -1) : (i < 2 ? 0.6 : -0.6)) + sw * 0.5 * s;
          this.root.sendToBack(leg);
        }
        this.root.sendToBack(p.shadow!);
        p.eyes!.setVisible(r.alert > 0 && f === 'front').setPosition(lx, -12 + bodyY + ly);
        break;
      }
      case 'charger': {
        const b = this.body(f)!;
        const rev = r.state === 'rev';
        const dash = r.state === 'dash';
        const stun = r.state === 'stun';
        const shake = rev ? (Math.random() - 0.5) * 5 : 0;
        bodyY = walking ? Math.sin(ph * 2) * 1.2 : 0;
        b.setPosition(shake + lx, bodyY + ly);
        b.rotation = dash ? (r.dir === 3 ? -0.12 : 0.12) * (f === 'side' ? 1 : 0) : stun ? Math.sin(time * 20) * 0.08 : 0;
        p.flame!.setVisible(rev || dash);
        const fx = f === 'side' ? -40 : 0;
        p.flame!.setPosition(fx, f === 'back' ? -50 : -28).setScale((rev ? 0.8 : 1.4) + Math.random() * 0.4);
        break;
      }
      case 'phantom': {
        const b = this.body(f)!;
        const fl = Math.sin(time * 2.6 + r.id) * 5;
        b.setPosition(lx, -26 + fl + ly);
        for (let i = 0; i < 3; i++) {
          const t = p[`t${i}`]!;
          t.setPosition((i - 1) * 16 + lx, -32 + fl + ly);
          t.rotation = Math.sin(time * 5 + i * 1.7) * 0.35;
          this.root.sendToBack(t);
        }
        this.root.sendToBack(p.shadow!);
        p.shadow!.setScale(0.8 - fl * 0.02, 0.8);
        break;
      }
      case 'splitter':
      case 'mini': {
        const b = this.body(f)!;
        const jig = Math.sin(time * (this.kind === 'mini' ? 14 : 8) + r.id);
        b.setPosition(lx, -12 + ly - (walking ? Math.abs(Math.sin(ph)) * 4 : 0));
        b.setScale(1 + jig * 0.04, 1 - jig * 0.04);
        const s = this.kind === 'mini' ? 0.6 : 1;
        p.legL!.setPosition(-12 * s, -14 * s - Math.max(0, sw) * 4);
        p.legR!.setPosition(12 * s, -14 * s - Math.max(0, -sw) * 4);
        this.root.sendToBack(p.legL!);
        this.root.sendToBack(p.legR!);
        this.root.sendToBack(p.shadow!);
        break;
      }
    }
    p.shadow!.setPosition(0, 2);
    // Flash on hit, slime tint, brick phasing alpha.
    if (r.flash > 0.08) flashFill(imgs, 0xffffff);
    else if (r.flash > 0) flashFill(imgs, 0xff5050);
    else if (r.slowed > 0) {
      for (const img of imgs) {
        img.setTint(0xfff27a);
        img.setTintMode(Phaser.TintModes.MULTIPLY);
      }
    } else flashFill(imgs, null);
    if (this.kind === 'phantom') this.root.alpha = inBrick ? 0.28 : 0.82;
    else this.root.alpha = 1;
    if (this.kind === 'charger' && r.state === 'stun') this.root.alpha = 0.75 + Math.sin(time * 30) * 0.25;
  }

  /** Begin the break-apart animation (sparks are spawned by the caller). */
  startDeath(): void {
    if (this.dying) return;
    this.dying = true;
    this.deathT = 0;
  }

  /** Returns false when finished. */
  updateDeath(dt: number, onPop: () => void): boolean {
    this.deathT += dt;
    const t = this.deathT;
    const imgs = Object.values(this.p).filter((i) => i.visible);
    if (t < 0.32) {
      // Malfunction: shake, flash, wobble.
      this.root.x += (Math.random() - 0.5) * 6;
      flashFill(imgs, Math.floor(t * 30) % 2 ? 0xffffff : 0xff4040);
      for (const i of imgs) i.rotation = (Math.random() - 0.5) * 0.25;
      return true;
    }
    if (!this.debris.length) {
      onPop();
      flashFill(imgs, null);
      // Parts fly apart: each visible part becomes debris in world space.
      for (const img of imgs) {
        if (img === this.p.shadow) {
          img.setVisible(false);
          continue;
        }
        const m = img.getWorldTransformMatrix();
        this.root.remove(img);
        this.scene.add.existing(img);
        img.setPosition(m.tx, m.ty);
        img.setScale(Math.abs(m.scaleX), m.scaleY);
        img.setDepth(this.root.depth + 1);
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const sp = 160 + Math.random() * 220;
        this.debris.push({
          img, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, vr: (Math.random() - 0.5) * 14,
          ground: this.root.y + (Math.random() - 0.3) * 30, bounced: false, t: 0,
        });
        img.setTint(0x8890a8);
        img.setTintMode(Phaser.TintModes.MULTIPLY);
      }
      this.root.setVisible(false);
    }
    let alive = false;
    for (const d of this.debris) {
      d.t += dt;
      d.vy += 900 * dt;
      d.img.x += d.vx * dt;
      d.img.y += d.vy * dt;
      d.img.rotation += d.vr * dt;
      if (d.img.y > d.ground && d.vy > 0) {
        d.img.y = d.ground;
        if (!d.bounced) {
          d.bounced = true;
          d.vy *= -0.35;
          d.vx *= 0.5;
          d.vr *= 0.4;
        } else {
          d.vy = 0;
          d.vx *= 0.85;
          d.vr *= 0.8;
        }
      }
      const fade = Phaser.Math.Clamp((d.t - 0.7) / 0.5, 0, 1);
      d.img.alpha = 1 - fade;
      d.img.setScale(d.img.scaleX * (1 - dt * 0.2), d.img.scaleY * (1 - dt * 0.2));
      if (fade < 1) alive = true;
    }
    return alive;
  }

  destroy(): void {
    for (const d of this.debris) d.img.destroy();
    this.root.destroy();
  }
}

// ---- Boss ------------------------------------------------------------------------------------------------

export class BossRig {
  readonly root: Phaser.GameObjects.Container;
  private readonly body: Img;
  private readonly shadow: Img;
  private readonly extra: Img[] = [];
  private readonly kind: BossState['kind'];

  constructor(scene: Phaser.Scene, b: BossState) {
    this.kind = b.kind;
    this.root = scene.add.container(0, 0);
    this.shadow = scene.add.image(0, 0, 'shadow_blob').setScale(2.6, 2.2);
    this.body = part(scene, `b_${b.kind}`);
    this.root.add([this.shadow, this.body]);
    const ek = bossExtraKey(b.kind);
    if (ek) {
      const n = b.kind === 'flicker' ? 4 : b.kind === 'meteor' ? 5 : 1;
      for (let i = 0; i < n; i++) {
        const img = part(scene, ek);
        if (b.kind === 'inferno' || b.kind === 'weaver') img.setBlendMode(Phaser.BlendModes.ADD);
        this.extra.push(img);
        this.root.add(img);
        if (b.kind === 'weaver' || b.kind === 'inferno') this.root.sendToBack(img);
      }
      this.root.sendToBack(this.shadow);
    }
  }

  update(b: BossState, time: number): void {
    const hover = Math.sin(time * 1.8) * 8;
    const lift = -46;
    this.body.setPosition(0, lift + hover);
    const breathe = 1 + Math.sin(time * 3) * 0.015;
    this.body.setScale(breathe, 2 - breathe);
    const casting = b.action === 'cast' || b.action === 'aimed' || b.action === 'dashAim';
    if (b.action === 'dashAim') this.body.x = (Math.random() - 0.5) * 6;
    if (b.action === 'dash') this.body.rotation = b.dashDir === 3 ? -0.15 : b.dashDir === 1 ? 0.15 : 0;
    else this.body.rotation = Math.sin(time * 1.3) * 0.03;
    this.shadow.setPosition(0, 6).setScale(2.6 - hover * 0.01, 2.2);
    this.extra.forEach((e, i) => {
      switch (this.kind) {
        case 'weaver':
          e.setPosition(0, lift + hover + 20).setRotation(time * 0.8).setScale(1, 0.7 + Math.sin(time * 2) * 0.1);
          break;
        case 'inferno':
          e.setPosition(0, lift + hover - 120).setRotation(time * 0.6).setOrigin(0.5, 0.5).setY(lift + hover - 125 + 0);
          e.setPosition(0, lift + hover - 237 * 0.5 + 0);
          break;
        case 'flicker': {
          const a = time * 1.6 + (i / this.extra.length) * Math.PI * 2;
          e.setPosition(Math.cos(a) * 120, lift + hover - 110 + Math.sin(a) * 40).setRotation(a);
          e.setAlpha(0.6 + Math.sin(time * 9 + i) * 0.4);
          break;
        }
        case 'meteor': {
          const a = time * 1.1 + (i / this.extra.length) * Math.PI * 2;
          e.setPosition(Math.cos(a) * 110, lift + hover - 200 + Math.sin(a) * 26).setRotation(a * 2);
          break;
        }
        default:
          break;
      }
    });
    const imgs = [this.body, ...this.extra];
    if (b.flash > 0) flashFill(imgs, 0xffffff);
    else if (b.enraged && Math.floor(time * 4) % 2 === 0) {
      for (const i of imgs) {
        i.setTint(0xff9a9a);
        i.setTintMode(Phaser.TintModes.MULTIPLY);
      }
    } else flashFill(imgs, null);
    this.root.alpha = !b.visible ? 0 : b.action === 'phase' ? 0.35 + Math.sin(time * 20) * 0.15 : b.action === 'tpOut' ? b.timer / 0.5 : b.action === 'tpIn' ? 1 - b.timer / 0.5 : 1;
    if (casting && b.action !== 'dashAim') this.body.setScale(breathe * 1.04, (2 - breathe) * 1.04);
  }

  destroy(): void {
    this.root.destroy();
  }
}
