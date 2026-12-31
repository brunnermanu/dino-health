import { t, type Params } from '../../i18n';
import type { AccessorySlot, DinoPalette, Species } from '../types';

export type ShopCategory = 'accessory' | 'skin' | 'food' | 'relax';

/**
 * One way to pay for an item. An item can offer several alternatives, e.g.
 * 40 coins OR 1 duplicate treasure ("trade in what you collected").
 */
export interface Price {
  coins?: number;
  gems?: number;
  /** Duplicate treasures (the museum piece itself always stays) */
  duplicates?: number;
}

interface BaseItem {
  id: string;
  /** Localised (shop.item.<id>.name) */
  readonly name: string;
  /** Localised (shop.item.<id>.description) */
  readonly description: string;
  prices: Price[];
  category: ShopCategory;
  /** Only for this species (gadgets / skins). Missing = fits every dino. */
  species?: Species;
  /** Part of the lifetime unlock (full wardrobe). */
  premium?: boolean;
  /** Can't be bought – only found (lucky egg). */
  lootOnly?: boolean;
}

export type AccessoryKind =
  | 'sunglasses'
  | 'headband'
  | 'wizardHat'
  | 'backpack'
  | 'flowerCrown'
  | 'beanie'
  | 'crown'
  | 'goggles'
  | 'cape';

export interface AccessoryItem extends BaseItem {
  category: 'accessory';
  slot: AccessorySlot;
  kind: AccessoryKind;
  color: string;
}

/** A colour slot of a dino palette. */
export type PaletteSlot = keyof DinoPalette;

/**
 * Optional flashy extras of a skin. Rendered as SVG linear gradients inside the
 * dino sprite; the plain `palette` colours always stay valid solid fallbacks
 * (minigame canvas, eggs, dashboard background …).
 */
export interface SkinFx {
  /** Gradient colour stops per palette slot (at least 2 colours). */
  gradient?: Partial<Record<PaletteSlot, string[]>>;
  /** Optional stop positions (0–1) per slot, same length as its colours. Missing = evenly spaced. */
  stops?: Partial<Record<PaletteSlot, number[]>>;
  /** Gradient direction across the whole dino (default: horizontal, tail → head). */
  direction?: 'horizontal' | 'vertical' | 'diagonal';
  /** Twinkling little stars around the dino (CSS only, off with reduced motion). */
  sparkle?: boolean;
  /** Neon glow colour around the dino + boosted saturation (CSS filter). */
  glow?: string;
  /** Extra-loud neon: stronger saturation + double halo (needs `glow`). */
  intense?: boolean;
}

export interface SkinItem extends BaseItem {
  category: 'skin';
  species: Species;
  /** Solid colours – always valid CSS colours, also for gradient skins. */
  palette: DinoPalette;
  fx?: SkinFx;
}

/** Snacks: consumed when feeding the dino. */
export interface FoodItem extends BaseItem {
  category: 'food';
  emoji: string;
  energy: number;
  health: number;
}

export interface RelaxItem extends BaseItem {
  category: 'relax';
  tokens: number;
}

export type ShopItem = AccessoryItem | SkinItem | FoodItem | RelaxItem;

type Texts = 'name' | 'description';

/** Adds the localised `name` / `description` getters (shop.item.<id>.*) to an item. */
function withTexts<T extends ShopItem>(item: Omit<T, Texts>, params?: Params): T {
  return Object.defineProperties(item, {
    name: { get: () => t(`shop.item.${item.id}.name`), enumerable: true },
    description: { get: () => t(`shop.item.${item.id}.description`, params), enumerable: true },
  }) as T;
}

const accessory = (
  id: string,
  slot: AccessorySlot,
  kind: AccessoryKind,
  color: string,
  prices: Price[],
  extra: Pick<BaseItem, 'species' | 'premium' | 'lootOnly'> = {},
) => withTexts<AccessoryItem>({ id, category: 'accessory', slot, kind, color, prices, ...extra });

const loot = (id: string, color: string) => accessory(id, 'head', 'beanie', color, [], { lootOnly: true });

/** Plain skins (solid colours) are free-tier; flashy rainbow / neon skins (with fx) need the full version. */
const skin = (id: string, species: Species, prices: Price[], palette: DinoPalette, fx?: SkinFx) =>
  withTexts<SkinItem>({ id, category: 'skin', species, prices, premium: !!fx, palette, ...(fx ? { fx } : {}) });

const food = (id: string, emoji: string, energy: number, health: number, prices: Price[]) =>
  withTexts<FoodItem>({ id, category: 'food', emoji, energy, health, prices }, { energy, health });

/** Rainbow colour stops, reused by several skins. */
const RAINBOW = ['#ff0040', '#ff8000', '#ffee00', '#00e640', '#00b3ff', '#7a00ff', '#ff00c8'];

/** Prices of the flashy premium skins (≈ 60 coins per gem, like the other items). */
const SHINY: Price[] = [{ coins: 950 }, { gems: 15 }];
const NEON: Price[] = [{ coins: 750 }, { gems: 12 }];

export const SHOP_ITEMS: ShopItem[] = [
  // Accessories – fit every species
  accessory('acc-sunglasses', 'face', 'sunglasses', '#2b2836', [{ coins: 120 }, { duplicates: 3 }]),
  accessory('acc-headband', 'head', 'headband', '#ef5b6e', [{ coins: 100 }, { duplicates: 2 }]),
  accessory('acc-wizard', 'head', 'wizardHat', '#5a3fb0', [{ coins: 250 }, { gems: 4 }], { premium: true }),
  accessory('acc-flowers', 'head', 'flowerCrown', '#ff8fb3', [{ coins: 160 }, { duplicates: 4 }], { premium: true }),
  accessory('acc-backpack', 'back', 'backpack', '#f2a03d', [{ coins: 180 }], { premium: true }),
  accessory('acc-goggles', 'face', 'goggles', '#3fa9c9', [{ coins: 200 }, { gems: 3 }], { premium: true }),

  // Little hats – only found in the 5,000-steps lucky egg
  loot('acc-beanie-red', '#ef5b6e'),
  loot('acc-beanie-blue', '#4f8fe0'),
  loot('acc-beanie-yellow', '#ffc93d'),
  loot('acc-beanie-rainbow', '#b36bff'),

  // Species gadgets (secret species)
  accessory('acc-stego-crown', 'head', 'crown', '#9fe3ff', [{ coins: 300 }, { gems: 5 }], { species: 'stego' }),
  accessory('acc-para-goggles', 'face', 'goggles', '#ff8f5a', [{ coins: 260 }, { duplicates: 5 }], { species: 'para' }),
  accessory('acc-ankylo-cape', 'back', 'cape', '#d64545', [{ coins: 280 }, { gems: 5 }], { species: 'ankylo' }),
  accessory('acc-spino-goggles', 'face', 'goggles', '#3fd0ff', [{ coins: 260 }, { duplicates: 5 }], { species: 'spino' }),
  accessory('acc-pachy-headband', 'head', 'headband', '#ffd34d', [{ coins: 240 }, { gems: 4 }], { species: 'pachy' }),
  accessory('acc-raptor-cape', 'back', 'cape', '#2b2836', [{ coins: 280 }, { gems: 5 }], { species: 'raptor' }),
  accessory('acc-trex-cape', 'back', 'cape', '#5a3fb0', [{ coins: 260 }], { species: 'trex', premium: true }),
  accessory('acc-tri-crown', 'head', 'crown', '#ffd34d', [{ coins: 280 }], { species: 'triceratops', premium: true }),
  accessory('acc-brachio-beanie', 'head', 'beanie', '#5fd6b0', [{ coins: 150 }], { species: 'brachio' }),

  // Skins – per species
  skin('skin-trex-fire', 'trex', [{ coins: 450 }], { body: '#ec5b3f', belly: '#ffd27a', dark: '#a8321f', accent: '#ffb000', spot: '#cf4428' }),
  skin('skin-trex-night', 'trex', [{ coins: 500 }], { body: '#4b4a8a', belly: '#c9c4f0', dark: '#2c2b5c', accent: '#ffd34d', spot: '#3c3b78' }),
  skin('skin-tri-ice', 'triceratops', [{ coins: 450 }], { body: '#9fd8f5', belly: '#f2fbff', dark: '#5aa5cf', accent: '#ffffff', spot: '#7fc3e8' }),
  skin('skin-tri-blossom', 'triceratops', [{ coins: 500 }], { body: '#f59ac0', belly: '#ffe6f1', dark: '#c9628f', accent: '#7bcf6b', spot: '#e57fab' }),
  skin('skin-brachio-gold', 'brachio', [{ coins: 450 }], { body: '#e8c04a', belly: '#fff4c2', dark: '#b08a1f', accent: '#ff8f3d', spot: '#d6aa2f' }),
  skin('skin-brachio-aurora', 'brachio', [{ coins: 550 }], { body: '#5fd6b0', belly: '#e6fff6', dark: '#2f9a7c', accent: '#b38bff', spot: '#45bf99' }),
  skin('skin-stego-frost', 'stego', [{ coins: 450 }], { body: '#a8dcf5', belly: '#f2fbff', dark: '#5a9ccf', accent: '#e0f4ff', spot: '#86c6ea' }),
  skin('skin-stego-magma', 'stego', [{ coins: 550 }], { body: '#4a3b3f', belly: '#c9a89a', dark: '#2b2124', accent: '#ff7b2d', spot: '#3b2e32' }),
  skin('skin-para-coral', 'para', [{ coins: 450 }], { body: '#ff8f8f', belly: '#fff0e6', dark: '#c9585e', accent: '#4fd6c9', spot: '#ef7676' }),
  skin('skin-para-mist', 'para', [{ coins: 500 }], { body: '#b8c4d6', belly: '#f2f5fa', dark: '#7d8aa3', accent: '#ffd34d', spot: '#a2b0c6' }),
  skin('skin-ankylo-sand', 'ankylo', [{ coins: 450 }], { body: '#e0905a', belly: '#ffe3c4', dark: '#a85a2f', accent: '#ffd34d', spot: '#c97a45' }),
  skin('skin-ankylo-jade', 'ankylo', [{ coins: 550 }], { body: '#5fae7f', belly: '#e0f5e6', dark: '#2f7a52', accent: '#f2c94c', spot: '#4b9a6c' }),
  skin('skin-spino-swamp', 'spino', [{ coins: 450 }], { body: '#6f8f4a', belly: '#e8f0c8', dark: '#4a6630', accent: '#c8e04a', spot: '#5f7d3c' }),
  skin('skin-spino-sunset', 'spino', [{ coins: 550 }], { body: '#e8865a', belly: '#ffe8d6', dark: '#a8502f', accent: '#7b4fd6', spot: '#d06f45' }),
  skin('skin-pachy-granite', 'pachy', [{ coins: 450 }], { body: '#9a9aa8', belly: '#f0f0f5', dark: '#5f5f70', accent: '#e05a5a', spot: '#83839a' }),
  skin('skin-pachy-berry', 'pachy', [{ coins: 500 }], { body: '#b0609f', belly: '#fbe6f5', dark: '#7a3a6b', accent: '#ffd34d', spot: '#9a4f8a' }),
  skin('skin-raptor-snow', 'raptor', [{ coins: 450 }], { body: '#e8eef5', belly: '#ffffff', dark: '#9aaabf', accent: '#5fa8ff', spot: '#c8d4e3' }),
  skin('skin-raptor-midnight', 'raptor', [{ coins: 550 }], { body: '#34365c', belly: '#c8c8f0', dark: '#1c1d38', accent: '#ff5a8a', spot: '#2a2c4f' }),

  // Flashy skins – fully saturated rainbows & glowing neon (gradients + glow, see SkinFx.tsx)
  // Same colours as the disco pachy.
  skin('skin-trex-rainbow', 'trex', SHINY, { body: '#ff00c8', belly: '#ffee00', dark: '#7a00ff', accent: '#00e5ff', spot: '#ffee00' }, {
    gradient: { body: [...RAINBOW], accent: ['#00e5ff', '#ffffff', '#ff00c8'], belly: ['#ffee00', '#ff8af0'], spot: ['#ffee00', '#00ffd5'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#ff00c8',
  }),
  skin('skin-trex-neon', 'trex', NEON, { body: '#39ff14', belly: '#faff00', dark: '#00a37a', accent: '#ff00f0', spot: '#00fff0' }, {
    gradient: { body: ['#eaff00', '#39ff14', '#00ffb3'], belly: ['#ffff00', '#d4ff00'], accent: ['#ff00f0', '#ff2a6d', '#ff7a00'], dark: ['#00ffb3', '#00a37a'], spot: ['#00fff0', '#00a8ff'] },
    direction: 'vertical',
    glow: '#39ff14',
    intense: true,
  }),
  skin('skin-tri-galaxy', 'triceratops', SHINY, { body: '#7a00ff', belly: '#ff4dd2', dark: '#2b00a8', accent: '#ffee00', spot: '#00e5ff' }, {
    gradient: { body: ['#2b00ff', '#7a00ff', '#ff00c8', '#ff3d6e', '#00b3ff'], belly: ['#ff4dd2', '#00e5ff'], spot: ['#00ffd5', '#ffee00'], accent: ['#ffee00', '#ff8000'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#b400ff',
  }),
  skin('skin-tri-candy', 'triceratops', NEON, { body: '#ff1fb4', belly: '#00e5ff', dark: '#a8007a', accent: '#ffee00', spot: '#00e5ff' }, {
    gradient: { body: ['#ff1fb4', '#ff5ad1', '#00c8ff'], belly: ['#00f0ff', '#ff8af0'], accent: ['#ffee00', '#ff6a00'], spot: ['#00f0ff', '#ffee00'] },
    glow: '#ff1fb4',
  }),
  skin('skin-brachio-rainbow', 'brachio', SHINY, { body: '#00e640', belly: '#ffee00', dark: '#7a00ff', accent: '#ff0080', spot: '#00b3ff' }, {
    gradient: { body: [...RAINBOW].reverse(), belly: ['#ffee00', '#ff8000'], spot: ['#ffffff', '#00ffd5'], accent: ['#ff0080', '#ffee00'], dark: ['#7a00ff', '#ff0040'] },
    direction: 'vertical',
    sparkle: true,
    glow: '#00b3ff',
  }),
  skin('skin-brachio-sunset', 'brachio', NEON, { body: '#ff3d00', belly: '#ffee00', dark: '#7a00ff', accent: '#00ffd5', spot: '#ff00a8' }, {
    gradient: { body: ['#7a00ff', '#ff00a8', '#ff3d00', '#ffd000'], belly: ['#ffee00', '#ff8000'], dark: ['#5200d6', '#c8007a'], accent: ['#00ffd5', '#00b3ff'] },
    direction: 'vertical',
    glow: '#ff00a8',
  }),
  skin('skin-stego-opal', 'stego', SHINY, { body: '#00c8ff', belly: '#ffee00', dark: '#7a00ff', accent: '#ff0080', spot: '#00ffa3' }, {
    gradient: { body: ['#00e5ff', '#7a5cff', '#ff4dd2', '#ffd000'], accent: RAINBOW, spot: ['#00ffa3', '#ffee00'], belly: ['#ffee00', '#ff8af0'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#00e5ff',
  }),
  skin('skin-stego-cyber', 'stego', NEON, { body: '#1a0f4d', belly: '#3d1a8c', dark: '#07041a', accent: '#00f5ff', spot: '#ff00e5' }, {
    gradient: { body: ['#12083a', '#3a0fa8'], accent: ['#00f5ff', '#7a00ff', '#ff00e5'], spot: ['#ff00e5', '#00f5ff'], belly: ['#5a1aff', '#ff00e5'] },
    direction: 'vertical',
    glow: '#00f5ff',
  }),
  skin('skin-para-unicorn', 'para', SHINY, { body: '#ff6ad5', belly: '#ffee00', dark: '#8a2be2', accent: '#ff0080', spot: '#00e5ff' }, {
    gradient: { body: ['#ff6ad5', '#c86bff', '#5ac8ff', '#5affb4'], accent: RAINBOW, spot: ['#00e5ff', '#ffee00'], belly: ['#fff04d', '#ff9ae6'] },
    sparkle: true,
    glow: '#ff6ad5',
  }),
  skin('skin-para-tropic', 'para', NEON, { body: '#00f5b0', belly: '#ffee00', dark: '#005f9e', accent: '#ff1f6e', spot: '#ffd400' }, {
    gradient: { body: ['#00ffb0', '#00d0ff', '#0066ff'], accent: ['#ffee00', '#ff6a00', '#ff1f6e'], belly: ['#ffee00', '#b6ff00'], spot: ['#ffd400', '#ff1f6e'] },
    direction: 'diagonal',
    glow: '#00f5b0',
  }),
  skin('skin-ankylo-galaxy', 'ankylo', SHINY, { body: '#3a0fd6', belly: '#00e5ff', dark: '#14005e', accent: '#ffee00', spot: '#ff00c8' }, {
    gradient: { body: ['#14005e', '#5a00ff', '#ff00c8', '#0091ff'], spot: ['#00ffd5', '#ff00c8', '#ffee00'], belly: ['#00e5ff', '#c86bff'], accent: ['#ffee00', '#ff8000'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#8a00ff',
  }),
  skin('skin-ankylo-toxic', 'ankylo', NEON, { body: '#b6ff00', belly: '#ffff00', dark: '#6a00c8', accent: '#d400ff', spot: '#ff00a8' }, {
    gradient: { body: ['#ffff00', '#b6ff00', '#00ff6a'], accent: ['#d400ff', '#ff00a8'], spot: ['#ff00a8', '#d400ff'], belly: ['#ffff00', '#ccff00'] },
    direction: 'vertical',
    glow: '#b6ff00',
  }),
  skin('skin-spino-aurora', 'spino', SHINY, { body: '#00c8ff', belly: '#e0fffa', dark: '#3a0fd6', accent: '#ff00c8', spot: '#00ffa3' }, {
    gradient: { body: ['#00ffa3', '#00c8ff', '#7a5cff', '#ff4dd2'], accent: RAINBOW, spot: ['#00ffa3', '#ffee00'], belly: ['#e0fffa', '#ffd6f5'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#00c8ff',
  }),
  skin('skin-spino-lava', 'spino', NEON, { body: '#2b1a24', belly: '#ff8a3d', dark: '#120a10', accent: '#ff3d00', spot: '#ffd000' }, {
    gradient: { body: ['#1a0f14', '#4a1a24'], accent: ['#ffee00', '#ff8000', '#ff0040'], belly: ['#ffd000', '#ff3d00'], spot: ['#ff8000', '#ffee00'] },
    direction: 'vertical',
    glow: '#ff3d00',
  }),
  skin('skin-pachy-disco', 'pachy', SHINY, { body: '#ff00c8', belly: '#ffee00', dark: '#7a00ff', accent: '#00e5ff', spot: '#ffee00' }, {
    gradient: { body: [...RAINBOW], accent: ['#00e5ff', '#ffffff', '#ff00c8'], belly: ['#ffee00', '#ff8af0'], spot: ['#ffee00', '#00ffd5'] },
    direction: 'diagonal',
    sparkle: true,
    glow: '#ff00c8',
  }),
  skin('skin-pachy-electric', 'pachy', NEON, { body: '#ffe600', belly: '#ffffff', dark: '#0050ff', accent: '#00f5ff', spot: '#0050ff' }, {
    gradient: { body: ['#fff200', '#ffb000'], accent: ['#00f5ff', '#0050ff'], spot: ['#0050ff', '#00f5ff'], belly: ['#ffffff', '#fff6a0'] },
    direction: 'vertical',
    glow: '#ffe600',
  }),
  skin('skin-raptor-phoenix', 'raptor', SHINY, { body: '#ff3d00', belly: '#ffee00', dark: '#a8002f', accent: '#ffd000', spot: '#ff8000' }, {
    gradient: { body: ['#ff0040', '#ff3d00', '#ff8000', '#ffd000'], accent: ['#ffee00', '#ffffff', '#00e5ff'], belly: ['#ffee00', '#ff8000'], spot: ['#ff8000', '#ffee00'] },
    sparkle: true,
    glow: '#ff6a00',
  }),
  skin('skin-raptor-glitch', 'raptor', NEON, { body: '#00ff9c', belly: '#d6ffe8', dark: '#003d2a', accent: '#ff00e5', spot: '#00b3ff' }, {
    gradient: { body: ['#00ff9c', '#00d0ff'], accent: ['#ff00e5', '#7a00ff'], spot: ['#00b3ff', '#ff00e5'], belly: ['#d6ffe8', '#9cfff0'] },
    direction: 'diagonal',
    glow: '#00ff9c',
  }),

  // Snacks – feed your dino (pay with coins or trade in duplicates)
  food('food-fern', '🥗', 10, 3, [{ coins: 30 }, { duplicates: 1 }]),
  food('food-berries', '🫐', 15, 5, [{ coins: 45 }, { duplicates: 2 }]),
  food('food-starfruit', '⭐', 30, 8, [{ gems: 2 }, { duplicates: 3 }]),

  // Rest days
  withTexts<RelaxItem>({ id: 'relax-ticket', category: 'relax', tokens: 1, prices: [{ coins: 150 }, { duplicates: 3 }], premium: true }),
];

/** Localised tab label of a shop category (shop.category.<id>). */
export const categoryLabel = (category: ShopCategory) => t(`shop.category.${category}`);

export const shopItemById = (id: string) => SHOP_ITEMS.find((i) => i.id === id);

export const isAccessory = (i: ShopItem | undefined): i is AccessoryItem => i?.category === 'accessory';
export const isSkin = (i: ShopItem | undefined): i is SkinItem => i?.category === 'skin';
export const isFood = (i: ShopItem | undefined): i is FoodItem => i?.category === 'food';

/** Items that can be wished from the lucky egg. */
export const LUCKY_ACCESSORIES = SHOP_ITEMS.filter((i) => i.lootOnly && isAccessory(i)).map((i) => i.id);

/** Duplicate treasures needed for one relax berry. */
export const BERRY_COST_DUPLICATES = 3;

/** Can `item` be worn by a dino of `species`? */
export const fitsSpecies = (item: ShopItem, species: Species) => !item.species || item.species === species;
