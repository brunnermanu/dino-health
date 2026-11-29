import { t } from '../i18n';
import { STAGE_ORDER, type Mood, type Species } from './types';

export interface SpeciesInfo {
  id: Species;
  /** Localised (species.<id>.label) */
  readonly label: string;
  /** Localised (species.<id>.tagline) */
  readonly tagline: string;
  /** Localised (species.<id>.description) */
  readonly description: string;
  /** Localised (species.<id>.suggestedName) */
  readonly suggestedName: string;
  /** Secret species: hidden at the start, only hatch from mystery eggs. */
  secret?: boolean;
}

const species = (id: Species, secret?: boolean): SpeciesInfo => ({
  id,
  ...(secret ? { secret } : {}),
  get label() {
    return t(`species.${id}.label`);
  },
  get tagline() {
    return t(`species.${id}.tagline`);
  },
  get description() {
    return t(`species.${id}.description`);
  },
  get suggestedName() {
    return t(`species.${id}.suggestedName`);
  },
});

export const SPECIES: SpeciesInfo[] = [
  species('trex'),
  species('triceratops'),
  species('brachio'),
  species('stego', true),
  species('para', true),
  species('ankylo', true),
  species('spino', true),
  species('pachy', true),
  species('raptor', true),
];

export const STARTER_SPECIES = SPECIES.filter((s) => !s.secret);
export const SECRET_SPECIES = SPECIES.filter((s) => s.secret);

export const speciesInfo = (id: Species) => SPECIES.find((s) => s.id === id)!;

/**
 * Record whose values are translated on every read (`labels[key]`), so a
 * language switch takes effect without a reload.
 */
function localizedRecord<K extends string>(prefix: string, keys: readonly K[]): Readonly<Record<K, string>> {
  const record = {} as Record<K, string>;
  for (const key of keys) {
    Object.defineProperty(record, key, { enumerable: true, get: () => t(`${prefix}.${key}`) });
  }
  return record;
}

// Record (not array) so the compiler checks that every mood is listed.
const MOODS = Object.keys({ happy: 1, normal: 1, sleepy: 1, tired: 1, sick: 1, relaxed: 1 } satisfies Record<Mood, 1>) as Mood[];

export const STAGE_LABELS = localizedRecord('species.stage', STAGE_ORDER);

/** "Noch 4.200 Schritte …" – what happens when the next stage is reached. */
export const NEXT_STAGE_TEXT = localizedRecord('species.nextStage', STAGE_ORDER);

export const MOOD_LABELS = localizedRecord('species.mood', MOODS);
