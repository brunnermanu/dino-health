import type { AccessorySlot, DinoPalette, Species } from '../types';

export type ShopCategory = 'accessory' | 'skin' | 'relax';

interface BaseItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: ShopCategory;
}

export type AccessoryKind = 'sunglasses' | 'headband' | 'wizardHat' | 'backpack' | 'flowerCrown';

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

export interface RelaxItem extends BaseItem {
  category: 'relax';
  tokens: number;
}

export type ShopItem = AccessoryItem | SkinItem | RelaxItem;

export const SHOP_ITEMS: ShopItem[] = [
  // Accessories – fit every species
  { id: 'acc-sunglasses', category: 'accessory', slot: 'face', kind: 'sunglasses', color: '#2b2836', name: 'Sonnenbrille', description: 'Für coole Dinos und sonnige Spaziergänge.', price: 120 },
  { id: 'acc-headband', category: 'accessory', slot: 'head', kind: 'headband', color: '#ef5b6e', name: 'Sport-Stirnband', description: 'Hält den Schweiss aus den Augen – sehr sportlich!', price: 100 },
  { id: 'acc-wizard', category: 'accessory', slot: 'head', kind: 'wizardHat', color: '#5a3fb0', name: 'Zauberhut', description: 'Mit echten (gezeichneten) Sternen.', price: 250 },
  { id: 'acc-flowers', category: 'accessory', slot: 'head', kind: 'flowerCrown', color: '#ff8fb3', name: 'Blütenkranz', description: 'Frisch von der Urzeit-Blumenwiese.', price: 160 },
  { id: 'acc-backpack', category: 'accessory', slot: 'back', kind: 'backpack', color: '#f2a03d', name: 'Expeditions-Rucksack', description: 'Platz für Kristalle, Proviant und Abenteuer.', price: 180 },

  // Skins – per species
  {
    id: 'skin-trex-fire', category: 'skin', species: 'trex', name: 'Feuer-T-Rex', description: 'Glühend rot wie Lava.', price: 450,
    palette: { body: '#ec5b3f', belly: '#ffd27a', dark: '#a8321f', accent: '#ffb000', spot: '#cf4428' },
  },
  {
    id: 'skin-trex-night', category: 'skin', species: 'trex', name: 'Nacht-T-Rex', description: 'Dunkel wie der Sternenhimmel.', price: 500,
    palette: { body: '#4b4a8a', belly: '#c9c4f0', dark: '#2c2b5c', accent: '#ffd34d', spot: '#3c3b78' },
  },
  {
    id: 'skin-tri-ice', category: 'skin', species: 'triceratops', name: 'Eis-Triceratops', description: 'Frostig blau mit Schneeflocken-Kragen.', price: 450,
    palette: { body: '#9fd8f5', belly: '#f2fbff', dark: '#5aa5cf', accent: '#ffffff', spot: '#7fc3e8' },
  },
  {
    id: 'skin-tri-blossom', category: 'skin', species: 'triceratops', name: 'Blüten-Triceratops', description: 'Rosa wie die Urzeit-Orchidee.', price: 500,
    palette: { body: '#f59ac0', belly: '#ffe6f1', dark: '#c9628f', accent: '#7bcf6b', spot: '#e57fab' },
  },
  {
    id: 'skin-brachio-gold', category: 'skin', species: 'brachio', name: 'Gold-Langhals', description: 'Glänzt wie das Goldblatt der Baumkronen.', price: 450,
    palette: { body: '#e8c04a', belly: '#fff4c2', dark: '#b08a1f', accent: '#ff8f3d', spot: '#d6aa2f' },
  },
  {
    id: 'skin-brachio-aurora', category: 'skin', species: 'brachio', name: 'Polarlicht-Langhals', description: 'Grün-violett wie das Nordlicht.', price: 550,
    palette: { body: '#5fd6b0', belly: '#e6fff6', dark: '#2f9a7c', accent: '#b38bff', spot: '#45bf99' },
  },

  // Relax
  { id: 'relax-ticket', category: 'relax', tokens: 1, name: 'Pausentags-Ticket', description: 'Ein Relax-Day: unter dem Ziel bleiben, ohne dass dein Dino traurig wird.', price: 150 },
];

export const shopItemById = (id: string) => SHOP_ITEMS.find((i) => i.id === id);

export const isAccessory = (i: ShopItem | undefined): i is AccessoryItem => i?.category === 'accessory';
export const isSkin = (i: ShopItem | undefined): i is SkinItem => i?.category === 'skin';

/** Duplicate treasures needed for one relax berry. */
export const BERRY_COST_DUPLICATES = 3;
