// Title: logo, a parade of the cadet chased by robots, and the main menu.
import Phaser from 'phaser';
import type { Dir, RobotKind } from '../../core/types';
import type { Robot } from '../../core/world';
import { CSS, GAME_TITLE, UI } from '../config';
import { ctx } from '../services';
import { button, formatGold, menuBackdrop, text } from '../ui';
import { CadetRig, RobotRig } from '../view/rigs';

export class TitleScene extends Phaser.Scene {
  static readonly KEY = 'Title';

  constructor() {
    super(TitleScene.KEY);
  }

  create(): void {
    const c = ctx();
    c.music('musicMenu');
    const build = () => this.scene.restart();
    this.draw();
    this.scale.on('resize', build);
    this.events.once('shutdown', () => this.scale.off('resize', build));
  }

  private draw(): void {
    const c = ctx();
    const { width, height } = this.scale;
    menuBackdrop(this);
    // Parade along the horizon.
    const groundY = height * 0.9; // on the grid floor, clear of the menu buttons
    const cadet = new CadetRig(this);
    cadet.root.setScale(1.1);
    const kinds: RobotKind[] = ['walker', 'hunter', 'laser', 'charger', 'phantom', 'splitter'];
    const bots = kinds.map((k) => {
      const rig = new RobotRig(this, k);
      rig.root.setScale(0.95);
      return rig;
    });
    const speed = 150;
    // Game clock: coming back to the title continues the parade instead of restarting it.
    const onUpdate = () => {
      const t = this.game.loop.time / 1000;
      const span = width + 900;
      const cx = ((t * speed) % span) - 150;
      cadet.root.setPosition(cx, groundY);
      cadet.update({ dir: 1 as Dir, moving: true, anim: t * 1.4, kick: 0, flash: 0, ghost: false, dead: false, deadT: 0, won: false, wonT: 0, time: t });
      bots.forEach((b, i) => {
        const bx = cx - 150 - i * 115;
        b.root.setPosition(bx, groundY + (i % 2) * 8);
        const fake = { kind: b.kind, x: 0, y: 0, tx: 1, ty: 0, dir: 1, state: 'walk', anim: t + i, awake: true, alert: 1, flash: 0, slowed: 0, timer: 0, id: i } as unknown as Robot;
        b.update(fake, t, false, { x: 1, y: 0 });
      });
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));

    // Logo.
    const title = text(this, width / 2, height * 0.2, GAME_TITLE.toUpperCase(), Math.min(96, width * 0.085), CSS.ink, { title: true }).setOrigin(0.5);
    title.setShadow(0, 6, '#ff3fa4', 0, true, true);
    title.setStroke('#0b0f2a', 14);
    this.tweens.add({ targets: title, scale: 1.04, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    text(this, width / 2, height * 0.2 + Math.min(60, width * 0.05), 'SPACE CADET VS THE ROBOT ARMY', Math.min(22, width * 0.02), CSS.cyan).setOrigin(0.5);

    const p = c.progress;
    const bx = width / 2;
    const by = height * 0.4;
    const bw = Math.min(320, width * 0.4);
    const next = Math.min(p.unlocked, 150);
    button(this, bx, by, bw, 62, p.cleared.length ? `CONTINUE (LEVEL ${next})` : 'START MISSION', () => this.scene.start('Play', { level: next }), { accent: UI.lime, size: 24 });
    button(this, bx, by + 74, bw, 54, 'LEVEL MAP', () => this.scene.start('Map'));
    button(this, bx, by + 140, bw, 54, 'WORKSHOP', () => this.scene.start('Workshop', { next }), { accent: UI.gold });
    button(this, bx, by + 206, bw, 54, 'CONTROLS & SETTINGS', () => {
      this.scene.launch('Controls', { returnTo: TitleScene.KEY });
      this.scene.bringToTop('Controls');
      this.scene.pause();
      this.scene.get('Controls').events.once('shutdown', () => this.scene.resume());
    });
    text(this, 20, height - 34, `Gold: ${formatGold(p.gold)}`, 20, CSS.gold);
    text(this, width - 20, height - 34, 'v0.1', 14, CSS.mute).setOrigin(1, 0);
    const go = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        window.removeEventListener('keydown', go);
        if (this.scene.isActive()) this.scene.start('Play', { level: next });
      }
    };
    window.addEventListener('keydown', go);
    this.events.once('shutdown', () => window.removeEventListener('keydown', go));
  }
}
