import { addDays } from './date';
import {
  COINS,
  DAILY_LIMITS,
  DAILY_STEP_GOAL,
  ENERGY,
  HEALTH,
  MAX_HISTORY_DAYS,
  MOOD_THRESHOLDS,
  RELAX,
  REMINDERS,
  SLEEP,
  STAGE_STEPS,
  STAGE_XP,
  XP,
} from './rules';
import type { DayLog, DayRecord, DinoState, DinoStats, Mood, ReminderKind, Species, Stage } from './types';

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export function emptyDay(date: string, healthSteps = 0, sleepMinutes: number | null = null): DayLog {
  return {
    date,
    healthSteps,
    simulatedSteps: 0,
    sleepMinutes,
    simulatedSleepMinutes: null,
    fruit: 0,
    workouts: 0,
    goalCelebrated: false,
    lastActiveAt: null,
    activeStepsMark: 0,
    snoozedUntil: {},
    relaxDay: false,
  };
}

export function createDino(species: Species, name: string, todayKey: string): DinoState {
  return {
    species,
    name: name.trim(),
    createdAt: new Date().toISOString(),
    xp: 0,
    settledSteps: 0,
    energy: 70,
    health: 80,
    missedDays: 0,
    streak: 0,
    today: emptyDay(todayKey),
    history: [],
    lastSeenStage: 'egg',
    pendingCoins: 0,
    stats: emptyStats(),
    questsClaimed: [],
    equipped: {},
    generation: 1,
    potentialAnswered: false,
  };
}

// ---------------------------------------------------------------------------
// Derived values
// ---------------------------------------------------------------------------

export const daySteps = (day: DayLog) => day.healthSteps + day.simulatedSteps;

export const daySleep = (day: DayLog): number | null => day.simulatedSleepMinutes ?? day.sleepMinutes;

export const goalReached = (day: DayLog) => daySteps(day) >= DAILY_STEP_GOAL;

export function dayXp(day: DayLog): number {
  const stepXp = Math.min(XP.maxStepXpPerDay, Math.floor(daySteps(day) / 100) * XP.per100Steps);
  const bonus = goalReached(day) ? XP.goalBonus : 0;
  const fruit = Math.min(day.fruit, DAILY_LIMITS.fruit) * XP.fruit;
  const workouts = Math.min(day.workouts, DAILY_LIMITS.workouts) * XP.workout;
  return stepXp + bonus + fruit + workouts;
}

export const totalXp = (dino: DinoState) => dino.xp + dayXp(dino.today);

export const lifetimeSteps = (dino: DinoState) => dino.settledSteps + daySteps(dino.today);

export const level = (dino: DinoState) => Math.floor(totalXp(dino) / XP.perLevel) + 1;

export function stageOf(dino: DinoState): Stage {
  const steps = lifetimeSteps(dino);
  if (steps < STAGE_STEPS.cracked) return 'egg';
  if (steps < STAGE_STEPS.hatchling) return 'cracked';
  if (steps < STAGE_STEPS.toddler) return 'hatchling';
  const xp = totalXp(dino);
  if (xp >= STAGE_XP.adult) return 'adult';
  if (xp >= STAGE_XP.teen) return 'teen';
  return 'toddler';
}

export interface StageProgress {
  stage: Stage;
  next: Stage | null;
  /** Progress inside the current stage (steps or XP). */
  current: number;
  target: number;
  ratio: number;
  unit: 'steps' | 'xp';
}

function progressBetween(stage: Stage, next: Stage, value: number, from: number, to: number, unit: 'steps' | 'xp'): StageProgress {
  const current = Math.max(0, value - from);
  const target = to - from;
  return { stage, next, current, target, ratio: Math.min(1, current / target), unit };
}

export function stageProgress(dino: DinoState): StageProgress {
  const stage = stageOf(dino);
  const steps = lifetimeSteps(dino);
  const xp = totalXp(dino);
  switch (stage) {
    case 'egg':
      return progressBetween(stage, 'cracked', steps, 0, STAGE_STEPS.cracked, 'steps');
    case 'cracked':
      return progressBetween(stage, 'hatchling', steps, STAGE_STEPS.cracked, STAGE_STEPS.hatchling, 'steps');
    case 'hatchling':
      return progressBetween(stage, 'toddler', steps, STAGE_STEPS.hatchling, STAGE_STEPS.toddler, 'steps');
    case 'toddler':
      return progressBetween(stage, 'teen', xp, 0, STAGE_XP.teen, 'xp');
    case 'teen':
      return progressBetween(stage, 'adult', xp, STAGE_XP.teen, STAGE_XP.adult, 'xp');
    case 'adult':
      return { stage, next: null, current: xp, target: xp, ratio: 1, unit: 'xp' };
  }
}

/** Energy the dino woke up with: from last night's sleep if known, otherwise carried over. */
export function sleepEnergy(minutes: number): number {
  if (minutes >= SLEEP.goodMinutes) return 100;
  return Math.round(clamp(SLEEP.baseEnergy + (minutes / 60) * SLEEP.energyPerHour));
}

export function morningEnergy(dino: DinoState): number {
  const sleep = daySleep(dino.today);
  return sleep === null ? dino.energy : sleepEnergy(sleep);
}

/** Current energy: morning energy, recovering towards 100 % with today's steps. */
export function displayEnergy(dino: DinoState): number {
  const base = morningEnergy(dino);
  const recovery = Math.min(1, daySteps(dino.today) / ENERGY.fullRecoverySteps);
  return Math.round(clamp(base + (100 - base) * recovery));
}

/** Slept less than recommended and not fully awake yet. */
export function isGroggy(dino: DinoState): boolean {
  const sleep = daySleep(dino.today);
  return sleep !== null && sleep < SLEEP.goodMinutes && displayEnergy(dino) < MOOD_THRESHOLDS.sleepyBelowEnergy;
}

export function moodOf(dino: DinoState): Mood {
  const energy = displayEnergy(dino);
  if (goalReached(dino.today)) return 'happy';
  // Relax day: whatever happened before, today the dino just enjoys itself.
  if (dino.today.relaxDay) return 'relaxed';
  if (dino.health < MOOD_THRESHOLDS.sickBelowHealth) return 'sick';
  if (energy < MOOD_THRESHOLDS.tiredBelowEnergy || dino.missedDays >= MOOD_THRESHOLDS.tiredAfterMissedDays) {
    return 'tired';
  }
  if (isGroggy(dino)) return 'sleepy';
  if (energy >= MOOD_THRESHOLDS.happyAboveEnergy && dino.health >= MOOD_THRESHOLDS.happyAboveHealth) return 'happy';
  return 'normal';
}

// ---------------------------------------------------------------------------
// Actions (all pure – return a new state)
// ---------------------------------------------------------------------------

const withToday = (dino: DinoState, patch: Partial<DayLog>): DinoState => ({ ...dino, today: { ...dino.today, ...patch } });

export function addSimulatedSteps(dino: DinoState, steps: number): DinoState {
  return withToday(dino, { simulatedSteps: dino.today.simulatedSteps + steps });
}

export function setSimulatedSleep(dino: DinoState, minutes: number | null): DinoState {
  return withToday(dino, { simulatedSleepMinutes: minutes });
}

export function markGoalCelebrated(dino: DinoState): DinoState {
  return dino.today.goalCelebrated ? dino : withToday(dino, { goalCelebrated: true });
}

export interface LogResult {
  dino: DinoState;
  /** false when the daily reward limit was already reached */
  rewarded: boolean;
}

export function logFruit(dino: DinoState): LogResult {
  const rewarded = dino.today.fruit < DAILY_LIMITS.fruit;
  const next = withToday(dino, { fruit: dino.today.fruit + 1 });
  return { rewarded, dino: rewarded ? { ...next, health: clamp(dino.health + HEALTH.fruit) } : next };
}

/** A workout/stretching break counts as activity for the desk reminder. */
export function logWorkout(dino: DinoState, now = new Date()): LogResult {
  const rewarded = dino.today.workouts < DAILY_LIMITS.workouts;
  const next = withToday(dino, { workouts: dino.today.workouts + 1, lastActiveAt: now.toISOString(), activeStepsMark: daySteps(dino.today) });
  return { rewarded, dino: rewarded ? { ...next, health: clamp(dino.health + HEALTH.workout) } : next };
}

/** Marks the dino as active when enough new steps came in since the last mark. */
export function trackActivity(dino: DinoState, now = new Date()): DinoState {
  const steps = daySteps(dino.today);
  if (steps - dino.today.activeStepsMark < REMINDERS.desk.activeStepDelta) {
    // Steps can also go down (e.g. a corrected sync) – keep the mark sane.
    return steps < dino.today.activeStepsMark ? withToday(dino, { activeStepsMark: steps }) : dino;
  }
  return withToday(dino, { lastActiveAt: now.toISOString(), activeStepsMark: steps });
}

export function snoozeReminder(dino: DinoState, kind: ReminderKind, now = new Date()): DinoState {
  const until = new Date(now.getTime() + REMINDERS.snoozeMinutes[kind] * 60_000).toISOString();
  return withToday(dino, { snoozedUntil: { ...dino.today.snoozedUntil, [kind]: until } });
}

/** Dev mode: pretend the last movement was `minutes` ago. */
export function setInactiveFor(dino: DinoState, minutes: number, now = new Date()): DinoState {
  return withToday(dino, { lastActiveAt: new Date(now.getTime() - minutes * 60_000).toISOString(), activeStepsMark: daySteps(dino.today) });
}

export function addBonusXp(dino: DinoState, xp: number): DinoState {
  return { ...dino, xp: dino.xp + xp };
}

export function acknowledgeStage(dino: DinoState): DinoState {
  const stage = stageOf(dino);
  return stage === dino.lastSeenStage ? dino : { ...dino, lastSeenStage: stage };
}

export interface HealthEvaluation {
  energy: number;
  health: number;
  missedDays: number;
  streak: number;
}

/**
 * End-of-day health evaluation: how a finished day changes energy, health,
 * neglect counter and streak.
 *
 * Relax day: if the goal was missed, the inactive day is ignored – no energy or
 * health penalty, the neglect counter does not grow and the streak is kept.
 */
export function evaluateDinoHealth(dino: DinoState, day: DayLog): HealthEvaluation {
  const steps = daySteps(day);
  let { energy, health, missedDays, streak } = dino;

  if (steps >= DAILY_STEP_GOAL) {
    energy += ENERGY.goalReached;
    health += HEALTH.goalReached;
    missedDays = 0;
    streak += 1;
  } else if (day.relaxDay) {
    energy += RELAX.energyBonus;
  } else {
    energy += steps >= DAILY_STEP_GOAL / 2 ? ENERGY.partial : ENERGY.missed;
    missedDays += 1;
    streak = 0;
    if (missedDays >= HEALTH.neglectAfterDays) health -= HEALTH.neglectPerDay;
  }
  return { energy: clamp(energy), health: clamp(health), missedDays, streak };
}

/** Coins earned on a day (steps, goal bonus, healthy habits). */
export function dayCoins(day: DayLog): number {
  const steps = daySteps(day);
  const stepCoins = Math.min(COINS.maxStepCoinsPerDay, Math.floor(steps / 500) * COINS.per500Steps);
  const goal = steps >= DAILY_STEP_GOAL ? COINS.goalBonus : 0;
  const habits = Math.min(day.fruit, DAILY_LIMITS.fruit) * COINS.fruit + Math.min(day.workouts, DAILY_LIMITS.workouts) * COINS.workout;
  return stepCoins + goal + habits;
}

export const emptyStats = (): DinoStats => ({
  fruit: 0,
  workouts: 0,
  goalDays: 0,
  bestSteps: 0,
  bestStreak: 0,
  goodSleepNights: 0,
  expeditions: 0,
  relaxDays: 0,
});

/** Adds a finished day to the generation counters. */
function addDayToStats(stats: DinoStats, day: DayLog, streak: number): DinoStats {
  const steps = daySteps(day);
  const sleep = daySleep(day);
  return {
    ...stats,
    fruit: stats.fruit + day.fruit,
    workouts: stats.workouts + day.workouts,
    goalDays: stats.goalDays + (steps >= DAILY_STEP_GOAL ? 1 : 0),
    bestSteps: Math.max(stats.bestSteps, steps),
    bestStreak: Math.max(stats.bestStreak, streak),
    goodSleepNights: stats.goodSleepNights + (sleep !== null && sleep >= SLEEP.goodMinutes ? 1 : 0),
    relaxDays: stats.relaxDays + (day.relaxDay ? 1 : 0),
  };
}

/** Counters including the (unfinished) current day – for live quest progress. */
export function liveStats(dino: DinoState): DinoStats {
  const streak = goalReached(dino.today) ? dino.streak + 1 : dino.streak;
  return addDayToStats(dino.stats, dino.today, streak);
}

/** Closes `dino.today` and applies the end-of-day rewards / penalties. */
function settleDay(dino: DinoState): DinoState {
  const day = dino.today;
  const steps = daySteps(day);
  const xpEarned = dayXp(day);
  const coinsEarned = dayCoins(day);
  const evaluation = evaluateDinoHealth(dino, day);

  const record: DayRecord = {
    date: day.date,
    steps,
    fruit: day.fruit,
    workouts: day.workouts,
    sleepMinutes: daySleep(day),
    goalReached: steps >= DAILY_STEP_GOAL,
    xpEarned,
    coinsEarned,
    relaxDay: day.relaxDay,
  };

  return {
    ...dino,
    ...evaluation,
    xp: dino.xp + xpEarned,
    settledSteps: dino.settledSteps + steps,
    pendingCoins: dino.pendingCoins + coinsEarned,
    stats: addDayToStats(dino.stats, day, evaluation.streak),
    history: [...dino.history, record].slice(-MAX_HISTORY_DAYS),
  };
}

export interface HealthData {
  /** Daily step totals keyed by YYYY-MM-DD */
  steps?: Record<string, number>;
  /** Night sleep in minutes keyed by the date of waking up */
  sleep?: Record<string, number>;
}

/**
 * Settles every day between `dino.today.date` and `todayKey`.
 * Days the app was not opened count with the values from `data` (Health Connect) or 0.
 */
export function rollover(dino: DinoState, todayKey: string, data: HealthData = {}): DinoState {
  if (dino.today.date >= todayKey) return dino;

  const dayFor = (date: string) => emptyDay(date, data.steps?.[date] ?? 0, data.sleep?.[date] ?? null);
  let next = dino;
  // Safety cap – after two months away the dino has seen enough misery.
  for (let i = 0; i < MAX_HISTORY_DAYS && next.today.date < todayKey; i++) {
    const settled = settleDay(next);
    next = { ...settled, today: dayFor(addDays(next.today.date, 1)) };
  }
  if (next.today.date < todayKey) {
    next = { ...next, today: dayFor(todayKey) };
  }
  return next;
}

/** Applies Health Connect data to the current day and rolls over to `todayKey`. */
export function applyHealthSync(dino: DinoState, data: HealthData, todayKey: string): DinoState {
  const steps = data.steps?.[dino.today.date];
  const sleep = data.sleep?.[dino.today.date];
  const patched = withToday(dino, {
    healthSteps: steps === undefined ? dino.today.healthSteps : Math.max(0, Math.round(steps)),
    sleepMinutes: sleep === undefined ? dino.today.sleepMinutes : Math.round(sleep),
  });
  return rollover(patched, todayKey, data);
}
