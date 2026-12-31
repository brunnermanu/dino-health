import type { Lang } from '../i18n';
import type { Season } from './season';

/** Starter species (selectable from the start) + 6 secret species from mystery eggs. */
export type Species = 'trex' | 'triceratops' | 'brachio' | 'stego' | 'para' | 'ankylo' | 'spino' | 'pachy' | 'raptor';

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
 * `relaxed` = enjoys an active rest day (never sad or sick on that day).
 */
export type Mood = 'happy' | 'normal' | 'sleepy' | 'tired' | 'sick' | 'relaxed';

/** The three reminder types (in-app speech bubble + Android notification). */
export type ReminderKind = 'fruit' | 'desk' | 'walk';

/** Manual workout choices in minutes (30 = base, 45 = medium bonus, 60 = max bonus). */
export type WorkoutTier = 0 | 30 | 45 | 60;

/** Activity of a single calendar day (local time). */
export interface DayLog {
  /** Local date key, format YYYY-MM-DD */
  date: string;
  /** Your personal step goal on this day (from the settings). */
  stepGoal: number;
  /** Steps reported by Health Connect (absolute value for the day). */
  healthSteps: number;
  /** Steps added manually via dev mode. */
  simulatedSteps: number;
  /** Minutes slept in the night *before* this day (Health Connect), null = unknown. */
  sleepMinutes: number | null;
  /** Dev mode override for sleepMinutes. */
  simulatedSleepMinutes: number | null;
  /** Portions of fruit / vegetables. */
  fruit: number;
  /** Workout minutes clicked manually (0 / 30 / 45 / 60). */
  workoutMinutes: WorkoutTier;
  /** Workout minutes read from Health Connect (sum of sessions, stretching excluded). */
  syncedWorkoutMinutes: number;
  /** Stretching breaks logged manually. */
  stretches: number;
  /** Stretching sessions read from Health Connect. */
  syncedStretches: number;
  /** The celebration for reaching today's goal has been played. */
  goalCelebrated: boolean;
  /** Last time new steps (or a workout) were detected – basis for the desk reminder. ISO string. */
  lastActiveAt: string | null;
  /** Step count at `lastActiveAt` */
  activeStepsMark: number;
  /** Reminders the user postponed, with the time until they stay quiet (ISO). */
  snoozedUntil: Partial<Record<ReminderKind, string>>;
  /** A rest day is active – missing the step goal has no consequences today. */
  relaxDay: boolean;
  /** The 5,000-steps lucky egg was opened today. */
  luckyEggOpened: boolean;
  /** A rest-day token was earned today (step milestone). */
  restTokenEarned: boolean;
  /** Coins won in the minigame today (capped). */
  minigameCoins: number;
  /** Energy / health from feeding snacks today. */
  foodEnergy: number;
  foodHealth: number;
  /**
   * Already credited to a previous active dino today (dino switch / new egg):
   * only what happens *after* the switch counts for this dino's growth, XP and coins.
   */
  credited: CreditedToday;
}

export interface CreditedToday {
  steps: number;
  syncedWorkoutMinutes: number;
  syncedStretches: number;
  minigameCoins: number;
  /** The goal bonus (XP + coins) was already paid out today. */
  goalBonus: boolean;
}

/** A finished (settled) day kept for the history view. */
export interface DayRecord {
  date: string;
  steps: number;
  fruit: number;
  workoutMinutes: number;
  sleepMinutes: number | null;
  goalReached: boolean;
  xpEarned: number;
  coinsEarned: number;
  relaxDay: boolean;
  /** Step goal that was valid on this day (missing in saves before v3 → current goal). */
  stepGoal?: number;
}

/** Lifetime counters of one dino – used for side quests. */
export interface DinoStats {
  fruit: number;
  /** Workout days + stretching breaks */
  workouts: number;
  /** Days with a real workout (≥ 30 min, manual or synced) – stretching does NOT count. */
  workoutDays: number;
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

/**
 * Expedition of one dino. It counts YOUR steps from the exact start moment,
 * completely independent of the daily step counter, and keeps adding up over
 * several days (see `domain/expedition.ts`):
 *
 *   progress = carried + segment
 *   segment  = max(local, healthSteps)
 *   local    = segmentSettled + (today's steps − dayBaseline, if the segment started today)
 *
 * A "segment" is the time the dino is actively walking the expedition (it pauses
 * while another dino is active). `healthSteps` comes straight from Health Connect
 * (steps since `startedAt`) and also catches late synced steps of a watch.
 */
export interface DinoExpedition {
  id: string;
  startDate: string;
  status: 'active' | 'claimed';
  /** Steps of earlier (finished) segments. */
  carried: number;
  /** Legacy (≤ v2): lifetime steps of the dino at the start. Only read by the migration. */
  baseline: number;
  /** Real timestamp (ISO) when the current segment started. */
  startedAt?: string;
  /** Your day steps at `startedAt` (on the game day `baselineDate`). */
  dayBaseline?: number;
  baselineDate?: string;
  /** Steps of fully settled days of the current segment. */
  segmentSettled?: number;
  /** Health Connect steps since `startedAt` (null = unknown / not connected). */
  healthSteps?: number | null;
  /** Day the treasure was found. */
  claimedDate?: string;
  /** First (or only) treasure found. */
  treasureId?: string;
  /** All treasures found (grand expeditions bring several). Missing in older saves → [treasureId]. */
  treasureIds?: string[];
}

export interface DinoState {
  id: string;
  species: Species;
  name: string;
  createdAt: string;
  /** XP from all settled days (today's XP is derived live). */
  xp: number;
  /** Steps of all settled days (today's steps are derived live). */
  settledSteps: number;
  /** 0..100 – energy at the end of the last settled day (informational). */
  energy: number;
  /** 0..100 */
  health: number;
  /** Consecutive settled days below the activity goal. */
  missedDays: number;
  /** Consecutive settled days with the activity goal reached. */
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
  /** 1 = first dino, 2 = second … */
  generation: number;
  /** 100 % completed – master dino: no longer playable, only restyled. */
  mastered: boolean;
  masteredAt?: string;
  /** Game day the rest day was activated – it lasts until 06:00 of the next game day. */
  restDate: string | null;
  expedition: DinoExpedition | null;
}

/** Legacy (v1): a previous generation. Migrated into the roster. */
export interface Ancestor {
  species: Species;
  name: string;
  generation: number;
  equipped: Equipped;
  retiredAt: string;
}

/** Rest-day bookkeeping of the current week (Monday–Sunday). */
export interface RestWeek {
  /** Monday of the week (YYYY-MM-DD) */
  week: string;
  earned: number;
  used: number;
}

/** A treasure found while the user was not looking – shown on the next app start. */
export interface PendingReveal {
  /** First (or only) treasure found. */
  treasureId: string;
  /** All treasures found (grand expeditions bring several). Missing in older saves → [treasureId]. */
  treasureIds?: string[];
  coins: number;
  /** True when every treasure found was already in the museum. */
  duplicate: boolean;
  expeditionName: string;
}

/** Everything that survives a change of the active dino. */
export interface Profile {
  coins: number;
  /** Edelsteine – rare currency (master bonus, mystery eggs). */
  gems: number;
  /** Treasure id → how many were found (≥ 2 = duplicates, tradeable) */
  treasures: Record<string, number>;
  /** Shop item ids that were bought / found */
  owned: string[];
  /** Consumables (snacks) id → count */
  inventory: Record<string, number>;
  /** Rest-day tokens ("Ruhetag-Marken") */
  relaxTokens: number;
  restWeek: RestWeek;
  /** All dinos that are not the active one (paused or mastered). */
  roster: DinoState[];
  /** Mystery eggs waiting to be hatched. */
  mysteryEggs: number;
  /** How many 120k-step milestones already produced a mystery egg. */
  mysteryMilestones: number;
  /** Free tier: the species of the first dino (the free starter dino). */
  freeSpecies: Species | null;
  /** Legacy unlock of the runner via the lucky egg (still unlocks it early). */
  minigameUnlocked: boolean;
  /** Legacy high score of the runner (= minigameHighScores.runner). */
  minigameHighScore: number;
  /** Best score per minigame id. */
  minigameHighScores: Record<string, number>;
  /** Level games (lava sort): next level to play per minigame id. Optional – older saves don't have it. */
  minigameLevels?: Record<string, number>;
  /** Day (YYYY-MM-DD) on which the morning expedition question was answered. */
  expeditionPromptDate: string | null;
  pendingReveal: PendingReveal | null;
}

export type TimeOfDayOverride = 'auto' | 'day' | 'night';

export interface Settings {
  /** Steps permission granted */
  healthConnected: boolean;
  /** Sleep permission granted */
  healthSleep: boolean;
  /** Exercise (workouts) permission granted */
  healthWorkouts: boolean;
  /** Dev profile only: shifts "today" by n days to simulate day changes. */
  devDayOffset: number;
  /** Dev profile only: force day or night. */
  devTimeOfDay: TimeOfDayOverride;
  /** Android notifications for the reminders (speech bubbles are always on). */
  remindersEnabled: boolean;
  /** Desk/inactivity reminders during work hours (bubble + notification). */
  officeReminders: boolean;
  /**
   * Personal daily step goal (5,000–20,000, default 8,000). A change applies from
   * the NEXT day – every day keeps the goal it started with (`DayLog.stepGoal`).
   */
  stepGoal: number;
  /** UI language. */
  language: Lang;
  /** Lifetime unlock bought via Google Play (cached, re-checked on start). */
  premium: boolean;
  /** Dev builds only: overrides `premium` (null = use the real purchase). */
  devPremium: boolean | null;
  /** Full version unlocked with the reviewer / tester code (separate from the Play purchase). */
  reviewUnlock?: boolean;
  /** Dev profile only: all minigames unlocked regardless of milestones. */
  devAllGames?: boolean | null;
  /** Dev profile only: forces the season of the home meadow (missing/null = real season). */
  devSeason?: Season | null;
  /** Dev profile only: forces the meadow growth level 0..MAX_GROWTH (missing/null = real progress). */
  devGrowth?: number | null;
}

/**
 * Save game. `version` stays 2 (format family), `schema` counts the additive
 * migrations (see persistence/storage.ts → CURRENT_SCHEMA).
 */
export interface AppData {
  version: 2;
  schema: number;
  /** The active dino of the day (null = none chosen yet). */
  dino: DinoState | null;
  settings: Settings;
  profile: Profile;
}
