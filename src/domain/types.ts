export type Species = 'trex' | 'triceratops' | 'brachio';

/** Colours of a dino (default look or a shop skin). */
export interface DinoPalette {
  body: string;
  belly: string;
  dark: string;
  accent: string;
  spot: string;
}

/**
 * Growth stages in order:
 * egg → cracked egg → hatchling (sits in its shell) → toddler → teen → adult
 */
export type Stage = 'egg' | 'cracked' | 'hatchling' | 'toddler' | 'teen' | 'adult';

export const STAGE_ORDER: Stage[] = ['egg', 'cracked', 'hatchling', 'toddler', 'teen', 'adult'];

/**
 * Long-term condition of the dino. `sleepy` = slept badly and is not fully awake yet,
 * `relaxed` = enjoys an active relax day (never sad or sick on that day).
 */
export type Mood = 'happy' | 'normal' | 'sleepy' | 'tired' | 'sick' | 'relaxed';

/** The three reminder types (in-app speech bubble + Android notification). */
export type ReminderKind = 'fruit' | 'desk' | 'walk';

/** Activity of a single calendar day (local time). */
export interface DayLog {
  /** Local date key, format YYYY-MM-DD */
  date: string;
  /** Steps reported by Health Connect (absolute value for the day). */
  healthSteps: number;
  /** Steps added manually via dev mode. */
  simulatedSteps: number;
  /** Minutes slept in the night *before* this day (Health Connect), null = unknown. */
  sleepMinutes: number | null;
  /** Dev mode override for sleepMinutes. */
  simulatedSleepMinutes: number | null;
  fruit: number;
  workouts: number;
  /** The celebration for reaching today's goal has been played. */
  goalCelebrated: boolean;
  /** Last time new steps (or a workout) were detected – basis for the desk reminder. ISO string. */
  lastActiveAt: string | null;
  /** Step count at `lastActiveAt` */
  activeStepsMark: number;
  /** Reminders the user postponed, with the time until they stay quiet (ISO). */
  snoozedUntil: Partial<Record<ReminderKind, string>>;
  /** A relax day is active – missing the step goal has no consequences today. */
  relaxDay: boolean;
}

/** A finished (settled) day kept for the history view. */
export interface DayRecord {
  date: string;
  steps: number;
  fruit: number;
  workouts: number;
  sleepMinutes: number | null;
  goalReached: boolean;
  xpEarned: number;
  coinsEarned: number;
  relaxDay: boolean;
}

/** Lifetime counters of one dino (generation) – used for side quests. */
export interface DinoStats {
  fruit: number;
  workouts: number;
  goalDays: number;
  bestSteps: number;
  bestStreak: number;
  goodSleepNights: number;
  expeditions: number;
  relaxDays: number;
}

export type AccessorySlot = 'head' | 'face' | 'back';

/** What the dino is wearing. Values are shop item ids. */
export interface Equipped {
  head?: string;
  face?: string;
  back?: string;
  skin?: string;
}

export interface DinoState {
  species: Species;
  name: string;
  createdAt: string;
  /** XP from all settled days (today's XP is derived live). */
  xp: number;
  /** Steps of all settled days (today's steps are derived live). */
  settledSteps: number;
  /** 0..100 – energy carried over from yesterday (used when no sleep data is known). */
  energy: number;
  /** 0..100 */
  health: number;
  /** Consecutive settled days below the step goal. */
  missedDays: number;
  /** Consecutive settled days with the step goal reached. */
  streak: number;
  today: DayLog;
  history: DayRecord[];
  /** Last stage the user has seen – used to trigger the evolution celebration. */
  lastSeenStage: Stage;
  /** Coins from settled days, moved to the profile wallet on the next sync. */
  pendingCoins: number;
  stats: DinoStats;
  /** Ids of side quests whose reward was collected. */
  questsClaimed: string[];
  equipped: Equipped;
  /** 1 = first dino, 2 = first rebirth, … */
  generation: number;
  /** The user answered the "full potential reached" question (kept the dino). */
  potentialAnswered: boolean;
}

/** A previous generation – still strolls around in the background. */
export interface Ancestor {
  species: Species;
  name: string;
  generation: number;
  equipped: Equipped;
  retiredAt: string;
}

export interface ActiveExpedition {
  id: string;
  /** Day the expedition takes place (YYYY-MM-DD) */
  date: string;
  status: 'active' | 'claimed' | 'failed';
  /** Treasure brought home (set when claimed) */
  treasureId?: string;
}

/** Everything that survives a new dino generation. */
export interface Profile {
  coins: number;
  /** Treasure id → how many were found (≥ 2 = duplicates, tradeable for relax berries) */
  treasures: Record<string, number>;
  /** Shop item ids that were bought */
  owned: string[];
  relaxTokens: number;
  ancestors: Ancestor[];
  expedition: ActiveExpedition | null;
  /** Day (YYYY-MM-DD) on which the morning expedition question was answered. */
  expeditionPromptDate: string | null;
}

export type TimeOfDayOverride = 'auto' | 'day' | 'night';

export interface Settings {
  devMode: boolean;
  /** Steps permission granted */
  healthConnected: boolean;
  /** Sleep permission granted */
  healthSleep: boolean;
  /** Dev mode only: shifts "today" by n days to simulate day changes. */
  devDayOffset: number;
  /** Dev mode only: force day or night. */
  devTimeOfDay: TimeOfDayOverride;
  /** Android notifications for the reminders (speech bubbles are always on). */
  remindersEnabled: boolean;
  /** Desk/inactivity reminders during work hours (bubble + notification). */
  officeReminders: boolean;
}

export interface AppData {
  version: 1;
  dino: DinoState | null;
  settings: Settings;
  profile: Profile;
}
