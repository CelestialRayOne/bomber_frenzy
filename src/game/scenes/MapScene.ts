// Level map: 150 levels in pages of 25, boss nodes highlighted, special types colour-coded.
import Phaser from 'phaser';
import { levelInfo } from '../../core/levels';
import { LEVEL_COUNT, type LevelType } from '../../core/types';
import { toInt } from '../art/paint';
import { THEMES } from '../art/themes';
import { CSS, LEVEL_JUMP, UI } from '../config';
import { ctx } from '../services';
import { TYPE_NAMES } from '../strings';
import { button, chamferFill, chamferStroke, drawPanel, formatGold, menuBackdrop, text } from '../ui';

const PER_PAGE = 25;

export class MapScene extends Phaser.Scene {
  static readonly KEY = 'Map';
  private page = 0;

  constructor() {
    super(MapScene.KEY);
  }

  init(data: { page?: number }): void {
    const unlocked = ctx().progress.unlocked;
    this.page = data.page ?? Math.floor((Math.min(LEVEL_COUNT, unlocked) - 1) / PER_PAGE);
  }

  create(): void {
    ctx().music('musicMenu');
    const rebuild = () => this.scene.restart({ page: this.page });
    this.scale.on('resize', rebuild);
    this.events.once('shutdown', () => this.scale.off('resize', rebuild));
    this.draw();
  }

  private draw(): void {
    const c = ctx();
    const p = c.progress;
    const { width, height } = this.scale;
    // Short screens (phone landscape): tighter header and pager so the nodes keep room for their labels.
    const compact = height < 560;
    menuBackdrop(this);
    const titleY = compact ? 30 : 40;
    text(this, width / 2, titleY, 'LEVEL MAP', compact ? 32 : 40, CSS.ink, { title: true }).setOrigin(0.5);
    button(this, 70, titleY, 110, compact ? 42 : 46, 'BACK', () => this.scene.start('Title'), { icon: 'icon_back', iconScale: 0.5 });
    button(this, width - 90, titleY, 150, compact ? 42 : 46, 'GEAR SHOP', () => this.scene.start('Workshop', { next: p.unlocked }), { accent: UI.gold });
    if (compact) text(this, width - 170, titleY, `Gold: ${formatGold(p.gold)}`, 16, CSS.gold).setOrigin(1, 0.5);
    else text(this, width - 170, 76, `Gold: ${formatGold(p.gold)}`, 18, CSS.gold).setOrigin(1, 0);

    const pages = Math.ceil(LEVEL_COUNT / PER_PAGE);
    const first = this.page * PER_PAGE + 1;
    const cols = 5;
    const rows = 5;
    const areaW = Math.min(width - 160, 900);
    const y0 = compact ? 74 : 110;
    const areaH = height - (compact ? 74 + 62 : 190);
    const cw = areaW / cols;
    const ch = areaH / rows;
    const x0 = (width - areaW) / 2;
    const g = this.add.graphics();
    drawPanel(g, x0 - 16, y0 - 14, areaW + 32, areaH + 28, UI.edge, 20, UI.panel, 0.6);
    const unlockAll = LEVEL_JUMP || c.services.flags.unlockAll || (c.debug && c.services.flags.debug);
    for (let i = 0; i < PER_PAGE; i++) {
      const lv = first + i;
      if (lv > LEVEL_COUNT) break;
      const info = levelInfo(lv);
      const col = i % cols;
      const r = Math.floor(i / cols);
      // Snake order reads like a path.
      const cx = x0 + (r % 2 ? cols - 1 - col : col) * cw + cw / 2;
      const cy = y0 + r * ch + ch / 2;
      const open = lv <= p.unlocked || unlockAll;
      const done = p.cleared.includes(lv);
      const boss = !!info.boss;
      const accent = boss ? UI.red : info.type !== 'regular' ? toInt(THEMES[info.type as LevelType].wallAccent) : UI.cyan;
      const nw = Math.min(cw - 18, boss ? 150 : 130);
      const nh = Math.min(ch - 16, 74);
      const node = this.add.graphics();
      node.fillStyle(0x000000, 0.45);
      chamferFill(node, cx - nw / 2 + 3, cy - nh / 2 + 5, nw, nh, 12);
      node.fillStyle(open ? (boss ? 0x3a0a18 : UI.panel2) : 0x0d1226, 1);
      chamferFill(node, cx - nw / 2, cy - nh / 2, nw, nh, 12);
      node.lineStyle(lv === p.unlocked ? 4 : 2.5, open ? accent : UI.mute, open ? 1 : 0.5);
      chamferStroke(node, cx - nw / 2, cy - nh / 2, nw, nh, 12);
      if (lv === p.unlocked && !done) this.tweens.add({ targets: node, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
      const sub = boss ? 'BOSS' : info.type === 'regular' ? '' : TYPE_NAMES[info.type].replace(' Level', '').toUpperCase();
      const small = nh < 56;
      const numY = sub ? cy - (small ? 6 : 8) : cy;
      text(this, cx, numY, `${lv}`, small ? 20 : 28, open ? CSS.ink : CSS.mute, { title: true }).setOrigin(0.5);
      if (sub) text(this, cx, cy + (small ? 11 : 20), sub, small ? 10 : 13, open ? CSS.dim : CSS.mute).setOrigin(0.5);
      if (done) this.add.image(cx + nw / 2 - 14, cy - nh / 2 + 14, 'icon_check').setScale(0.42);
      // Hidden upgrade already found on this level (owner).
      if (p.found.includes(lv)) this.add.image(cx + nw / 2 - 14, cy + nh / 2 - 14, 'icon_upgradeGot').setScale(0.36);
      if (!open) this.add.image(cx + nw / 2 - 14, cy - nh / 2 + 14, 'icon_lock').setScale(0.38);
      if (boss) this.add.image(cx - nw / 2 + 16, cy - nh / 2 + 14, 'icon_boss').setScale(0.4);
      if (open) {
        const z = this.add.zone(cx, cy, nw, nh).setInteractive({ useHandCursor: true });
        z.on('pointerup', () => {
          c.sfx('uiClick');
          this.scene.start('Play', { level: lv });
        });
      }
    }
    const py = height - (compact ? 28 : 44);
    const ph = compact ? 40 : 46;
    const prev = button(this, width / 2 - 170, py, 120, ph, '◀ PREV', () => this.scene.restart({ page: this.page - 1 }));
    const nextB = button(this, width / 2 + 170, py, 120, ph, 'NEXT ▶', () => this.scene.restart({ page: this.page + 1 }));
    prev.setEnabled(this.page > 0);
    nextB.setEnabled(this.page < pages - 1);
    text(this, width / 2, py, `${first}–${Math.min(LEVEL_COUNT, first + PER_PAGE - 1)}`, 22, CSS.dim).setOrigin(0.5);
    const kd = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' && this.page < pages - 1) this.scene.restart({ page: this.page + 1 });
      if (e.code === 'ArrowLeft' && this.page > 0) this.scene.restart({ page: this.page - 1 });
      if (e.code === 'Escape') this.scene.start('Title');
    };
    window.addEventListener('keydown', kd);
    this.events.once('shutdown', () => window.removeEventListener('keydown', kd));
  }
}
