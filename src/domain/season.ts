/**
 * Seasons and "growth" of the home meadow.
 *
 * - The season is derived from the device clock plus a hemisphere guess that only
 *   uses the device time zone (and the locale region as a fallback hint) – no
 *   location permission, no network.
 * - The meadow starts plain and gets new details the more days of progress the
 *   player has (see GROWTH_STEPS).
 */
import type { AppData, DinoState } from './types';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Hemisphere = 'north' | 'south';

export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

/** Time zone prefixes that lie (almost) completely in the southern hemisphere. */
const SOUTHERN_TZ_PREFIXES = ['Australia/', 'Antarctica/', 'America/Argentina/'];

/** Individual southern time zones (IANA ids, incl. a few common aliases). */
const SOUTHERN_TZ = new Set([
  // Oceania / Pacific
  'Pacific/Auckland', 'Pacific/Chatham', 'Pacific/Fiji', 'Pacific/Tongatapu', 'Pacific/Apia',
  'Pacific/Noumea', 'Pacific/Efate', 'Pacific/Port_Moresby', 'Pacific/Guadalcanal',
  'Pacific/Tahiti', 'Pacific/Rarotonga', 'Pacific/Easter', 'Pacific/Norfolk', 'Pacific/Niue',
  'Pacific/Pago_Pago', 'Pacific/Gambier', 'Pacific/Marquesas', 'Pacific/Pitcairn', 'Pacific/Wallis',
  'Pacific/Funafuti', 'Pacific/Fakaofo', 'Pacific/Bougainville', 'Pacific/Galapagos',
  'NZ', 'NZ-CHAT', 'Antarctica/McMurdo',
  // South America
  'America/Santiago', 'America/Punta_Arenas', 'America/Sao_Paulo', 'America/Montevideo',
  'America/Asuncion', 'America/La_Paz', 'America/Lima', 'America/Guayaquil', 'America/Bahia',
  'America/Belem', 'America/Fortaleza', 'America/Recife', 'America/Maceio', 'America/Araguaina',
  'America/Cuiaba', 'America/Campo_Grande', 'America/Manaus', 'America/Porto_Velho',
  'America/Rio_Branco', 'America/Eirunepe', 'America/Santarem', 'America/Noronha',
  'America/Buenos_Aires', 'America/Cordoba', 'America/Mendoza', 'America/Catamarca',
  'America/Jujuy', 'America/Rosario', 'Brazil/East', 'Brazil/West', 'Brazil/Acre',
  'Brazil/DeNoronha', 'Chile/Continental', 'Chile/EasterIsland',
  'Atlantic/Stanley', 'Atlantic/South_Georgia', 'Atlantic/St_Helena',
  // Africa
  'Africa/Johannesburg', 'Africa/Maputo', 'Africa/Windhoek', 'Africa/Harare', 'Africa/Lusaka',
  'Africa/Gaborone', 'Africa/Maseru', 'Africa/Mbabane', 'Africa/Blantyre', 'Africa/Lubumbashi',
  'Africa/Luanda', 'Africa/Dar_es_Salaam', 'Africa/Kigali', 'Africa/Bujumbura', 'Africa/Kinshasa',
  'Africa/Brazzaville', 'Africa/Nairobi',
  // Indian Ocean
  'Indian/Mauritius', 'Indian/Reunion', 'Indian/Antananarivo', 'Indian/Mayotte', 'Indian/Comoro',
  'Indian/Cocos', 'Indian/Christmas', 'Indian/Kerguelen', 'Indian/Chagos',
  // South-East Asia (south of the equator)
  'Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Dili',
]);

/** Locale regions (ISO 3166) in the southern hemisphere – used only as a fallback hint. */
const SOUTHERN_REGIONS = new Set([
  'AU', 'NZ', 'ZA', 'AR', 'CL', 'UY', 'PY', 'BO', 'PE', 'BR', 'NA', 'BW', 'LS', 'SZ', 'MZ',
  'ZW', 'ZM', 'MW', 'MG', 'MU', 'RE', 'AO', 'FJ', 'PG', 'NC', 'TO', 'WS', 'FK',
]);

export function isSouthernTimeZone(timeZone: string): boolean {
  return SOUTHERN_TZ.has(timeZone) || SOUTHERN_TZ_PREFIXES.some((p) => timeZone.startsWith(p));
}

/** Region part of a BCP 47 tag ("en-AU" → "AU", "pt_BR" → "BR", "de" → null). */
function localeRegion(language: string): string | null {
  const parts = language.replace(/_/g, '-').split('-');
  for (const part of parts.slice(1)) {
    if (/^[A-Za-z]{2}$/.test(part)) return part.toUpperCase();
  }
  return null;
}

/** Time zones that don't say anything about the location. */
function isUninformativeTimeZone(timeZone: string): boolean {
  return !timeZone || timeZone === 'UTC' || timeZone === 'GMT' || timeZone.startsWith('Etc/');
}

/**
 * Guesses the hemisphere of the device.
 * 1. Device time zone in a southern region → south.
 * 2. Time zone unknown / UTC-like → the locale region (e.g. `en-AU`, `pt-BR`) decides.
 * 3. Otherwise north.
 * The arguments are only for tests; by default the device values are used.
 */
export function detectHemisphere(
  timeZone: string = deviceTimeZone(),
  language: string = deviceLanguage(),
): Hemisphere {
  if (isSouthernTimeZone(timeZone)) return 'south';
  if (isUninformativeTimeZone(timeZone)) {
    const region = localeRegion(language);
    if (region && SOUTHERN_REGIONS.has(region)) return 'south';
  }
  return 'north';
}

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
}

function deviceLanguage(): string {
  return typeof navigator !== 'undefined' ? (navigator.language ?? '') : '';
}

/**
 * Meteorological season: Mar–May spring, Jun–Aug summer, Sep–Nov autumn,
 * Dec–Feb winter (northern hemisphere); shifted by six months in the south.
 */
export function seasonOf(date: Date, hemisphere: Hemisphere = 'north'): Season {
  const month = (date.getMonth() + (hemisphere === 'south' ? 6 : 0)) % 12;
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

/** Season of the device right now. */
export function currentSeason(now: Date = new Date()): Season {
  return seasonOf(now, detectHemisphere());
}

/** A detail of the meadow and the number of progress days that unlocks it. */
export interface GrowthStep {
  days: number;
  detail: GrowthDetail;
}

export type GrowthDetail =
  | 'grass'
  | 'stones'
  | 'bush'
  | 'flowers'
  | 'tree'
  | 'mushrooms'
  | 'pond'
  | 'bush2'
  | 'bigTree'
  | 'forest'
  | 'birds';

/**
 * Balancing table: level n (1-based) is reached at `GROWTH_STEPS[n - 1].days`
 * days of progress. Level 0 = plain meadow. Must be sorted by `days`.
 */
export const GROWTH_STEPS: readonly GrowthStep[] = [
  { days: 1, detail: 'grass' },
  { days: 3, detail: 'stones' },
  { days: 5, detail: 'bush' },
  { days: 8, detail: 'flowers' },
  { days: 12, detail: 'tree' },
  { days: 17, detail: 'mushrooms' },
  { days: 23, detail: 'pond' },
  { days: 30, detail: 'bush2' },
  { days: 38, detail: 'bigTree' },
  { days: 48, detail: 'forest' },
  { days: 60, detail: 'birds' },
];

export const MAX_GROWTH = GROWTH_STEPS.length;

/** Days of progress → growth level 0..MAX_GROWTH. */
export function growthLevel(days: number): number {
  let level = 0;
  for (const step of GROWTH_STEPS) {
    if (days >= step.days) level++;
    else break;
  }
  return level;
}

/** Is `detail` unlocked at growth level `growth`? */
export function hasDetail(growth: number, detail: GrowthDetail): boolean {
  const index = GROWTH_STEPS.findIndex((s) => s.detail === detail);
  return index >= 0 && growth > index;
}

function dinoDays(dino: DinoState): number {
  // history is capped (60 entries) – goalDays is a lifetime counter and every goal
  // day is a settled day, so it is a valid lower bound once the history is full.
  return Math.max(dino.history.length, dino.stats?.goalDays ?? 0);
}

/**
 * Days of progress for the meadow growth: settled days summed over the active
 * dino and all roster dinos (paused + mastered). Per dino the larger of
 * `history.length` (capped at 60) and the lifetime `stats.goalDays` is used.
 * Pass the result through `growthLevel()` to get the backdrop level.
 */
export function progressDays(data: AppData): number {
  let days = data.dino ? dinoDays(data.dino) : 0;
  for (const dino of data.profile?.roster ?? []) {
    if (data.dino && dino.id === data.dino.id) continue;
    days += dinoDays(dino);
  }
  return days;
}
