/**
 * All game balancing values in one place.
 * Tweak these to change how fast the dino grows or how harsh neglect is.
 */
/** Personal daily step goal – chosen in the settings (5,000–20,000 in steps of 500). */
export const STEP_GOAL = {
  default: 8_000,
  min: 5_000,
  max: 20_000,
  step: 500,
} as const;

/** Keeps a step goal inside the allowed range and on the 500 grid. */
export const clampStepGoal = (goal: number) =>
  Math.min(STEP_GOAL.max, Math.max(STEP_GOAL.min, Math.round(goal / STEP_GOAL.step) * STEP_GOAL.step));

/**
 * Growth is based only on the steps collected by this dino (transparent, no XP):
 * cracks from 1,000, hatches at 2,000, child at 7,000, teen at 17,000, adult at 32,000.
 */
export const STAGE_STEPS = {
  cracked: 1_000,
  hatchling: 2_000,
  toddler: 7_000,
  teen: 17_000,
  adult: 32_000,
} as const;

export const XP = {
  /** XP per 100 steps */
  per100Steps: 1,
  /** Max step XP per day (20k steps) */
  maxStepXpPerDay: 200,
  goalBonus: 50,
  /** Per portion up to the fruit goal */
  fruit: 5,
  /** Bonus for reaching the fruit goal */
  fruitGoalBonus: 10,
  /** Every portion beyond the goal */
  extraFruit: 2,
  stretch: 5,
  /** One level per 100 XP – shown as "strength" (XP no longer affects growth). */
  perLevel: 100,
} as const;

/** Fruit / vegetable goal: 3 portions a day, every further portion gives bonus points. */
export const FRUIT_GOAL = 3;

/** Rewards are only granted up to these counts per day (logging is still possible). */
export const DAILY_LIMITS = {
  /** Total rewarded portions (goal + extras) */
  fruit: 8,
  stretches: 3,
} as const;

/**
 * Workouts (manual or synced from Health Connect). The higher tier counts,
 * synced and manual minutes are never added up (no double counting).
 * A 60-minute workout fulfils the daily activity goal on its own.
 */
export const WORKOUT = {
  tiers: [30, 45, 60] as const,
  /** Minutes that fulfil the daily activity goal (dino stays healthy). */
  goalMinutes: 60,
  xp: { 30: 15, 45: 25, 60: 40 },
  coins: { 30: 2, 45: 4, 60: 6 },
  health: { 30: 6, 45: 9, 60: 12 },
  /** Extra coins when the workout was verified via Health Connect. */
  syncBonusCoins: { 30: 5, 45: 8, 60: 10 },
} as const;

export const HEALTH = {
  fruit: 4,
  extraFruit: 1,
  stretch: 3,
  goalReached: 5,
  /** Health lost per missed day once the dino is neglected for `neglectAfterDays`. */
  neglectPerDay: 15,
  neglectAfterDays: 2,
} as const;

/** Energy carried over to the next day (used when no sleep data is available). */
export const ENERGY = {
  goalReached: 25,
  /** Reached at least half of the goal */
  partial: -8,
  missed: -20,
  /** Steps after which the dino is fully awake/energetic, whatever the morning value was. */
  fullRecoverySteps: 6_000,
} as const;

export const SLEEP = {
  /** From this amount on the dino wakes up with 100 % energy. */
  goodMinutes: 7 * 60,
  /** Morning energy when Health Connect has no sleep data (watch not worn …). */
  fallbackEnergy: 80,
  /** Morning energy for short nights: base + perHour × hours slept. */
  baseEnergy: 20,
  energyPerHour: 8,
  /** Sleep sessions ending after this hour are naps and are ignored. */
  nightEndsBeforeHour: 14,
} as const;

/** All dinos sleep between 21:30 and 06:00 (local time). */
export const NIGHT = {
  startHour: 21,
  startMinute: 30,
  endHour: 6,
  endMinute: 0,
} as const;

/** A new "morning" starts at this hour: rest days end, morning energy applies. */
export const MORNING_HOUR = 6;

export const MOOD_THRESHOLDS = {
  sickBelowHealth: 30,
  tiredBelowEnergy: 35,
  tiredAfterMissedDays: 2,
  /** Slept badly and energy still below this → sleepy */
  sleepyBelowEnergy: 90,
  happyAboveEnergy: 85,
  happyAboveHealth: 60,
} as const;

export const MAX_HISTORY_DAYS = 60;

/** Reminder system (speech bubbles + notifications). Times are local. */
export const REMINDERS = {
  fruit: { hour: 14, minute: 0 },
  walk: { hour: 15, minute: 30, belowSteps: 5_000 },
  desk: {
    startHour: 9,
    endHour: 17,
    /** Monday = 1 … Friday = 5 */
    weekdays: [1, 2, 3, 4, 5],
    inactiveMinutes: 90,
    /** At least this many new steps count as "moved". */
    activeStepDelta: 150,
  },
  /** "Später" postpones a bubble by this many minutes. */
  snoozeMinutes: { fruit: 60, desk: 30, walk: 60 },
  /** Fruit and walk notifications are planned this many days ahead. */
  planDays: 7,
} as const;

/** Dino coins – the endgame currency. */
export const COINS = {
  per500Steps: 1,
  maxStepCoinsPerDay: 40,
  goalBonus: 10,
  fruit: 1,
  fruitGoalBonus: 3,
  extraFruit: 1,
  stretch: 1,
} as const;

export const EXPEDITION = {
  /** Expeditions start in the morning: latest local start hour. */
  latestStartHour: 12,
} as const;

export const RELAX = {
  /** Energy bonus for a relaxing day below the goal. */
  energyBonus: 5,
  /** At most this many rest-day tokens can be earned per week (Mon–Sun) … */
  maxEarnedPerWeek: 2,
  /** … and at most this many rest days can be taken per week. */
  maxUsedPerWeek: 2,
  /** Step milestone that earns a rest-day token: 1.5 × your personal step goal (8,000 → 12,000). */
  milestoneFactor: 1.5,
} as const;

/** The 5,000-steps lucky egg. */
export const LUCKY_EGG = {
  steps: 5_000,
  minCoins: 30,
  maxCoins: 50,
  /** Chance that the egg unlocks the minigame (as long as it's still locked). */
  minigameChance: 0.35,
} as const;

export const MINIGAME = {
  /** Coins per run = collected coins + score / pointsPerCoin, capped per day. */
  pointsPerCoin: 200,
  maxCoinsPerDay: 20,
} as const;

/** Mystery eggs with the secret species. */
export const MYSTERY = {
  /** Every this many total steps (all dinos together) a mystery egg appears. */
  stepsPerEgg: 120_000,
} as const;

/** Big reward for a 100 % completed (master) dino. */
export const MASTER_BONUS = {
  coins: 500,
  gems: 15,
} as const;
