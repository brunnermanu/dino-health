import { emptyStats } from '../domain/dino';
import { emptyProfile } from '../domain/game';
import { STAGE_ORDER, type AppData, type DayLog, type DinoState, type Profile, type Stage } from '../domain/types';

/**
 * Persistence layer. Everything stays on the device (localStorage of the
 * WebView). Swap this module to use IndexedDB or @capacitor/preferences
 * without touching the rest of the app.
 */
const STORAGE_KEY = 'health-dino:v1';

export const defaultAppData = (): AppData => ({
  version: 1,
  dino: null,
  settings: { devMode: false, healthConnected: false, healthSleep: false, devDayOffset: 0, devTimeOfDay: 'auto', remindersEnabled: false, officeReminders: true },
  profile: emptyProfile(),
});

/** Fills in fields added in later app versions. */
function migrateDino(dino: DinoState): DinoState {
  const old: Partial<DayLog> = dino.today;
  const today: DayLog = {
    ...dino.today,
    sleepMinutes: old.sleepMinutes ?? null,
    simulatedSleepMinutes: old.simulatedSleepMinutes ?? null,
    goalCelebrated: old.goalCelebrated ?? false,
    lastActiveAt: old.lastActiveAt ?? null,
    activeStepsMark: old.activeStepsMark ?? 0,
    snoozedUntil: old.snoozedUntil ?? {},
    relaxDay: old.relaxDay ?? false,
  };
  const partial: Partial<DinoState> = dino;
  // Older versions had a single "baby" stage.
  const legacyStage = dino.lastSeenStage as string;
  const lastSeenStage: Stage = STAGE_ORDER.includes(legacyStage as Stage) ? (legacyStage as Stage) : 'toddler';
  return {
    ...dino,
    today,
    lastSeenStage,
    history: dino.history.map((h) => ({
      ...h,
      sleepMinutes: h.sleepMinutes ?? null,
      coinsEarned: h.coinsEarned ?? 0,
      relaxDay: h.relaxDay ?? false,
    })),
    pendingCoins: partial.pendingCoins ?? 0,
    stats: { ...emptyStats(), ...partial.stats },
    questsClaimed: partial.questsClaimed ?? [],
    equipped: partial.equipped ?? {},
    generation: partial.generation ?? 1,
    potentialAnswered: partial.potentialAnswered ?? false,
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAppData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (parsed.version !== 1) return defaultAppData();
    const defaults = defaultAppData();
    return {
      version: 1,
      dino: parsed.dino ? migrateDino(parsed.dino) : null,
      settings: { ...defaults.settings, ...parsed.settings },
      profile: { ...emptyProfile(), ...(parsed.profile as Partial<Profile> | undefined) },
    };
  } catch (error) {
    console.warn('Could not read saved data, starting fresh', error);
    return defaultAppData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Could not save data', error);
  }
}
