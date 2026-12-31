import { toDayKey } from '../domain/date';
import { createDino, emptyDay, emptyStats, lifetimeSteps, noCredit } from '../domain/dino';
import { migrateLegacyExpedition } from '../domain/expedition';
import { detectLang, isLang, t } from '../i18n';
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
 * WebView, mirrored to a file on Android – see mirror.ts) – no login, no backend.
 * Two strictly separated storage profiles: `main` (real data) and `dev`
 * (experimental dino, dev builds only).
 *
 * UPDATE SAFETY – rules for every future app version:
 *  1. Never rename or remove a stored field. Only ADD optional fields.
 *  2. Every new field gets a default in `migrateDay` / `migrateDino` / `parseAppData`.
 *  3. Non-trivial data conversions are bumped in CURRENT_SCHEMA and guarded by
 *     `schema < n`, so they run exactly once.
 *  4. Add a fixture of the old format to storage.test.ts (it must still load).
 *  5. The storage key `health-dino:v1` never changes.
 * A save that can't be parsed is NEVER overwritten: it is copied to a rescue key first.
 */
export type StorageProfile = 'main' | 'dev';

const STORAGE_KEYS: Record<StorageProfile, string> = {
  main: 'health-dino:v1',
  dev: 'health-dino:dev:v1',
};
const ACTIVE_PROFILE_KEY = 'health-dino:active-profile';

/**
 * Additive migrations so far:
 *  2 – roster, profile (v1 → v2 format)
 *  3 – timestamp-based expedition tracking, per-day step goal in the history,
 *      workoutDays stat, per-game high scores, UI language
 */
export const CURRENT_SCHEMA = 3;

export const defaultSettings = (): Settings => ({
  healthConnected: false,
  healthSleep: false,
  healthWorkouts: false,
  devDayOffset: 0,
  devTimeOfDay: 'auto',
  remindersEnabled: false,
  officeReminders: true,
  stepGoal: STEP_GOAL.default,
  language: detectLang(),
  premium: false,
  devPremium: null,
});

export const defaultAppData = (): AppData => ({
  version: 2,
  schema: CURRENT_SCHEMA,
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

interface MigrationContext {
  schema: number;
  /** Goal from the settings – best guess for history days saved without their own goal. */
  stepGoal: number;
}

function migrateDino(raw: Partial<DinoState> & Record<string, unknown>, fallbackDate: string, ctx: MigrationContext): DinoState | null {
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
        stepGoal: h.stepGoal ?? ctx.stepGoal,
      };
    }),
    pendingCoins: raw.pendingCoins ?? 0,
    stats: {
      ...emptyStats(),
      ...raw.stats,
      // Schema 3: real workouts are counted separately (best guess from the kept history).
      workoutDays: raw.stats?.workoutDays ?? (raw.history ?? []).filter((h) => (h.workoutMinutes ?? 0) >= 30).length,
    },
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
  if (!raw || typeof raw !== 'object') throw new Error(t('backup.error.invalid'));
  const parsed = raw as { version?: number; dino?: unknown; settings?: Partial<Settings>; profile?: RawProfile };
  if (parsed.version !== 1 && parsed.version !== 2) throw new Error(t('backup.error.version'));
  const today = toDayKey(new Date());
  const defaults = defaultAppData();
  const rawProfile: RawProfile = parsed.profile ?? {};
  const { ancestors = [], expedition: _legacyExpedition, ...profileRest } = rawProfile;
  void _legacyExpedition;

  const schema = typeof (parsed as { schema?: unknown }).schema === 'number' ? (parsed as { schema: number }).schema : 2;
  const ctx: MigrationContext = { schema, stepGoal: clampStepGoal(parsed.settings?.stepGoal ?? STEP_GOAL.default) };

  let dino = parsed.dino ? migrateDino(parsed.dino as DinoState & Record<string, unknown>, today, ctx) : null;
  // Schema 3: running expedition of the active dino → timestamp-based tracking (keeps its progress).
  if (dino?.expedition?.status === 'active' && !dino.expedition.startedAt) {
    const legacy = Math.max(0, lifetimeSteps(dino) - (dino.expedition.baseline ?? 0));
    dino = { ...dino, expedition: migrateLegacyExpedition(dino.expedition, legacy, dino.today) };
  }
  const roster = [
    ...(rawProfile.roster ?? []).map((d) => migrateDino(d as DinoState & Record<string, unknown>, today, ctx)),
    ...ancestors.map((a) => ancestorToDino(a, today)),
  ].filter((d): d is DinoState => !!d);

  const profile: Profile = {
    ...emptyProfile(),
    ...profileRest,
    roster,
    restWeek: { ...emptyProfile().restWeek, ...rawProfile.restWeek },
    minigameHighScores: {
      runner: rawProfile.minigameHighScore ?? 0,
      ...rawProfile.minigameHighScores,
    },
    freeSpecies: rawProfile.freeSpecies ?? dino?.species ?? roster[0]?.species ?? null,
  };
  const settings: Settings = { ...defaults.settings, ...parsed.settings };
  settings.stepGoal = clampStepGoal(settings.stepGoal);
  if (!isLang(settings.language)) settings.language = detectLang();
  // Dev-only switches never survive in a production build.
  if (!import.meta.env.DEV) {
    settings.devPremium = null;
    settings.devAllGames = null;
    settings.devSeason = null;
    settings.devGrowth = null;
  }
  return { version: 2, schema: CURRENT_SCHEMA, dino, settings, profile };
}

/** Which storage profile is active (always `main` in production builds). */
export function activeStorageProfile(): StorageProfile {
  if (!import.meta.env.DEV) return 'main';
  return localStorage.getItem(ACTIVE_PROFILE_KEY) === 'dev' ? 'dev' : 'main';
}

export function setActiveStorageProfile(profile: StorageProfile): void {
  if (import.meta.env.DEV) localStorage.setItem(ACTIVE_PROFILE_KEY, profile);
}

/** Keeps an untouched copy of a save (before a migration or when it can't be read). */
function stash(profile: StorageProfile, suffix: string, raw: string): void {
  try {
    const key = `${STORAGE_KEYS[profile]}:${suffix}`;
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
  } catch {
    // Storage full – the original stays in place anyway (see saveAppData guard).
  }
}

/** Set when the stored save could not be read – it must not be overwritten. */
const unreadable = new Set<StorageProfile>();

export function loadAppData(profile: StorageProfile = activeStorageProfile()): AppData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEYS[profile]);
    if (!raw) return defaultAppData();
    const json = JSON.parse(raw) as { schema?: number };
    // Before an app update migrates the save for the first time, keep the old version.
    if ((json.schema ?? 2) < CURRENT_SCHEMA) stash(profile, `pre-schema-${CURRENT_SCHEMA}`, raw);
    const data = parseAppData(json);
    // Time jumps only exist in the dev profile – the main profile always runs on the real date.
    // Time travel and the premium override only exist in the dev profile – the main
    // profile always runs on the real date (clean Health Connect sync) and the real purchase.
    if (profile === 'main') data.settings = { ...data.settings, devDayOffset: 0, devTimeOfDay: 'auto', devPremium: null, devSeason: null, devGrowth: null };
    return data;
  } catch (error) {
    console.warn('Could not read saved data – keeping a rescue copy', error);
    if (raw) {
      stash(profile, `rescue-${Date.now()}`, raw);
      unreadable.add(profile);
    }
    return defaultAppData();
  }
}

export function saveAppData(data: AppData, profile: StorageProfile = activeStorageProfile()): void {
  // Never replace an unreadable (maybe newer-format) save with an empty game.
  if (unreadable.has(profile) && !data.dino && data.profile.roster.length === 0) return;
  unreadable.delete(profile);
  try {
    localStorage.setItem(STORAGE_KEYS[profile], JSON.stringify(data));
  } catch (error) {
    console.error('Could not save data', error);
  }
}

/** "App zurücksetzen": deletes all local data of this profile. */
export function clearAppData(profile: StorageProfile = activeStorageProfile()): void {
  unreadable.delete(profile);
  localStorage.removeItem(STORAGE_KEYS[profile]);
}

export const storageKey = (profile: StorageProfile) => STORAGE_KEYS[profile];
