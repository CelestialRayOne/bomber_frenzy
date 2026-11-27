// Composition root: platform services, page lifecycle, input hygiene, Phaser boot.
import Phaser from 'phaser';
import { createPlatform, localStorageSaveStore, onVisibilityChange, readSafeArea, webAudio } from './platform';
import { BASE_HEIGHT, BASE_WIDTH, PAGE_BG, parseFlags } from './game/config';
import { BootScene } from './game/scenes/BootScene';
import { ControlsScene } from './game/scenes/ControlsScene';
import { HudScene } from './game/scenes/HudScene';
import { MapScene } from './game/scenes/MapScene';
import { PlayScene } from './game/scenes/PlayScene';
import { TitleScene } from './game/scenes/TitleScene';
import { WorkshopScene } from './game/scenes/WorkshopScene';
import { CadetRig, RobotRig } from './game/view/rigs';
import { ctx, provideServices } from './game/services';

const flags = parseFlags(location.search);
const platform = createPlatform();
const audio = webAudio();
const save = localStorageSaveStore();
let lastTouch = 0;
window.addEventListener('touchstart', () => { lastTouch = Date.now(); }, { capture: true, passive: true });
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const forceTouch = new URLSearchParams(location.search).get('touch') === '1';

platform.loadingStart();
void platform.init().then(() => audio.setHostMuted(platform.isMutedByHost()));
platform.onMuteChange((muted) => audio.setHostMuted(muted));

provideServices({
  platform, audio, save, flags, dev: import.meta.env.DEV, readSafeArea: () => readSafeArea(),
  isTouch: () => forceTouch || coarse || lastTouch > 0 || platform.deviceType() === 'mobile' || platform.deviceType() === 'tablet',
});

// Audio may only start inside a user gesture (iOS).
const unlock = () => audio.unlock();
for (const type of ['pointerdown', 'pointerup', 'mousedown', 'click', 'touchstart', 'touchend', 'keydown']) window.addEventListener(type, unlock, { capture: true });
// Muted whenever the page loses focus (another window, the desktop, the taskbar), back on focus.
window.addEventListener('blur', () => audio.setFocused(false));
window.addEventListener('focus', () => audio.setFocused(document.hasFocus()));
audio.setFocused(document.hasFocus());
// Try right away too: browsers that allow autoplay (an engaged site, a portal that already had a click) start the
// menu music immediately; the others keep the context suspended until the first click or key press anywhere.
unlock();

// Portal input hygiene: no page scrolling from keys or wheel, no context menu.
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar', 'PageUp', 'PageDown']);
window.addEventListener('keydown', (e) => { if (SCROLL_KEYS.has(e.key)) e.preventDefault(); }, { passive: false });
window.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
window.addEventListener('contextmenu', (e) => e.preventDefault());

/** Render scale: about one canvas px per device px, capped for fill rate and memory. */
function renderScale(): number {
  const el = document.getElementById('game');
  const cssW = el?.clientWidth || window.innerWidth;
  const cssH = el?.clientHeight || window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const fit = Math.min(cssW / BASE_WIDTH, cssH / BASE_HEIGHT) * dpr;
  return Math.min(1.5, Math.max(0.6, fit));
}
let baseScale = renderScale();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: PAGE_BG,
  banner: false,
  disableContextMenu: true,
  audio: { noAudio: true },
  input: { activePointers: 4 },
  render: { antialias: true, antialiasGL: true, powerPreference: 'high-performance' },
  scale: {
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: Math.round(BASE_WIDTH * baseScale),
    height: Math.round(BASE_HEIGHT * baseScale),
  },
  scene: [BootScene, TitleScene, MapScene, WorkshopScene, PlayScene, HudScene, ControlsScene],
});

// Hidden tab: stop gameplay reporting, silence audio and pause the level.
onVisibilityChange((visible) => {
  audio.suspend(!visible);
  if (!visible) {
    platform.gameplayStop();
    const play = game.scene.getScene(PlayScene.KEY) as PlayScene | null;
    if (play?.scene.isActive() && !play.paused) play.togglePause(true);
    return;
  }
  try {
    if (ctx().inPlay) platform.gameplayStart();
  } catch {
    // still booting
  }
}, { includeFocus: false });

function updateRenderScale(): void {
  const k = renderScale();
  if (Math.abs(k - baseScale) < 0.02) return;
  baseScale = k;
  const cfg = game.config as unknown as { width: number; height: number };
  cfg.width = Math.round(BASE_WIDTH * k);
  cfg.height = Math.round(BASE_HEIGHT * k);
  game.scale.refresh();
}
window.addEventListener('resize', updateRenderScale);
window.visualViewport?.addEventListener('resize', updateRenderScale);

// Mobile browsers may drop the WebGL context; textures are painted at boot, so reload (progress is saved).
game.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), false);
game.canvas.addEventListener('webglcontextrestored', () => location.reload(), false);

try {
  (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape').catch(() => {});
} catch {
  // not supported
}

if (flags.debug || import.meta.env.DEV) {
  const play = () => game.scene.getScene(PlayScene.KEY) as PlayScene | null;
  (window as unknown as { __game: unknown }).__game = {
    game,
    world: () => play()?.world,
    play: (level: number) => {
      for (const s of game.scene.getScenes(true)) if (s.scene.key !== PlayScene.KEY) game.scene.stop(s.scene.key);
      game.scene.start(PlayScene.KEY, { level });
    },
    win: () => play()?.debugWin(),
    progress: () => ctx().progress,
    give: (gold: number) => { ctx().progress.gold += gold; ctx().commit(); },
    /** Rig classes, for animation contact sheets (scripts/sheet.mjs). */
    rigs: { CadetRig, RobotRig },
  };
  window.addEventListener('keydown', (e) => {
    const p = play();
    if (!p?.scene.isActive()) return;
    if (e.code === 'KeyN' && e.shiftKey) p.debugWin();
    if (e.code === 'KeyR' && e.shiftKey) p.restart();
  });
}
