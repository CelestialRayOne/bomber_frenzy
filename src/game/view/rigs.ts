// Animated rigs: images per body part, posed in code every frame. The cadet and robots live in their own modules;
// this one holds the boss rig and shared helpers.
import Phaser from 'phaser';
import type { BossState } from '../../core/world';
import { ORIGINS } from '../art/textures';
import { bossExtraKey } from '../art/bosses';

type Img = Phaser.GameObjects.Image;

function part(scene: Phaser.Scene, key: string): Img {
  const img = scene.add.image(0, 0, key);
  const o = ORIGINS.get(key);
  if (o) img.setOrigin(o.ox, o.oy);
  return img;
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

export { CadetRig, type CadetPose } from './cadetRig';

export { type Debris, RobotRig } from './robotRig';

// ---- Boss ------------------------------------------------------------------------------------------------

export class BossRig {
  readonly root: Phaser.GameObjects.Container;
  private readonly body: Img;
  private readonly shadow: Img;
  private readonly extra: Img[] = [];
  private readonly kind: BossState['kind'];
  private charge: Phaser.GameObjects.Image | null = null;
  private chargeCore: Phaser.GameObjects.Image | null = null;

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
    const casting = b.action === 'cast' || b.action === 'aimed' || b.action === 'dashAim' || b.action === 'charge';
    this.syncCharge(b, time, lift + hover);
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

  /** Charge-up before a volley (owner: projectiles were hard to see coming): a pulsing orb swelling in front. */
  private syncCharge(b: BossState, time: number, y: number): void {
    if (!this.charge) {
      this.charge = this.root.scene.add.image(0, 0, 'puff').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3fa4);
      this.chargeCore = this.root.scene.add.image(0, 0, 'puff').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffffff);
      this.root.add([this.charge, this.chargeCore]);
    }
    const on = b.action === 'charge';
    const k = on ? Phaser.Math.Clamp(1 - b.timer / 0.65, 0, 1) : 0;
    const pulse = 1 + Math.sin(time * 30) * 0.12;
    if (!this.chargeCore) return;
    this.charge.setVisible(on).setPosition(0, y + 10).setScale((0.6 + k * 2.2) * pulse).setAlpha(0.45 + k * 0.5);
    this.chargeCore.setVisible(on).setPosition(0, y + 10).setScale((0.3 + k * 1.1) * pulse).setAlpha(0.6 + k * 0.4);
    if (on) {
      this.root.bringToTop(this.charge);
      this.root.bringToTop(this.chargeCore);
    }
  }

  destroy(): void {
    this.root.destroy();
  }
}
