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
export type ExpeditionScene = 'cave' | 'jungle' | 'mist';

export interface Treasure {
  id: string;
  name: string;
  description: string;
  shape: TreasureShape;
  /** Main colour + highlight colour of the icon */
  colors: [string, string];
  rarity: Rarity;
}

export interface Expedition {
  id: string;
  species: Species;
  name: string;
  description: string;
  steps: number;
  coins: number;
  /** Colour theme of the expedition card and the landscape (dark, light) */
  theme: [string, string];
  scene: ExpeditionScene;
  emoji: string;
  treasures: Treasure[];
}

export const RARITY_WEIGHT: Record<Rarity, number> = { common: 60, rare: 30, legendary: 10 };
export const RARITY_LABEL: Record<Rarity, string> = { common: 'Häufig', rare: 'Selten', legendary: 'Legendär' };

const t = (
  id: string,
  name: string,
  shape: TreasureShape,
  colors: [string, string],
  rarity: Rarity,
  description: string,
): Treasure => ({ id, name, shape, colors, rarity, description });

/**
 * Every species explores its own world, so a new generation with another
 * species brings new expeditions and treasures.
 */
export const EXPEDITIONS: Expedition[] = [
  // ---------------- T-Rex: Vulkan- & Urwaldwelt ----------------
  {
    id: 'trex-cave',
    scene: 'cave',
    species: 'trex',
    name: 'Kristall-Höhle',
    description: 'Tief unter dem Vulkan glühen Kristalle in der Dunkelheit.',
    steps: 8_000,
    coins: 20,
    theme: ['#4b2c6b', '#a77bd9'],
    emoji: '💎',
    treasures: [
      t('glow-crystal', 'Glutkristall', 'crystal', ['#ff6a3d', '#ffd1a1'], 'common', 'Speichert die Wärme des Vulkans – nachts leuchtet er sanft.'),
      t('smoke-quartz', 'Rauchquarz', 'crystal', ['#8a8196', '#e2dcea'], 'rare', 'In seinem Inneren wirbeln winzige Rauchschwaden.'),
      t('fire-opal', 'Feueropal', 'geode', ['#ff9f1c', '#ffe066'], 'legendary', 'Zeigt beim Drehen alle Farben eines Sonnenuntergangs.'),
    ],
  },
  {
    id: 'trex-jungle',
    scene: 'jungle',
    species: 'trex',
    name: 'Urzeit-Dschungel',
    description: 'Riesenfarne, Lianen und das Summen urzeitlicher Insekten.',
    steps: 10_000,
    coins: 30,
    theme: ['#1f5f3a', '#7bcf6b'],
    emoji: '🌿',
    treasures: [
      t('giant-fern', 'Riesenfarn-Blatt', 'leaf', ['#3fae5a', '#b8f0a0'], 'common', 'Ein versteinertes Blatt, so gross wie ein Regenschirm.'),
      t('mosquito-amber', 'Bernstein mit Mücke', 'amber', ['#e8902a', '#ffd27a'], 'rare', 'Eine Mücke, seit Jahrmillionen in goldenem Harz gefangen.'),
      t('magic-resin', 'Zauber-Harz', 'resin', ['#c45bd6', '#f6c6ff'], 'legendary', 'Glitzert und duftet nach Gewitter und Zimt.'),
    ],
  },
  {
    id: 'trex-mist',
    scene: 'mist',
    species: 'trex',
    name: 'Nebeltal',
    description: 'Ein geheimnisvolles Tal, in dem der Nebel nie ganz verschwindet.',
    steps: 12_000,
    coins: 40,
    theme: ['#4a5d78', '#b8c9e0'],
    emoji: '🌫️',
    treasures: [
      t('mist-pearl', 'Nebelperle', 'pearl', ['#c9d6ea', '#ffffff'], 'common', 'Fühlt sich immer ein bisschen kühl und feucht an.'),
      t('thunder-stone', 'Donnerkiesel', 'meteor', ['#5c6178', '#ffd34d'], 'rare', 'Knistert leise, wenn ein Gewitter naht.'),
      t('star-shard', 'Sternensplitter', 'star', ['#ffd34d', '#fff7c2'], 'legendary', 'Ein Stück eines Sterns, der ins Nebeltal gefallen ist.'),
    ],
  },

  // ---------------- Triceratops: Wiesen & Seen ----------------
  {
    id: 'tri-meadow',
    scene: 'jungle',
    species: 'triceratops',
    name: 'Blütenwiese',
    description: 'Ein endloses Meer aus urzeitlichen Blumen und Libellen.',
    steps: 8_000,
    coins: 20,
    theme: ['#9b3d6b', '#f5a3c7'],
    emoji: '🌸',
    treasures: [
      t('ancient-orchid', 'Urzeit-Orchidee', 'flower', ['#e86fa8', '#ffd1e6'], 'common', 'Blüht seit 70 Millionen Jahren – und duftet immer noch.'),
      t('honey-resin', 'Honig-Harz', 'resin', ['#f2b134', '#fff0b3'], 'rare', 'Süss, klebrig und golden wie ein Sommernachmittag.'),
      t('dragonfly-amber', 'Libelle in Bernstein', 'amber', ['#d9822b', '#bff3ff'], 'legendary', 'Ihre Flügel schimmern noch immer in Regenbogenfarben.'),
    ],
  },
  {
    id: 'tri-lake',
    scene: 'mist',
    species: 'triceratops',
    name: 'Kristallsee',
    description: 'So klares Wasser, dass man bis zum Grund sehen kann.',
    steps: 10_000,
    coins: 30,
    theme: ['#1f6f8b', '#8fe0f0'],
    emoji: '🏞️',
    treasures: [
      t('sea-glass', 'Seeglas', 'crystal', ['#4fc3c9', '#d6fbff'], 'common', 'Vom Wasser rund geschliffen und milchig türkis.'),
      t('snail-pearl', 'Schneckenperle', 'shell', ['#f0c4a8', '#fff3ea'], 'rare', 'Ein spiralförmiges Gehäuse mit perlmuttfarbenem Glanz.'),
      t('moon-pebble', 'Mondkiesel', 'moonstone', ['#b9c4ff', '#ffffff'], 'legendary', 'Leuchtet bei Vollmond in sanftem Blau.'),
    ],
  },
  {
    id: 'tri-canyon',
    scene: 'cave',
    species: 'triceratops',
    name: 'Donnerschlucht',
    description: 'Steile Felswände, in denen das Echo jedes Schrittes dröhnt.',
    steps: 12_000,
    coins: 40,
    theme: ['#7a4a2b', '#e8b07a'],
    emoji: '⛰️',
    treasures: [
      t('iron-flower', 'Eisenblume', 'geode', ['#9e6b4a', '#f5c99e'], 'common', 'Ein Gestein, das wie eine Blüte gewachsen ist.'),
      t('storm-feather', 'Sturmfeder', 'feather', ['#5a7bd6', '#d6e2ff'], 'rare', 'Federleicht – und trotzdem tanzt sie im Wind nie davon.'),
      t('lightning-crystal', 'Blitzkristall', 'crystal', ['#ffd000', '#fffbe0'], 'legendary', 'In ihm ist ein echter Blitz eingefroren.'),
    ],
  },

  // ---------------- Langhals: Baumwipfel & Himmel ----------------
  {
    id: 'brachio-canopy',
    scene: 'jungle',
    species: 'brachio',
    name: 'Baumkronen-Pfad',
    description: 'Hoch oben, wo nur Langhälse hinkommen, wachsen die süssesten Blätter.',
    steps: 8_000,
    coins: 20,
    theme: ['#2f6b2f', '#a8e06b'],
    emoji: '🌳',
    treasures: [
      t('gold-leaf', 'Goldblatt', 'leaf', ['#e0b23a', '#fff1a8'], 'common', 'Ein Blatt aus der allerhöchsten Baumkrone – es glänzt wie Gold.'),
      t('nectar-drop', 'Nektartropfen', 'pearl', ['#ffb347', '#fff0d1'], 'rare', 'Ein Tropfen, so süss, dass er nie verdunstet.'),
      t('cloud-resin', 'Wolkenharz', 'resin', ['#dfe9ff', '#ffffff'], 'legendary', 'Weich wie eine Wolke und fast schwerelos.'),
    ],
  },
  {
    id: 'brachio-plateau',
    scene: 'mist',
    species: 'brachio',
    name: 'Sternenplateau',
    description: 'Ein Hochplateau, auf dem nachts die Sterne zum Greifen nah sind.',
    steps: 10_000,
    coins: 30,
    theme: ['#232a5c', '#7d8cf0'],
    emoji: '✨',
    treasures: [
      t('meteorite', 'Meteorit', 'meteor', ['#6b5b5b', '#ffb36b'], 'common', 'Noch ein bisschen warm von seiner Reise durchs All.'),
      t('aurora-crystal', 'Polarlicht-Kristall', 'crystal', ['#4fe0b0', '#c9a6ff'], 'rare', 'In ihm tanzen grüne und violette Lichter.'),
      t('blue-star-shard', 'Blauer Sternensplitter', 'star', ['#6ba8ff', '#e0f0ff'], 'legendary', 'Ein Splitter eines blauen Riesensterns.'),
    ],
  },
  {
    id: 'brachio-forest',
    scene: 'jungle',
    species: 'brachio',
    name: 'Mammutwald',
    description: 'Uralte Bäume, so hoch, dass ihre Spitzen in den Wolken verschwinden.',
    steps: 12_000,
    coins: 40,
    theme: ['#3b4f2a', '#9fbf7a'],
    emoji: '🌲',
    treasures: [
      t('ancient-cone', 'Uralter Zapfen', 'shell', ['#8a5a3b', '#e0b48a'], 'common', 'Der Zapfen eines Baumes, der schon zu Urzeiten alt war.'),
      t('feather-amber', 'Feder in Bernstein', 'amber', ['#e0902a', '#ffffff'], 'rare', 'Eine flauschige Urzeitfeder in honigfarbenem Harz.'),
      t('moon-dew', 'Mondtau', 'moonstone', ['#a8f0ff', '#ffffff'], 'legendary', 'Sammelt sich nur in mondhellen Nächten auf Mammutblättern.'),
    ],
  },
];

export const expeditionsFor = (species: Species) => EXPEDITIONS.filter((e) => e.species === species);
export const expeditionById = (id: string) => EXPEDITIONS.find((e) => e.id === id);
export const treasuresFor = (species: Species) => expeditionsFor(species).flatMap((e) => e.treasures);
export const ALL_TREASURES = EXPEDITIONS.flatMap((e) => e.treasures);
export const treasureById = (id: string) => ALL_TREASURES.find((x) => x.id === id);
