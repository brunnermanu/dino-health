import type { Mood, Species, Stage } from './types';

export interface SpeciesInfo {
  id: Species;
  label: string;
  tagline: string;
  description: string;
  suggestedName: string;
  /** Secret species: hidden at the start, only hatch from mystery eggs. */
  secret?: boolean;
}

export const SPECIES: SpeciesInfo[] = [
  {
    id: 'trex',
    label: 'T-Rex',
    tagline: 'Das Kraftpaket',
    description: 'Laut, stark und immer hungrig nach dem nächsten Schritt.',
    suggestedName: 'Rexi',
  },
  {
    id: 'triceratops',
    label: 'Triceratops',
    tagline: 'Der Unerschütterliche',
    description: 'Gemütlich, aber stur – lässt sich von nichts aufhalten.',
    suggestedName: 'Trixi',
  },
  {
    id: 'brachio',
    label: 'Langhals',
    tagline: 'Der Ausdauernde',
    description: 'Hat immer den Überblick und läuft und läuft und läuft …',
    suggestedName: 'Longi',
  },
  {
    id: 'stego',
    label: 'Stegosaurus',
    tagline: 'Der Plattenpanzer',
    description: 'Trägt glühende Rückenplatten und liebt eisige Abenteuer.',
    suggestedName: 'Steggi',
    secret: true,
  },
  {
    id: 'para',
    label: 'Parasaurolophus',
    tagline: 'Der Trompeter',
    description: 'Tutet mit seinem Kopfkamm durch Lagunen und Nebelwälder.',
    suggestedName: 'Tuti',
    secret: true,
  },
  {
    id: 'ankylo',
    label: 'Ankylosaurus',
    tagline: 'Der Keulenschwinger',
    description: 'Gepanzert wie eine Burg, mit einer Keule am Schwanz.',
    suggestedName: 'Anki',
    secret: true,
  },
];

export const STARTER_SPECIES = SPECIES.filter((s) => !s.secret);
export const SECRET_SPECIES = SPECIES.filter((s) => s.secret);

export const speciesInfo = (id: Species) => SPECIES.find((s) => s.id === id)!;

export const STAGE_LABELS: Record<Stage, string> = {
  egg: 'Ei',
  cracked: 'Ei mit Rissen',
  hatchling: 'Baby',
  toddler: 'Kind',
  teen: 'Teenager',
  adult: 'Ausgewachsen',
};

/** "Noch 4.200 Schritte …" – what happens when the next stage is reached. */
export const NEXT_STAGE_TEXT: Record<Stage, string> = {
  egg: 'bis zum Ei',
  cracked: 'bis das Ei Risse bekommt',
  hatchling: 'bis zum Schlüpfen',
  toddler: 'bis zum Kind',
  teen: 'bis zum Teenager',
  adult: 'bis zum Erwachsenen',
};

export const MOOD_LABELS: Record<Mood, string> = {
  happy: 'Glücklich & voller Energie',
  normal: 'Zufrieden',
  sleepy: 'Noch etwas verschlafen …',
  tired: 'Schlapp & müde',
  sick: 'Krank – braucht Bewegung & Vitamine',
  relaxed: 'Geniesst den Ruhetag in der Hängematte 🍹',
};
