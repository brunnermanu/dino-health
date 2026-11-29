import { t } from '../../i18n';
import type { Species } from '../types';

/** Visual shape of a treasure – rendered by `TreasureIcon`. */
export type TreasureShape =
  | 'crystal'
  | 'amber'
  | 'resin'
  | 'leaf'
  | 'star'
  | 'pearl'
  | 'geode'
  | 'feather'
  | 'shell'
  | 'flower'
  | 'moonstone'
  | 'meteor';

export type Rarity = 'common' | 'rare' | 'legendary';

/** Landscape the home screen switches to during the expedition. */
export type ExpeditionScene = 'cave' | 'jungle' | 'mist' | 'volcano' | 'glacier' | 'lagoon' | 'canyon';

export interface Treasure {
  id: string;
  /** Localised (expeditions.treasure.<id>.name) */
  readonly name: string;
  /** Localised (expeditions.treasure.<id>.description) */
  readonly description: string;
  shape: TreasureShape;
  /** Main colour + highlight colour of the icon */
  colors: [string, string];
  rarity: Rarity;
}

export interface Expedition {
  id: string;
  species: Species;
  /** Localised (expeditions.<id>.name) */
  readonly name: string;
  /** Localised (expeditions.<id>.description) */
  readonly description: string;
  steps: number;
  coins: number;
  /** Colour theme of the expedition card and the landscape (dark, light) */
  theme: [string, string];
  scene: ExpeditionScene;
  emoji: string;
  treasures: Treasure[];
}

export const RARITY_WEIGHT: Record<Rarity, number> = { common: 60, rare: 30, legendary: 10 };

/** Localised rarity labels – resolved on every read, so a language switch applies immediately. */
export const RARITY_LABEL: Readonly<Record<Rarity, string>> = {
  get common() {
    return t('expeditions.rarity.common');
  },
  get rare() {
    return t('expeditions.rarity.rare');
  },
  get legendary() {
    return t('expeditions.rarity.legendary');
  },
};

const treasure = (id: string, shape: TreasureShape, colors: [string, string], rarity: Rarity): Treasure => ({
  id,
  shape,
  colors,
  rarity,
  get name() {
    return t(`expeditions.treasure.${id}.name`);
  },
  get description() {
    return t(`expeditions.treasure.${id}.description`);
  },
});

type ExpeditionData = Omit<Expedition, 'name' | 'description'>;

const withTexts = (data: ExpeditionData): Expedition => ({
  ...data,
  get name() {
    return t(`expeditions.${data.id}.name`);
  },
  get description() {
    return t(`expeditions.${data.id}.description`);
  },
});

/**
 * Every species explores its own world, so a new generation with another
 * species brings new expeditions and treasures.
 */
const EXPEDITION_DATA: ExpeditionData[] = [
  // ---------------- T-Rex: Vulkan- & Urwaldwelt ----------------
  {
    id: 'trex-cave',
    scene: 'cave',
    species: 'trex',
    steps: 8_000,
    coins: 20,
    theme: ['#4b2c6b', '#a77bd9'],
    emoji: '💎',
    treasures: [
      treasure('glow-crystal', 'crystal', ['#ff6a3d', '#ffd1a1'], 'common'),
      treasure('smoke-quartz', 'crystal', ['#8a8196', '#e2dcea'], 'rare'),
      treasure('fire-opal', 'geode', ['#ff9f1c', '#ffe066'], 'legendary'),
    ],
  },
  {
    id: 'trex-jungle',
    scene: 'jungle',
    species: 'trex',
    steps: 10_000,
    coins: 30,
    theme: ['#1f5f3a', '#7bcf6b'],
    emoji: '🌿',
    treasures: [
      treasure('giant-fern', 'leaf', ['#3fae5a', '#b8f0a0'], 'common'),
      treasure('mosquito-amber', 'amber', ['#e8902a', '#ffd27a'], 'rare'),
      treasure('magic-resin', 'resin', ['#c45bd6', '#f6c6ff'], 'legendary'),
    ],
  },
  {
    id: 'trex-mist',
    scene: 'volcano',
    species: 'trex',
    steps: 12_000,
    coins: 40,
    theme: ['#5a1f14', '#ff8a3d'],
    emoji: '🌋',
    treasures: [
      treasure('mist-pearl', 'pearl', ['#c9d6ea', '#ffffff'], 'common'),
      treasure('thunder-stone', 'meteor', ['#5c6178', '#ffd34d'], 'rare'),
      treasure('star-shard', 'star', ['#ffd34d', '#fff7c2'], 'legendary'),
    ],
  },

  // ---------------- Triceratops: Wiesen & Seen ----------------
  {
    id: 'tri-meadow',
    scene: 'jungle',
    species: 'triceratops',
    steps: 8_000,
    coins: 20,
    theme: ['#9b3d6b', '#f5a3c7'],
    emoji: '🌸',
    treasures: [
      treasure('ancient-orchid', 'flower', ['#e86fa8', '#ffd1e6'], 'common'),
      treasure('honey-resin', 'resin', ['#f2b134', '#fff0b3'], 'rare'),
      treasure('dragonfly-amber', 'amber', ['#d9822b', '#bff3ff'], 'legendary'),
    ],
  },
  {
    id: 'tri-lake',
    scene: 'lagoon',
    species: 'triceratops',
    steps: 10_000,
    coins: 30,
    theme: ['#1f6f8b', '#8fe0f0'],
    emoji: '🏞️',
    treasures: [
      treasure('sea-glass', 'crystal', ['#4fc3c9', '#d6fbff'], 'common'),
      treasure('snail-pearl', 'shell', ['#f0c4a8', '#fff3ea'], 'rare'),
      treasure('moon-pebble', 'moonstone', ['#b9c4ff', '#ffffff'], 'legendary'),
    ],
  },
  {
    id: 'tri-canyon',
    scene: 'canyon',
    species: 'triceratops',
    steps: 12_000,
    coins: 40,
    theme: ['#7a4a2b', '#e8b07a'],
    emoji: '⛰️',
    treasures: [
      treasure('iron-flower', 'geode', ['#9e6b4a', '#f5c99e'], 'common'),
      treasure('storm-feather', 'feather', ['#5a7bd6', '#d6e2ff'], 'rare'),
      treasure('lightning-crystal', 'crystal', ['#ffd000', '#fffbe0'], 'legendary'),
    ],
  },

  // ---------------- Brachiosaurus: Baumwipfel & Himmel ----------------
  {
    id: 'brachio-canopy',
    scene: 'jungle',
    species: 'brachio',
    steps: 8_000,
    coins: 20,
    theme: ['#2f6b2f', '#a8e06b'],
    emoji: '🌳',
    treasures: [
      treasure('gold-leaf', 'leaf', ['#e0b23a', '#fff1a8'], 'common'),
      treasure('nectar-drop', 'pearl', ['#ffb347', '#fff0d1'], 'rare'),
      treasure('cloud-resin', 'resin', ['#dfe9ff', '#ffffff'], 'legendary'),
    ],
  },
  {
    id: 'brachio-plateau',
    scene: 'glacier',
    species: 'brachio',
    steps: 10_000,
    coins: 30,
    theme: ['#232a5c', '#7d8cf0'],
    emoji: '✨',
    treasures: [
      treasure('meteorite', 'meteor', ['#6b5b5b', '#ffb36b'], 'common'),
      treasure('aurora-crystal', 'crystal', ['#4fe0b0', '#c9a6ff'], 'rare'),
      treasure('blue-star-shard', 'star', ['#6ba8ff', '#e0f0ff'], 'legendary'),
    ],
  },
  {
    id: 'brachio-forest',
    scene: 'mist',
    species: 'brachio',
    steps: 12_000,
    coins: 40,
    theme: ['#3b4f2a', '#9fbf7a'],
    emoji: '🌲',
    treasures: [
      treasure('ancient-cone', 'shell', ['#8a5a3b', '#e0b48a'], 'common'),
      treasure('feather-amber', 'amber', ['#e0902a', '#ffffff'], 'rare'),
      treasure('moon-dew', 'moonstone', ['#a8f0ff', '#ffffff'], 'legendary'),
    ],
  },

  // ---------------- Stegosaurus (geheim): Eis & Feuer ----------------
  {
    id: 'stego-glacier',
    scene: 'glacier',
    species: 'stego',
    steps: 8_000,
    coins: 25,
    theme: ['#1d4e7a', '#9fe3ff'],
    emoji: '🧊',
    treasures: [
      treasure('frost-plate', 'crystal', ['#8fd8ff', '#f0fbff'], 'common'),
      treasure('aurora-feather', 'feather', ['#5ff0b8', '#d7b8ff'], 'rare'),
      treasure('ice-heart', 'geode', ['#4fa8ff', '#ffffff'], 'legendary'),
    ],
  },
  {
    id: 'stego-lava',
    scene: 'volcano',
    species: 'stego',
    steps: 10_000,
    coins: 35,
    theme: ['#4a160c', '#ffb03a'],
    emoji: '🌋',
    treasures: [
      treasure('basalt-egg', 'pearl', ['#3b3437', '#ff7b3d'], 'common'),
      treasure('ember-amber', 'amber', ['#ff6a1f', '#ffe27a'], 'rare'),
      treasure('sun-plate', 'star', ['#ffb000', '#fff3b0'], 'legendary'),
    ],
  },
  {
    id: 'stego-grotto',
    scene: 'cave',
    species: 'stego',
    steps: 12_000,
    coins: 45,
    theme: ['#2a3b5c', '#7fd0c9'],
    emoji: '🔮',
    treasures: [
      treasure('echo-shell', 'shell', ['#7fd0c9', '#e8fffb'], 'common'),
      treasure('night-crystal', 'crystal', ['#3e4a8c', '#b9c6ff'], 'rare'),
      treasure('spike-meteor', 'meteor', ['#5c5470', '#ffcf6b'], 'legendary'),
    ],
  },

  // ---------------- Parasaurolophus (geheim): Wasser & Nebel ----------------
  {
    id: 'para-lagoon',
    scene: 'lagoon',
    species: 'para',
    steps: 8_000,
    coins: 25,
    theme: ['#0f6e7a', '#7ff0e0'],
    emoji: '🏝️',
    treasures: [
      treasure('coral-branch', 'flower', ['#ff7f8e', '#ffe0e5'], 'common'),
      treasure('lagoon-pearl', 'pearl', ['#bff6ff', '#ffffff'], 'rare'),
      treasure('song-shell', 'shell', ['#f6c86b', '#fff6dd'], 'legendary'),
    ],
  },
  {
    id: 'para-mistwood',
    scene: 'mist',
    species: 'para',
    steps: 10_000,
    coins: 35,
    theme: ['#3d5a52', '#c7e3d6'],
    emoji: '🌲',
    treasures: [
      treasure('moss-stone', 'geode', ['#6fa86a', '#d8f5c4'], 'common'),
      treasure('mist-horn', 'feather', ['#a8b8d8', '#ffffff'], 'rare'),
      treasure('ghost-moonstone', 'moonstone', ['#c9d6ff', '#ffffff'], 'legendary'),
    ],
  },
  {
    id: 'para-fern',
    scene: 'jungle',
    species: 'para',
    steps: 12_000,
    coins: 45,
    theme: ['#245c2a', '#b5f07a'],
    emoji: '🌿',
    treasures: [
      treasure('spiral-fern', 'leaf', ['#4fb04a', '#d4ffb0'], 'common'),
      treasure('beetle-amber', 'amber', ['#d98a2b', '#9cf0a8'], 'rare'),
      treasure('crest-resin', 'resin', ['#ffd34d', '#fff7d0'], 'legendary'),
    ],
  },

  // ---------------- Ankylosaurus (geheim): Wüste & Glut ----------------
  {
    id: 'ankylo-canyon',
    scene: 'canyon',
    species: 'ankylo',
    steps: 8_000,
    coins: 25,
    theme: ['#8a3a1c', '#ffb36b'],
    emoji: '🏜️',
    treasures: [
      treasure('desert-rose', 'flower', ['#e08a5a', '#ffe0c4'], 'common'),
      treasure('club-geode', 'geode', ['#9e5b3a', '#ffd1a1'], 'rare'),
      treasure('sun-meteor', 'meteor', ['#7a4a2b', '#ffde59'], 'legendary'),
    ],
  },
  {
    id: 'ankylo-crater',
    scene: 'volcano',
    species: 'ankylo',
    steps: 10_000,
    coins: 35,
    theme: ['#3a1410', '#ff6a3d'],
    emoji: '🔥',
    treasures: [
      treasure('lava-pebble', 'pearl', ['#c0392b', '#ffb36b'], 'common'),
      treasure('obsidian', 'crystal', ['#2b2836', '#9b8cff'], 'rare'),
      treasure('phoenix-feather', 'feather', ['#ff6a1f', '#ffe066'], 'legendary'),
    ],
  },
  {
    id: 'ankylo-tundra',
    scene: 'glacier',
    species: 'ankylo',
    steps: 12_000,
    coins: 45,
    theme: ['#2f4f6f', '#dff4ff'],
    emoji: '❄️',
    treasures: [
      treasure('frozen-cone', 'shell', ['#8aa8c8', '#ffffff'], 'common'),
      treasure('snow-crystal', 'star', ['#bfe6ff', '#ffffff'], 'rare'),
      treasure('mammoth-amber', 'amber', ['#e0a04a', '#e8f8ff'], 'legendary'),
    ],
  },
];

export const EXPEDITIONS: Expedition[] = EXPEDITION_DATA.map(withTexts);

export const expeditionsFor = (species: Species) => EXPEDITIONS.filter((e) => e.species === species);

/** Free tier: the first two expedition areas of every species. */
export const isFreeExpedition = (exp: Expedition) => expeditionsFor(exp.species).indexOf(exp) < 2;
export const expeditionById = (id: string) => EXPEDITIONS.find((e) => e.id === id);
export const treasuresFor = (species: Species) => expeditionsFor(species).flatMap((e) => e.treasures);
export const ALL_TREASURES = EXPEDITIONS.flatMap((e) => e.treasures);
export const treasureById = (id: string) => ALL_TREASURES.find((x) => x.id === id);
