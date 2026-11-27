// Platform layer entry point. src/main.ts composes these; game code depends only on the interfaces.
import { type Platform, crazyGamesPlatform, findCrazyGamesSdk, noopPlatform } from './crazygames';

export { type Ads, noopAds } from './ads';
export { type AudioService, type LoopHandle, type PlayOptions, nullAudio, webAudio } from './audio';
export { type CrazyGamesSdk, type DeviceType, type Platform, crazyGamesPlatform, noopPlatform } from './crazygames';
export { onVisibilityChange } from './lifecycle';
export { type SafeArea, readSafeArea } from './safearea';
export { type SaveStore, DEFAULT_SAVE_KEY, kvSaveStore, localStorageSaveStore, memorySaveStore, sanitizeProgress } from './save';
export { type MusicId, type SfxId, MUSIC_IDS, SFX_IDS } from './soundIds';
export { type KeyValue, safeLocalStorage } from './storage';

/** CrazyGames wrapper when the SDK script loaded (it no-ops itself on 'disabled' hosts), else a plain no-op. */
export function createPlatform(): Platform {
  return findCrazyGamesSdk() ? crazyGamesPlatform() : noopPlatform();
}
