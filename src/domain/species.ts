import type { Mood, Species, Stage } from './types';

export interface SpeciesInfo {
  id: Species;
  label: string;
  tagline: string;
  description: string;
  suggestedName: string;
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
];

export const speciesInfo = (id: Species) => SPECIES.find((s) => s.id === id)!;

export const STAGE_LABELS: Record<Stage, string> = {
  egg: 'Ei',
  cracked: 'Ei mit Riss',
  hatchling: 'Frisch geschlüpft',
  toddler: 'Kleinkind',
  teen: 'Teenager',
  adult: 'Ausgewachsen',
};

export const MOOD_LABELS: Record<Mood, string> = {
  happy: 'Glücklich & voller Energie',
  normal: 'Zufrieden',
  sleepy: 'Noch etwas verschlafen …',
  tired: 'Schlapp & müde',
  sick: 'Krank – braucht Bewegung & Vitamine',
  relaxed: 'Geniesst den Relax-Day in der Hängematte 🌴',
};
