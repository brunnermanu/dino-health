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
    scene: 'volcano',
    species: 'trex',
    name: 'Lavafelder',
    description: 'Glühende Lavaflüsse schlängeln sich zwischen schwarzem Basalt hindurch.',
    steps: 12_000,
    coins: 40,
    theme: ['#5a1f14', '#ff8a3d'],
    emoji: '🌋',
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
    scene: 'lagoon',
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
    scene: 'canyon',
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
    scene: 'glacier',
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
    scene: 'mist',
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

  // ---------------- Stegosaurus (geheim): Eis & Feuer ----------------
  {
    id: 'stego-glacier',
    scene: 'glacier',
    species: 'stego',
    name: 'Gletscherpass',
    description: 'Ein Pass aus ewigem Eis, über dem nachts Polarlichter tanzen.',
    steps: 8_000,
    coins: 25,
    theme: ['#1d4e7a', '#9fe3ff'],
    emoji: '🧊',
    treasures: [
      t('frost-plate', 'Frostplatte', 'crystal', ['#8fd8ff', '#f0fbff'], 'common', 'Eine Rückenplatte aus klarem Eis – sie schmilzt nie.'),
      t('aurora-feather', 'Polarlicht-Feder', 'feather', ['#5ff0b8', '#d7b8ff'], 'rare', 'Schimmert grün und violett wie der Himmel über dem Pass.'),
      t('ice-heart', 'Eisherz', 'geode', ['#4fa8ff', '#ffffff'], 'legendary', 'Pocht ganz leise, wenn man es ans Ohr hält.'),
    ],
  },
  {
    id: 'stego-lava',
    scene: 'volcano',
    species: 'stego',
    name: 'Lavaströme',
    description: 'Wo die Erde glüht, lädt der Stegosaurus seine Platten auf.',
    steps: 10_000,
    coins: 35,
    theme: ['#4a160c', '#ffb03a'],
    emoji: '🌋',
    treasures: [
      t('basalt-egg', 'Basalt-Ei', 'pearl', ['#3b3437', '#ff7b3d'], 'common', 'Schwarz, glatt und innen noch ein bisschen warm.'),
      t('ember-amber', 'Glut-Bernstein', 'amber', ['#ff6a1f', '#ffe27a'], 'rare', 'Ein Funke, für immer in Harz gefangen.'),
      t('sun-plate', 'Sonnenplatte', 'star', ['#ffb000', '#fff3b0'], 'legendary', 'Leuchtet so hell wie die Mittagssonne.'),
    ],
  },
  {
    id: 'stego-grotto',
    scene: 'cave',
    species: 'stego',
    name: 'Echo-Grotte',
    description: 'Eine Grotte, in der jeder Schritt tausendfach widerhallt.',
    steps: 12_000,
    coins: 45,
    theme: ['#2a3b5c', '#7fd0c9'],
    emoji: '🔮',
    treasures: [
      t('echo-shell', 'Echomuschel', 'shell', ['#7fd0c9', '#e8fffb'], 'common', 'Flüstert dir die Geräusche der Grotte ins Ohr.'),
      t('night-crystal', 'Nachtkristall', 'crystal', ['#3e4a8c', '#b9c6ff'], 'rare', 'Wird dunkler, je heller es draussen ist.'),
      t('spike-meteor', 'Stachel-Meteorit', 'meteor', ['#5c5470', '#ffcf6b'], 'legendary', 'Hat die Form eines Schwanzstachels – Zufall?'),
    ],
  },

  // ---------------- Parasaurolophus (geheim): Wasser & Nebel ----------------
  {
    id: 'para-lagoon',
    scene: 'lagoon',
    species: 'para',
    name: 'Korallenlagune',
    description: 'Türkises Wasser, warmer Sand und ein Wasserfall, der in die Lagune rauscht.',
    steps: 8_000,
    coins: 25,
    theme: ['#0f6e7a', '#7ff0e0'],
    emoji: '🏝️',
    treasures: [
      t('coral-branch', 'Korallenzweig', 'flower', ['#ff7f8e', '#ffe0e5'], 'common', 'Rosa wie ein Sonnenaufgang über der Lagune.'),
      t('lagoon-pearl', 'Lagunenperle', 'pearl', ['#bff6ff', '#ffffff'], 'rare', 'So rund und glatt, dass sie im Sand davonrollt.'),
      t('song-shell', 'Singende Muschel', 'shell', ['#f6c86b', '#fff6dd'], 'legendary', 'Klingt genau wie der Ruf eines Parasaurolophus.'),
    ],
  },
  {
    id: 'para-mistwood',
    scene: 'mist',
    species: 'para',
    name: 'Nebelwald',
    description: 'Uralte Bäume, zwischen denen der Nebel wie Watte hängt.',
    steps: 10_000,
    coins: 35,
    theme: ['#3d5a52', '#c7e3d6'],
    emoji: '🌲',
    treasures: [
      t('moss-stone', 'Moosstein', 'geode', ['#6fa86a', '#d8f5c4'], 'common', 'Weich wie ein Kissen und immer ein bisschen feucht.'),
      t('mist-horn', 'Nebelhorn', 'feather', ['#a8b8d8', '#ffffff'], 'rare', 'Wer hineinbläst, lässt den Nebel tanzen.'),
      t('ghost-moonstone', 'Geister-Mondstein', 'moonstone', ['#c9d6ff', '#ffffff'], 'legendary', 'Nur im dichtesten Nebel zu finden.'),
    ],
  },
  {
    id: 'para-fern',
    scene: 'jungle',
    species: 'para',
    name: 'Farnschlucht',
    description: 'Ein dichter Farn-Dschungel voller summender Libellen.',
    steps: 12_000,
    coins: 45,
    theme: ['#245c2a', '#b5f07a'],
    emoji: '🌿',
    treasures: [
      t('spiral-fern', 'Spiralfarn', 'leaf', ['#4fb04a', '#d4ffb0'], 'common', 'Ein eingerolltes Farnblatt, perfekt wie eine Schnecke.'),
      t('beetle-amber', 'Käfer in Bernstein', 'amber', ['#d98a2b', '#9cf0a8'], 'rare', 'Ein grün schillernder Käfer aus der Urzeit.'),
      t('crest-resin', 'Kamm-Harz', 'resin', ['#ffd34d', '#fff7d0'], 'legendary', 'Goldenes Harz in Form eines Kopfkamms.'),
    ],
  },

  // ---------------- Ankylosaurus (geheim): Wüste & Glut ----------------
  {
    id: 'ankylo-canyon',
    scene: 'canyon',
    species: 'ankylo',
    name: 'Rote Canyons',
    description: 'Gewaltige Felswände in Rot und Orange, so weit das Auge reicht.',
    steps: 8_000,
    coins: 25,
    theme: ['#8a3a1c', '#ffb36b'],
    emoji: '🏜️',
    treasures: [
      t('desert-rose', 'Wüstenrose', 'flower', ['#e08a5a', '#ffe0c4'], 'common', 'Eine Blüte aus Sand und Kristall.'),
      t('club-geode', 'Keulen-Geode', 'geode', ['#9e5b3a', '#ffd1a1'], 'rare', 'Aussen rau wie ein Panzer, innen funkelnd.'),
      t('sun-meteor', 'Wüstenmeteor', 'meteor', ['#7a4a2b', '#ffde59'], 'legendary', 'Vor Urzeiten mitten in den Canyon gestürzt.'),
    ],
  },
  {
    id: 'ankylo-crater',
    scene: 'volcano',
    species: 'ankylo',
    name: 'Glutkrater',
    description: 'Ein dampfender Krater – nur ein gepanzerter Dino traut sich hinein.',
    steps: 10_000,
    coins: 35,
    theme: ['#3a1410', '#ff6a3d'],
    emoji: '🔥',
    treasures: [
      t('lava-pebble', 'Lavakiesel', 'pearl', ['#c0392b', '#ffb36b'], 'common', 'Rot glühend, aber zum Glück schon abgekühlt.'),
      t('obsidian', 'Obsidian-Splitter', 'crystal', ['#2b2836', '#9b8cff'], 'rare', 'Schwarzes Vulkanglas mit violettem Schimmer.'),
      t('phoenix-feather', 'Phönixfeder', 'feather', ['#ff6a1f', '#ffe066'], 'legendary', 'Ist aus der Asche des Kraters emporgestiegen.'),
    ],
  },
  {
    id: 'ankylo-tundra',
    scene: 'glacier',
    species: 'ankylo',
    name: 'Eiszeit-Tundra',
    description: 'Kalter Wind, endlose Schneefelder und knirschendes Eis unter den Füssen.',
    steps: 12_000,
    coins: 45,
    theme: ['#2f4f6f', '#dff4ff'],
    emoji: '❄️',
    treasures: [
      t('frozen-cone', 'Gefrorener Zapfen', 'shell', ['#8aa8c8', '#ffffff'], 'common', 'Ein Zapfen, eingefroren seit der letzten Eiszeit.'),
      t('snow-crystal', 'Schneekristall', 'star', ['#bfe6ff', '#ffffff'], 'rare', 'Sechs perfekte Zacken – und er schmilzt nie.'),
      t('mammoth-amber', 'Eis-Bernstein', 'amber', ['#e0a04a', '#e8f8ff'], 'legendary', 'Bernstein, umschlossen von uraltem Gletschereis.'),
    ],
  },
];

export const expeditionsFor = (species: Species) => EXPEDITIONS.filter((e) => e.species === species);

/** Free tier: the first two expedition biomes of every species. */
export const isFreeExpedition = (exp: Expedition) => expeditionsFor(exp.species).indexOf(exp) < 2;
export const expeditionById = (id: string) => EXPEDITIONS.find((e) => e.id === id);
export const treasuresFor = (species: Species) => expeditionsFor(species).flatMap((e) => e.treasures);
export const ALL_TREASURES = EXPEDITIONS.flatMap((e) => e.treasures);
export const treasureById = (id: string) => ALL_TREASURES.find((x) => x.id === id);
