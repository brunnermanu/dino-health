import { toDayKey } from '../domain/date';
import { createDino, emptyDay, emptyStats, noCredit } from '../domain/dino';
import { emptyProfile } from '../domain/game';
import { clampStepGoal, STAGE_STEPS, STEP_GOAL } from '../domain/rules';
import { SPECIES } from '../domain/species';
import {
  STAGE_ORDER,
  type Ancestor,
  type AppData,
  type DayLog,
  type DinoState,
  type Profile,
  type Settings,
  type Species,
  type Stage,
  type WorkoutTier,
} from '../domain/types';

/**
 * Persistence layer. Everything stays on the device (localStorage of the
 * WebView) – no login, no backend. Two strictly separated storage profiles:
 * `main` (real data) and `dev` (experimental dino, dev builds only).
 */
export type StorageProfile = 'main' | 'dev';

const STORAGE_KEYS: Record<StorageProfile, string> = {
  main: 'health-dino:v1',
  dev: 'health-dino:dev:v1',
};
const ACTIVE_PROFILE_KEY = 'health-dino:active-profile';

export const defaultSettings = (): Settings => ({
  healthConnected: false,
  healthSleep: false,
  healthWorkouts: false,
  devDayOffset: 0,
  devTimeOfDay: 'auto',
  remindersEnabled: false,
  officeReminders: true,
  stepGoal: STEP_GOAL.default,
  premium: false,
  devPremium: null,
});

export const defaultAppData = (): AppData => ({
  version: 2,
  dino: null,
  settings: defaultSettings(),
  profile: emptyProfile(),
});

const isSpecies = (s: unknown): s is Species => SPECIES.some((x) => x.id === s);

/** Fills in fields added in later app versions. */
function migrateDay(day: Partial<DayLog> & { workouts?: number }, fallbackDate: string): DayLog {
  const base = emptyDay(day.date ?? fallbackDate);
  // v1 counted workouts/stretching breaks together: 1 → stretch, 2 → a 30 min workout + stretch.
  const legacy = day.workouts ?? 0;
  return {
    ...base,
    ...day,
    workoutMinutes: (day.workoutMinutes ?? (legacy >= 2 ? 30 : 0)) as WorkoutTier,
    stretches: day.stretches ?? Math.min(legacy, 1),
    syncedWorkoutMinutes: day.syncedWorkoutMinutes ?? 0,
    syncedStretches: day.syncedStretches ?? 0,
    sleepMinutes: day.sleepMinutes ?? null,
    simulatedSleepMinutes: day.simulatedSleepMinutes ?? null,
    snoozedUntil: day.snoozedUntil ?? {},
    credited: { ...noCredit(), ...day.credited },
  };
}

function migrateDino(raw: Partial<DinoState> & Record<string, unknown>, fallbackDate: string): DinoState | null {
  if (!isSpecies(raw.species)) return null;
  const base = createDino(raw.species, raw.name ?? 'Dino', fallbackDate, raw.id);
  // Older versions had a single "baby" stage.
  const legacyStage = raw.lastSeenStage as string | undefined;
  const lastSeenStage: Stage = STAGE_ORDER.includes(legacyStage as Stage) ? (legacyStage as Stage) : 'toddler';
  return {
    ...base,
    ...raw,
    id: raw.id ?? base.id,
    today: migrateDay(raw.today ?? {}, fallbackDate),
    lastSeenStage,
    history: (raw.history ?? []).map((h) => {
      const old = h as typeof h & { workouts?: number };
      return {
        ...h,
        sleepMinutes: h.sleepMinutes ?? null,
        coinsEarned: h.coinsEarned ?? 0,
        relaxDay: h.relaxDay ?? false,
        workoutMinutes: h.workoutMinutes ?? (old.workouts ? 30 : 0),
      };
    }),
    pendingCoins: raw.pendingCoins ?? 0,
    stats: { ...emptyStats(), ...raw.stats },
    questsClaimed: raw.questsClaimed ?? [],
    equipped: raw.equipped ?? {},
    generation: raw.generation ?? 1,
    mastered: raw.mastered ?? false,
    restDate: raw.restDate ?? null,
    expedition: raw.expedition ?? null,
  } as DinoState;
}

/** v1 ancestors become master dinos in the roster (they keep strolling in the background). */
function ancestorToDino(a: Ancestor, date: string): DinoState | null {
  if (!isSpecies(a.species)) return null;
  return {
    ...createDino(a.species, a.name, date, `ancestor-${a.retiredAt}`),
    settledSteps: STAGE_STEPS.adult,
    xp: 1_800,
    lastSeenStage: 'adult',
    equipped: a.equipped ?? {},
    generation: a.generation,
    mastered: true,
    masteredAt: a.retiredAt,
  };
}

type RawProfile = Partial<Profile> & { ancestors?: Ancestor[]; expedition?: unknown };

/**
 * Turns any saved state (v1 or v2, from localStorage or a backup file) into
 * valid current AppData. Throws if it isn't a Health Dino save at all.
 */
export function parseAppData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Keine gültige Spielstand-Datei.');
  const parsed = raw as { version?: number; dino?: unknown; settings?: Partial<Settings>; profile?: RawProfile };
  if (parsed.version !== 1 && parsed.version !== 2) throw new Error('Unbekannte Spielstand-Version.');
  const today = toDayKey(new Date());
  const defaults = defaultAppData();
  const rawProfile: RawProfile = parsed.profile ?? {};
  const { ancestors = [], expedition: _legacyExpedition, ...profileRest } = rawProfile;
  void _legacyExpedition;

  const dino = parsed.dino ? migrateDino(parsed.dino as DinoState & Record<string, unknown>, today) : null;
  const roster = [
    ...(rawProfile.roster ?? []).map((d) => migrateDino(d as DinoState & Record<string, unknown>, today)),
    ...ancestors.map((a) => ancestorToDino(a, today)),
  ].filter((d): d is DinoState => !!d);

  const profile: Profile = {
    ...emptyProfile(),
    ...profileRest,
    roster,
    restWeek: { ...emptyProfile().restWeek, ...rawProfile.restWeek },
    freeSpecies: rawProfile.freeSpecies ?? dino?.species ?? roster[0]?.species ?? null,
  };
  const settings: Settings = { ...defaults.settings, ...parsed.settings };
  settings.stepGoal = clampStepGoal(settings.stepGoal);
  // Dev-only switches never survive in a production build.
  if (!import.meta.env.DEV) settings.devPremium = null;
  return { version: 2, dino, settings, profile };
}

/** Which storage profile is active (always `main` in production builds). */
export function activeStorageProfile(): StorageProfile {
  if (!import.meta.env.DEV) return 'main';
  return localStorage.getItem(ACTIVE_PROFILE_KEY) === 'dev' ? 'dev' : 'main';
}

export function setActiveStorageProfile(profile: StorageProfile): void {
  if (import.meta.env.DEV) localStorage.setItem(ACTIVE_PROFILE_KEY, profile);
}

export function loadAppData(profile: StorageProfile = activeStorageProfile()): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[profile]);
    if (!raw) return defaultAppData();
    const data = parseAppData(JSON.parse(raw));
    // Time jumps only exist in the dev profile – the main profile always runs on the real date.
    // Time travel and the premium override only exist in the dev profile – the main
    // profile always runs on the real date (clean Health Connect sync) and the real purchase.
    if (profile === 'main') data.settings = { ...data.settings, devDayOffset: 0, devTimeOfDay: 'auto', devPremium: null };
    return data;
  } catch (error) {
    console.warn('Could not read saved data, starting fresh', error);
    return defaultAppData();
  }
}

export function saveAppData(data: AppData, profile: StorageProfile = activeStorageProfile()): void {
  try {
    localStorage.setItem(STORAGE_KEYS[profile], JSON.stringify(data));
  } catch (error) {
    console.error('Could not save data', error);
  }
}

/** "App zurücksetzen": deletes all local data of this profile. */
export function clearAppData(profile: StorageProfile = activeStorageProfile()): void {
  localStorage.removeItem(STORAGE_KEYS[profile]);
}
