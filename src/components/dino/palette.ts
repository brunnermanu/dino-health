import type { DinoPalette, Species, Stage } from '../../domain/types';
import type { GrownStage } from './types';

export type { DinoPalette } from '../../domain/types';

export const PALETTES: Record<Species, DinoPalette> = {
  trex: { body: '#74c76f', belly: '#f6e7a8', dark: '#3f8f4a', accent: '#f08a4b', spot: '#58ad5a' },
  triceratops: { body: '#f2a65a', belly: '#fde6bd', dark: '#c46f35', accent: '#4fb3a9', spot: '#e08a3e' },
  brachio: { body: '#72a9df', belly: '#dbeefc', dark: '#3f72a8', accent: '#a585dc', spot: '#5a92cb' },
  stego: { body: '#4cc3b6', belly: '#d8f5ee', dark: '#2a8c84', accent: '#ff8a65', spot: '#3aab9f' },
  para: { body: '#b58ad9', belly: '#f2e6fb', dark: '#7d59a9', accent: '#ffd24d', spot: '#9f74c8' },
  ankylo: { body: '#dcb46c', belly: '#f7e8c6', dark: '#9a6b3a', accent: '#e0574a', spot: '#c49652' },
  spino: { body: '#5f9fb8', belly: '#e3f1f2', dark: '#386f88', accent: '#f2774e', spot: '#4c88a2' },
  pachy: { body: '#9bbf5a', belly: '#f1f5d6', dark: '#66893a', accent: '#c98a52', spot: '#7fa646' },
  raptor: { body: '#c97b54', belly: '#f8e2cc', dark: '#8f4f30', accent: '#3fb0a3', spot: '#a8603e' },
};

export const INK = '#2b2836';

/** Overall size of the dino per stage (eggs are drawn separately). */
export const STAGE_SCALE: Record<GrownStage, number> = {
  hatchling: 0.5,
  toddler: 0.52,
  teen: 0.7,
  adult: 0.86,
};

/** Horizontal correction so every species is visually centred. */
export const SPECIES_OFFSET_X: Record<Species, number> = {
  trex: 0,
  triceratops: 4,
  brachio: 22,
  stego: 6,
  para: 8,
  ankylo: 10,
  spino: 0,
  pachy: 8,
  raptor: 12,
};

/** Babies get oversized heads – it's the law of cuteness. */
export const HEAD_SCALE: Record<GrownStage, number> = {
  hatchling: 1.45,
  toddler: 1.45,
  teen: 1.12,
  adult: 1,
};

/** Approximate y (in the 200×200 viewBox) of the top of the sprite – used to place effects. */
export const SPRITE_TOP: Record<Stage, number> = {
  egg: 92,
  cracked: 92,
  hatchling: 90,
  toddler: 96,
  teen: 70,
  adult: 44,
};

/** Scale `s` around the pivot point (px, py). */
export const scaleAround = (px: number, py: number, s: number) =>
  s === 1 ? undefined : `translate(${px} ${py}) scale(${s}) translate(${-px} ${-py})`;
