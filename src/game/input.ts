// Player input: rebindable keyboard (KeyboardEvent.code) plus touch (joystick and buttons fed by the HUD).
// Two directions on different axes move diagonally; otherwise the most recently pressed direction wins; presses between fixed steps are queued so none are lost.
import type { Dir } from '../core/types';
import type { Input } from '../core/world';

export type Action = 'up' | 'down' | 'left' | 'right' | 'bomb' | 'special' | 'ability' | 'pause';
export const ACTIONS: readonly Action[] = ['up', 'down', 'left', 'right', 'bomb', 'special', 'ability', 'pause'];
export const ACTION_NAMES: Readonly<Record<Action, string>> = {
  up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', bomb: 'Lay bomb', special: 'Bomb special / detonate',
  ability: 'Movement ability', pause: 'Pause',
};

const DIR_OF: Partial<Record<Action, Dir>> = { up: 0, right: 1, down: 2, left: 3 };

export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Escape: 'Esc', Enter: 'Enter',
    ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', AltRight: 'R-Alt',
    Tab: 'Tab', Backspace: 'Bksp', Slash: '/', Period: '.', Comma: ',', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']',
    Numpad0: 'Num0', Numpad1: 'Num1', Numpad2: 'Num2', Numpad3: 'Num3', Numpad4: 'Num4', Numpad5: 'Num5', Numpad6: 'Num6', Numpad7: 'Num7', Numpad8: 'Num8', Numpad9: 'Num9',
  };
  return map[code] ?? code;
}

export class PlayerInput {
  private keys: Record<string, string[]>;
  private held: Dir[] = [];
  private down = new Set<string>();
  touchDir: Dir | null = null;
  /** Touch joystick vector, 8-way (-1..1 per axis), set with touchDir. */
  touchVec: { x: number; y: number } | null = null;
  private bombQ = 0;
  private specialQ = 0;
  private abilityQ = 0;
  private specialHeldKey = false;
  specialHeldTouch = false;
  private bombHeldKey = false;
  bombHeldTouch = false;
  onPause: (() => void) | null = null;
  enabled = true;
  private readonly kd = (e: KeyboardEvent) => this.keyDown(e);
  private readonly ku = (e: KeyboardEvent) => this.keyUp(e);
  private readonly blur = () => this.clear();

  constructor(keys: Record<string, string[]>) {
    this.keys = keys;
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
    window.addEventListener('blur', this.blur);
  }

  setKeys(keys: Record<string, string[]>): void {
    this.keys = keys;
    this.clear();
  }

  private actionOf(code: string): Action | null {
    for (const a of ACTIONS) if (this.keys[a]?.includes(code)) return a;
    return null;
  }

  private keyDown(e: KeyboardEvent): void {
    const a = this.actionOf(e.code);
    if (!a) return;
    e.preventDefault();
    if (this.down.has(e.code)) return; // auto-repeat
    this.down.add(e.code);
    if (a === 'pause') {
      this.onPause?.();
      return;
    }
    if (!this.enabled) return;
    const d = DIR_OF[a];
    if (d !== undefined) {
      this.held = this.held.filter((x) => x !== d);
      this.held.push(d);
    } else if (a === 'bomb') {
      this.bombQ++;
      this.bombHeldKey = true;
    }
    else if (a === 'special') {
      this.specialQ++;
      this.specialHeldKey = true;
    } else if (a === 'ability') this.abilityQ++;
  }

  private keyUp(e: KeyboardEvent): void {
    this.down.delete(e.code);
    const a = this.actionOf(e.code);
    if (!a) return;
    const d = DIR_OF[a];
    if (d !== undefined) {
      // Only release if no other key bound to the same direction is still held.
      const still = (this.keys[a] ?? []).some((k) => this.down.has(k));
      if (!still) this.held = this.held.filter((x) => x !== d);
    } else if (a === 'special') {
      this.specialHeldKey = (this.keys.special ?? []).some((k) => this.down.has(k));
    } else if (a === 'bomb') {
      this.bombHeldKey = (this.keys.bomb ?? []).some((k) => this.down.has(k));
    }
  }

  pressBomb(): void {
    if (this.enabled) this.bombQ++;
  }
  pressSpecial(): void {
    if (this.enabled) this.specialQ++;
  }
  pressAbility(): void {
    if (this.enabled) this.abilityQ++;
  }

  clear(): void {
    this.held = [];
    this.down.clear();
    this.touchDir = null;
    this.touchVec = null;
    this.bombQ = 0;
    this.specialQ = 0;
    this.abilityQ = 0;
    this.specialHeldKey = false;
    this.specialHeldTouch = false;
    this.bombHeldKey = false;
    this.bombHeldTouch = false;
  }

  /** One fixed step's input. Queued presses are released one per step. */
  consume(): Input {
    const dir = this.touchDir ?? (this.held.length ? (this.held[this.held.length - 1] as Dir) : null);
    // Two held directions on different axes = diagonal; on the same axis the latest press wins.
    let mx = 0;
    let my = 0;
    for (const d of this.held) {
      if (d === 1 || d === 3) mx = d === 1 ? 1 : -1;
      else my = d === 2 ? 1 : -1;
    }
    if (this.touchDir !== null) {
      mx = this.touchVec?.x ?? 0;
      my = this.touchVec?.y ?? 0;
    }
    const on = this.enabled && dir !== null;
    const out: Input = {
      dir: this.enabled ? dir : null,
      mx: on ? mx : 0,
      my: on ? my : 0,
      bomb: this.bombQ > 0,
      bombHeld: this.enabled && (this.bombHeldKey || this.bombHeldTouch),
      specialDown: this.specialQ > 0,
      specialHeld: this.specialHeldKey || this.specialHeldTouch,
      specialUp: false,
      ability: this.abilityQ > 0,
    };
    if (this.bombQ > 0) this.bombQ--;
    if (this.specialQ > 0) this.specialQ--;
    if (this.abilityQ > 0) this.abilityQ--;
    return out;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.kd);
    window.removeEventListener('keyup', this.ku);
    window.removeEventListener('blur', this.blur);
  }
}
