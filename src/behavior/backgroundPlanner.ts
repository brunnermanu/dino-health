/**
 * Behaviour of the dinos in the background of the dino world (paused and
 * master dinos). Derived from the clock instead of random timers, so a dino
 * that lay down for two hours is still lying there when the app is reopened.
 */
export type BgMode = 'roam' | 'sit' | 'lie' | 'away' | 'play' | 'sleep';

const SLOT_MS = 15 * 60_000;
const LONG_SLOT_MS = 2 * 60 * 60_000;
const PLAY_SLOT_MS = 5 * 60_000;
const PLAY_MS = 75_000;

/** Small deterministic hash → 0..1 */
export function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

/** Every few minutes the background dinos meet to run and hop around together. */
export function isPlayTime(now: Date): boolean {
  const t = now.getTime();
  return hash01(`play:${Math.floor(t / PLAY_SLOT_MS)}`) < 0.3 && t % PLAY_SLOT_MS < PLAY_MS;
}

/** What a background dino is doing at `now`. */
export function bgModeAt(id: string, now: Date, night: boolean): BgMode {
  if (night) return 'sleep';
  const t = now.getTime();
  // Sometimes a dino lies down for hours …
  if (hash01(`${id}:long:${Math.floor(t / LONG_SLOT_MS)}`) < 0.15) return 'lie';
  const roll = hash01(`${id}:${Math.floor(t / SLOT_MS)}`);
  // … or takes a break for some minutes, or wanders out of the picture.
  const mode: BgMode = roll < 0.45 ? 'roam' : roll < 0.65 ? 'sit' : roll < 0.75 ? 'lie' : roll < 0.87 ? 'away' : 'roam';
  if (isPlayTime(now) && (mode === 'roam' || mode === 'sit')) return 'play';
  return mode;
}
