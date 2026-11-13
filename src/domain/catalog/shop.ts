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
  name: string;
  description: string;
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

export interface SkinItem extends BaseItem {
  category: 'skin';
  species: Species;
  palette: DinoPalette;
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

const skin = (id: string, species: Species, name: string, description: string, coins: number, palette: DinoPalette): SkinItem => ({
  id,
  category: 'skin',
  species,
  name,
  description,
  prices: [{ coins }],
  premium: true,
  palette,
});

export const SHOP_ITEMS: ShopItem[] = [
  // Accessories – fit every species
  { id: 'acc-sunglasses', category: 'accessory', slot: 'face', kind: 'sunglasses', color: '#2b2836', name: 'Sonnenbrille', description: 'Für coole Dinos und sonnige Spaziergänge.', prices: [{ coins: 120 }, { duplicates: 3 }] },
  { id: 'acc-headband', category: 'accessory', slot: 'head', kind: 'headband', color: '#ef5b6e', name: 'Sport-Stirnband', description: 'Hält den Schweiss aus den Augen – sehr sportlich!', prices: [{ coins: 100 }, { duplicates: 2 }] },
  { id: 'acc-wizard', category: 'accessory', slot: 'head', kind: 'wizardHat', color: '#5a3fb0', name: 'Zauberhut', description: 'Mit echten (gezeichneten) Sternen.', prices: [{ coins: 250 }, { gems: 4 }], premium: true },
  { id: 'acc-flowers', category: 'accessory', slot: 'head', kind: 'flowerCrown', color: '#ff8fb3', name: 'Blütenkranz', description: 'Frisch von der Urzeit-Blumenwiese.', prices: [{ coins: 160 }, { duplicates: 4 }], premium: true },
  { id: 'acc-backpack', category: 'accessory', slot: 'back', kind: 'backpack', color: '#f2a03d', name: 'Expeditions-Rucksack', description: 'Platz für Kristalle, Proviant und Abenteuer.', prices: [{ coins: 180 }], premium: true },
  { id: 'acc-goggles', category: 'accessory', slot: 'face', kind: 'goggles', color: '#3fa9c9', name: 'Abenteuer-Brille', description: 'Gegen Sand, Schnee und Lavafunken.', prices: [{ coins: 200 }, { gems: 3 }], premium: true },

  // Little hats – only found in the 5,000-steps lucky egg
  { id: 'acc-beanie-red', category: 'accessory', slot: 'head', kind: 'beanie', color: '#ef5b6e', name: 'Rote Bommelmütze', description: 'Aus dem Glücks-Ei – kuschelig warm.', prices: [], lootOnly: true },
  { id: 'acc-beanie-blue', category: 'accessory', slot: 'head', kind: 'beanie', color: '#4f8fe0', name: 'Blaue Bommelmütze', description: 'Aus dem Glücks-Ei – passt zu jedem Wetter.', prices: [], lootOnly: true },
  { id: 'acc-beanie-yellow', category: 'accessory', slot: 'head', kind: 'beanie', color: '#ffc93d', name: 'Gelbe Bommelmütze', description: 'Aus dem Glücks-Ei – sonnig gute Laune.', prices: [], lootOnly: true },
  { id: 'acc-beanie-rainbow', category: 'accessory', slot: 'head', kind: 'beanie', color: '#b36bff', name: 'Lila Bommelmütze', description: 'Aus dem Glücks-Ei – sehr selten!', prices: [], lootOnly: true },

  // Species gadgets (secret species)
  { id: 'acc-stego-crown', category: 'accessory', slot: 'head', kind: 'crown', color: '#9fe3ff', species: 'stego', name: 'Eiskristall-Krone', description: 'Für die Königin oder den König des Gletscherpasses.', prices: [{ coins: 300 }, { gems: 5 }] },
  { id: 'acc-para-goggles', category: 'accessory', slot: 'face', kind: 'goggles', color: '#ff8f5a', species: 'para', name: 'Lagunen-Taucherbrille', description: 'Damit sieht man jede Perle am Grund.', prices: [{ coins: 260 }, { duplicates: 5 }] },
  { id: 'acc-ankylo-cape', category: 'accessory', slot: 'back', kind: 'cape', color: '#d64545', species: 'ankylo', name: 'Helden-Umhang', description: 'Flattert heldenhaft im Canyon-Wind.', prices: [{ coins: 280 }, { gems: 5 }] },
  { id: 'acc-trex-cape', category: 'accessory', slot: 'back', kind: 'cape', color: '#5a3fb0', species: 'trex', name: 'Königsumhang', description: 'Für den König der Urzeit.', prices: [{ coins: 260 }], premium: true },
  { id: 'acc-tri-crown', category: 'accessory', slot: 'head', kind: 'crown', color: '#ffd34d', species: 'triceratops', name: 'Goldkrone', description: 'Passt genau zwischen die Hörner.', prices: [{ coins: 280 }], premium: true },
  { id: 'acc-brachio-beanie', category: 'accessory', slot: 'head', kind: 'beanie', color: '#5fd6b0', species: 'brachio', name: 'Wolken-Mütze', description: 'Für die Höhenluft ganz oben.', prices: [{ coins: 150 }] },

  // Skins – per species
  skin('skin-trex-fire', 'trex', 'Feuer-T-Rex', 'Glühend rot wie Lava.', 450, { body: '#ec5b3f', belly: '#ffd27a', dark: '#a8321f', accent: '#ffb000', spot: '#cf4428' }),
  skin('skin-trex-night', 'trex', 'Nacht-T-Rex', 'Dunkel wie der Sternenhimmel.', 500, { body: '#4b4a8a', belly: '#c9c4f0', dark: '#2c2b5c', accent: '#ffd34d', spot: '#3c3b78' }),
  skin('skin-tri-ice', 'triceratops', 'Eis-Triceratops', 'Frostig blau mit Schneeflocken-Kragen.', 450, { body: '#9fd8f5', belly: '#f2fbff', dark: '#5aa5cf', accent: '#ffffff', spot: '#7fc3e8' }),
  skin('skin-tri-blossom', 'triceratops', 'Blüten-Triceratops', 'Rosa wie die Urzeit-Orchidee.', 500, { body: '#f59ac0', belly: '#ffe6f1', dark: '#c9628f', accent: '#7bcf6b', spot: '#e57fab' }),
  skin('skin-brachio-gold', 'brachio', 'Gold-Langhals', 'Glänzt wie das Goldblatt der Baumkronen.', 450, { body: '#e8c04a', belly: '#fff4c2', dark: '#b08a1f', accent: '#ff8f3d', spot: '#d6aa2f' }),
  skin('skin-brachio-aurora', 'brachio', 'Polarlicht-Langhals', 'Grün-violett wie das Nordlicht.', 550, { body: '#5fd6b0', belly: '#e6fff6', dark: '#2f9a7c', accent: '#b38bff', spot: '#45bf99' }),
  skin('skin-stego-frost', 'stego', 'Frost-Stegosaurus', 'Eisblau mit funkelnden Kristallplatten.', 450, { body: '#a8dcf5', belly: '#f2fbff', dark: '#5a9ccf', accent: '#e0f4ff', spot: '#86c6ea' }),
  skin('skin-stego-magma', 'stego', 'Magma-Stegosaurus', 'Dunkler Basalt mit glühenden Platten.', 550, { body: '#4a3b3f', belly: '#c9a89a', dark: '#2b2124', accent: '#ff7b2d', spot: '#3b2e32' }),
  skin('skin-para-coral', 'para', 'Korallen-Parasaurolophus', 'Leuchtend wie das Riff.', 450, { body: '#ff8f8f', belly: '#fff0e6', dark: '#c9585e', accent: '#4fd6c9', spot: '#ef7676' }),
  skin('skin-para-mist', 'para', 'Nebel-Parasaurolophus', 'Silbrig-grau wie der Nebelwald.', 500, { body: '#b8c4d6', belly: '#f2f5fa', dark: '#7d8aa3', accent: '#ffd34d', spot: '#a2b0c6' }),
  skin('skin-ankylo-sand', 'ankylo', 'Sandstein-Ankylosaurus', 'Rot-orange wie die Canyonwände.', 450, { body: '#e0905a', belly: '#ffe3c4', dark: '#a85a2f', accent: '#ffd34d', spot: '#c97a45' }),
  skin('skin-ankylo-jade', 'ankylo', 'Jade-Ankylosaurus', 'Grüner Panzer aus edlem Jade.', 550, { body: '#5fae7f', belly: '#e0f5e6', dark: '#2f7a52', accent: '#f2c94c', spot: '#4b9a6c' }),

  // Snacks – feed your dino (pay with coins or trade in duplicates)
  { id: 'food-fern', category: 'food', emoji: '🥗', energy: 10, health: 3, name: 'Farnsalat', description: '+10 % Energie, +3 Gesundheit für heute.', prices: [{ coins: 30 }, { duplicates: 1 }] },
  { id: 'food-berries', category: 'food', emoji: '🫐', energy: 15, health: 5, name: 'Urzeit-Beeren', description: '+15 % Energie, +5 Gesundheit für heute.', prices: [{ coins: 45 }, { duplicates: 2 }] },
  { id: 'food-starfruit', category: 'food', emoji: '⭐', energy: 30, health: 8, name: 'Sternenfrucht', description: '+30 % Energie, +8 Gesundheit – ein Festmahl!', prices: [{ gems: 2 }, { duplicates: 3 }] },

  // Rest days
  { id: 'relax-ticket', category: 'relax', tokens: 1, name: 'Ruhetag-Marke', description: 'Ein Ruhetag in der Hängematte: unter dem Ziel bleiben, ohne dass dein Dino traurig wird.', prices: [{ coins: 150 }, { duplicates: 3 }], premium: true },
];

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
