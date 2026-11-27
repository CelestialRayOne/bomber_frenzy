// Controls & settings overlay: rebind keys, volumes, joystick size, screen shake, reset progress.
import Phaser from 'phaser';
import { defaultKeys, defaultProgress } from '../../core/progress';
import { CSS, UI } from '../config';
import { ACTIONS, ACTION_NAMES, type Action, keyLabel } from '../input';
import { ctx } from '../services';
import { bar, button, dimmer, drawPanel, text } from '../ui';

export class ControlsScene extends Phaser.Scene {
  static readonly KEY = 'Controls';
  private returnTo = 'Title';
  private listening: { action: Action; slot: number } | null = null;
  private confirmReset = false;

  constructor() {
    super(ControlsScene.KEY);
  }

  init(data: { returnTo?: string; listening?: { action: Action; slot: number } }): void {
    this.returnTo = data.returnTo ?? 'Title';
    this.listening = data.listening ?? null;
    this.confirmReset = false;
  }

  create(): void {
    this.draw();
    const kd = (e: KeyboardEvent) => {
      if (!this.listening) {
        if (e.code === 'Escape') this.close();
        return;
      }
      e.preventDefault();
      const c = ctx();
      const keys = c.progress.settings.keys;
      const { action, slot } = this.listening;
      if (e.code !== 'Escape') {
        // A key belongs to one action only.
        for (const a of ACTIONS) keys[a] = (keys[a] ?? []).filter((k) => k !== e.code);
        const list = [...(keys[action] ?? [])];
        list[slot] = e.code;
        keys[action] = list.filter(Boolean).slice(0, 2);
        c.commit();
      }
      this.listening = null;
      this.scene.restart({ returnTo: this.returnTo });
    };
    window.addEventListener('keydown', kd);
    this.events.once('shutdown', () => window.removeEventListener('keydown', kd));
  }

  private close(): void {
    ctx().commit();
    this.scene.stop();
  }

  private draw(): void {
    const c = ctx();
    const s = c.progress.settings;
    const { width, height } = this.scale;
    dimmer(this, 0.8);
    const pw = Math.min(900, width - 30);
    const ph = Math.min(600, height - 20);
    const px = (width - pw) / 2;
    const py = (height - ph) / 2;
    const g = this.add.graphics();
    drawPanel(g, px, py, pw, ph, UI.cyan, 22);
    // Short screens (phone landscape) get tighter spacing so everything fits without scrolling.
    const compact = height < 560;
    text(this, width / 2, py + (compact ? 28 : 34), 'CONTROLS & SETTINGS', compact ? 24 : 30, CSS.ink, { title: true }).setOrigin(0.5);
    // Keyboard bindings (left column).
    const lx = px + 30;
    const colTop = py + (compact ? 58 : 80);
    let y = colTop;
    text(this, lx, y, 'KEYBOARD (click a key to rebind)', compact ? 14 : 16, CSS.cyan);
    y += compact ? 24 : 30;
    const rowH = Math.min(46, (ph - (compact ? 140 : 200)) / ACTIONS.length);
    for (const a of ACTIONS) {
      text(this, lx, y + rowH / 2, ACTION_NAMES[a], compact ? 15 : 17, CSS.ink).setOrigin(0, 0.5);
      for (let slot = 0; slot < 2; slot++) {
        const code = s.keys[a]?.[slot];
        const isL = this.listening?.action === a && this.listening.slot === slot;
        const b = button(this, lx + 240 + slot * 110, y + rowH / 2, 100, rowH - 8, isL ? '...' : code ? keyLabel(code) : '—', () => {
          this.scene.restart({ returnTo: this.returnTo, listening: { action: a, slot } });
        }, { size: compact ? 14 : 16, accent: isL ? UI.gold : UI.edge });
        void b;
      }
      y += rowH;
    }
    // Keep listening state across the restart.
    if (this.listening) text(this, lx, py + ph - (compact ? 52 : 60), `Press a key for "${ACTION_NAMES[this.listening.action]}" (Esc to cancel)`, 16, CSS.gold);
    button(this, lx + 120, py + ph - (compact ? 28 : 30), 220, compact ? 36 : 40, 'RESET KEYS', () => {
      s.keys = defaultKeys();
      c.commit();
      this.scene.restart({ returnTo: this.returnTo });
    }, { size: 15 });

    // Right column: touch + audio + misc.
    const rx = px + pw / 2 + 30;
    const colW = pw / 2 - 60;
    y = colTop;
    text(this, rx, y, 'TOUCH', compact ? 14 : 16, CSS.cyan);
    y += compact ? 20 : 26;
    if (compact) text(this, rx, y, 'Drag the left half to move. Buttons on the right.', 13, CSS.dim, { style: { wordWrap: { width: colW } } });
    else text(this, rx, y, 'Drag anywhere on the left half to move.\nBomb and special buttons are on the right.', 15, CSS.dim);
    y += compact ? 24 : 56;
    y = this.slider(rx, y, colW, 'Joystick size', (s.stick - 0.6) / 1.0, (v) => {
      s.stick = 0.6 + v * 1.0;
    });
    text(this, rx, y + 4, 'AUDIO', compact ? 14 : 16, CSS.cyan);
    y += compact ? 24 : 30;
    // Compact: the two volume sliders share one row.
    const half = (colW - 16) / 2;
    const afterSfx = this.slider(rx, y, compact ? half : colW, 'Sound effects', s.sfx, (v) => {
      s.sfx = v;
      c.applyVolumes();
    }, () => c.sfx('explode'));
    y = this.slider(compact ? rx + half + 16 : rx, compact ? y : afterSfx, compact ? half : colW, 'Music', s.music, (v) => {
      s.music = v;
      c.applyVolumes();
    });
    // Compact: screen shake and reset progress share one row.
    const bw = compact ? (colW - 12) / 2 : 220;
    const bh = compact ? 38 : 42;
    const shakeLabel = () => `${compact ? 'SHAKE' : 'SCREEN SHAKE'}: ${s.shake ? 'ON' : 'OFF'}`;
    const shake = button(this, rx + bw / 2, y + 20, bw, bh, shakeLabel(), () => {
      s.shake = !s.shake;
      c.commit();
      shake.setText(shakeLabel());
    }, { size: compact ? 13 : 15 });
    const resetX = compact ? rx + bw + 12 + bw / 2 : rx + 110;
    const resetY = compact ? y + 20 : y + 80;
    if (this.returnTo === 'Title') {
      const reset = button(this, resetX, resetY, bw, bh, this.confirmReset ? 'TAP AGAIN TO ERASE' : 'RESET PROGRESS', () => {
        if (!this.confirmReset) {
          this.confirmReset = true;
          reset.setText('TAP AGAIN TO ERASE');
          reset.setAccent(UI.red);
          return;
        }
        const keys = s.keys;
        c.progress = defaultProgress();
        c.progress.settings.keys = keys;
        c.commit();
        this.confirmReset = false;
        reset.setText('PROGRESS ERASED');
      }, { size: compact ? 13 : 15, accent: UI.red });
    }
    button(this, px + pw - 110, py + ph - (compact ? 28 : 34), 180, compact ? 40 : 46, 'DONE', () => this.close(), { accent: UI.lime });
  }

  private slider(x: number, y: number, w: number, label: string, v0: number, set: (v: number) => void, onRelease?: () => void): number {
    const c = ctx();
    text(this, x, y, label, 15, CSS.ink);
    const g = this.add.graphics();
    let v = Math.max(0, Math.min(1, v0));
    const bw = w - 20;
    const by = y + 30;
    const draw = () => {
      g.clear();
      bar(g, x, by, bw, 10, v, UI.cyan);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(x + bw * v, by + 5, 11);
      g.lineStyle(3, UI.cyan, 1);
      g.strokeCircle(x + bw * v, by + 5, 11);
    };
    draw();
    const z = this.add.zone(x + bw / 2, by + 5, bw + 30, 36).setInteractive({ useHandCursor: true, draggable: false });
    let drag = false;
    const apply = (px: number) => {
      v = Phaser.Math.Clamp((px - x) / bw, 0, 1);
      set(v);
      draw();
    };
    z.on('pointerdown', (p: Phaser.Input.Pointer) => {
      drag = true;
      apply(p.x);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (drag && p.isDown) apply(p.x);
    });
    this.input.on('pointerup', () => {
      if (drag) {
        drag = false;
        c.commit();
        onRelease?.();
      }
    });
    return by + 34;
  }
}
