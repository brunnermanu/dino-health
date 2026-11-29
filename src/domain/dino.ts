import { addDays, fromDayKey } from './date';
import { pauseSegment, settleExpeditionDay, startSegment } from './expedition';
import {
  COINS,
  DAILY_LIMITS,
  ENERGY,
  FRUIT_GOAL,
  HEALTH,
  MAX_HISTORY_DAYS,
  MINIGAME,
  MOOD_THRESHOLDS,
  MORNING_HOUR,
  RELAX,
  REMINDERS,
  SLEEP,
  STAGE_STEPS,
  STEP_GOAL,
  WORKOUT,
  XP,
} from './rules';
import type { DayLog, DayRecord, DinoState, DinoStats, Mood, ReminderKind, Species, Stage, WorkoutTier } from './types';

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export function emptyDay(date: string, healthSteps = 0, sleepMinutes: number | null = null, stepGoal: number = STEP_GOAL.default): DayLog {
  return {
    date,
    stepGoal,
    healthSteps,
    simulatedSteps: 0,
    sleepMinutes,
    simulatedSleepMinutes: null,
    fruit: 0,
    workoutMinutes: 0,
    syncedWorkoutMinutes: 0,
    stretches: 0,
    syncedStretches: 0,
    goalCelebrated: false,
    lastActiveAt: null,
    activeStepsMark: 0,
    snoozedUntil: {},
    relaxDay: false,
    luckyEggOpened: false,
    restTokenEarned: false,
    minigameCoins: 0,
    foodEnergy: 0,
    foodHealth: 0,
    credited: noCredit(),
  };
}

export const noCredit = (): DayLog['credited'] => ({ steps: 0, syncedWorkoutMinutes: 0, syncedStretches: 0, minigameCoins: 0, goalBonus: false });

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `dino-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function createDino(species: Species, name: string, todayKey: string, id = newId()): DinoState {
  return {
    id,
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
    mastered: false,
    restDate: null,
    expedition: null,
  };
}

// ---------------------------------------------------------------------------
// Derived values
// ---------------------------------------------------------------------------

/** Your steps today (the user's day – step goal, lucky egg, reminders, milestones). */
export const daySteps = (day: DayLog) => day.healthSteps + day.simulatedSteps;

/** Steps that count for *this* dino today: those walked since it became the active dino. */
export const creditedSteps = (day: DayLog) => Math.max(0, daySteps(day) - day.credited.steps);

export const daySleep = (day: DayLog): number | null => day.simulatedSleepMinutes ?? day.sleepMinutes;

/** Step goal of the day reached by steps alone. */
export const goalReached = (day: DayLog) => daySteps(day) >= day.stepGoal;

/** Steps for a rest-day token: 1.5 × the personal goal, rounded to 500. */
export const restMilestone = (day: DayLog) => Math.round((day.stepGoal * RELAX.milestoneFactor) / 500) * 500;

/** Workout minutes that count today: the higher of manual and synced – never the sum. */
/** Health Connect workout minutes of today that count for this dino. */
export const syncedMinutes = (day: DayLog) => Math.max(0, day.syncedWorkoutMinutes - day.credited.syncedWorkoutMinutes);
export const workoutMinutes = (day: DayLog) => Math.max(day.workoutMinutes, syncedMinutes(day));

/** Highest reached workout tier (0 = none). */
export function workoutTier(day: DayLog): WorkoutTier {
  const minutes = workoutMinutes(day);
  return ([...WORKOUT.tiers].reverse().find((t) => minutes >= t) ?? 0) as WorkoutTier;
}

/** Tier verified by Health Connect (gets the sync bonus). */
export function syncedTier(day: DayLog): WorkoutTier {
  return ([...WORKOUT.tiers].reverse().find((t) => syncedMinutes(day) >= t) ?? 0) as WorkoutTier;
}

export const stretchCount = (day: DayLog) => Math.max(day.stretches, day.syncedStretches - day.credited.syncedStretches);

/**
 * Share of the daily goal covered by today's workout: linear, 60 min = 100 %,
 * 45 min = 75 %, 30 min = 50 % (min(minutes / 60, 1)).
 */
export const workoutShare = (day: DayLog) => Math.min(1, workoutMinutes(day) / WORKOUT.goalMinutes);

/** Progress towards the daily activity goal: steps + workout share, 0..1. */
export const goalProgress = (day: DayLog) =>
  Math.min(1, (day.stepGoal > 0 ? daySteps(day) / day.stepGoal : 1) + workoutShare(day));

/** Steps still missing today, after the workout share was taken into account. */
export const stepsToGoal = (day: DayLog) => Math.max(0, Math.ceil(day.stepGoal * (1 - workoutShare(day))) - daySteps(day));

/**
 * Daily activity goal of the dino: steps and workout add up (see `goalProgress`).
 * A 60-minute workout alone fulfils it, 30 minutes cover half of the steps.
 */
export const activityGoalReached = (day: DayLog) => goalProgress(day) >= 1 || stepsToGoal(day) === 0;

/**
 * Manual workout buttons are locked as soon as ANY workout is recorded for the
 * day – manually or synced from Health Connect (one workout entry per day).
 */
export const workoutLogged = (day: DayLog) => day.workoutMinutes > 0 || syncedMinutes(day) > 0;

const rewardedFruit = (day: DayLog) => Math.min(day.fruit, DAILY_LIMITS.fruit);
const goalFruit = (day: DayLog) => Math.min(rewardedFruit(day), FRUIT_GOAL);
const extraFruit = (day: DayLog) => rewardedFruit(day) - goalFruit(day);
export const fruitGoalReached = (day: DayLog) => day.fruit >= FRUIT_GOAL;

export function dayXp(day: DayLog): number {
  const stepXp = Math.min(XP.maxStepXpPerDay, Math.floor(creditedSteps(day) / 100) * XP.per100Steps);
  const bonus = activityGoalReached(day) && !day.credited.goalBonus ? XP.goalBonus : 0;
  const fruit = goalFruit(day) * XP.fruit + (fruitGoalReached(day) ? XP.fruitGoalBonus : 0) + extraFruit(day) * XP.extraFruit;
  const tier = workoutTier(day);
  const workout = tier ? WORKOUT.xp[tier] : 0;
  const stretch = Math.min(stretchCount(day), DAILY_LIMITS.stretches) * XP.stretch;
  return stepXp + bonus + fruit + workout + stretch;
}

/** Coins earned on a day (steps, goals, healthy habits, sync bonus, minigame). */
export function dayCoins(day: DayLog): number {
  const stepCoins = Math.min(COINS.maxStepCoinsPerDay, Math.floor(creditedSteps(day) / 500) * COINS.per500Steps);
  const goal = activityGoalReached(day) && !day.credited.goalBonus ? COINS.goalBonus : 0;
  const fruit = goalFruit(day) * COINS.fruit + (fruitGoalReached(day) ? COINS.fruitGoalBonus : 0) + extraFruit(day) * COINS.extraFruit;
  const tier = workoutTier(day);
  const synced = syncedTier(day);
  const workout = (tier ? WORKOUT.coins[tier] : 0) + (synced ? WORKOUT.syncBonusCoins[synced] : 0);
  const stretch = Math.min(stretchCount(day), DAILY_LIMITS.stretches) * COINS.stretch;
  return stepCoins + goal + fruit + workout + stretch + Math.max(0, Math.min(day.minigameCoins, MINIGAME.maxCoinsPerDay) - day.credited.minigameCoins);
}

/** Health gained from today's habits (applied at the end of the day, shown live). */
export function dayHabitHealth(day: DayLog): number {
  const tier = workoutTier(day);
  return (
    goalFruit(day) * HEALTH.fruit +
    extraFruit(day) * HEALTH.extraFruit +
    (tier ? WORKOUT.health[tier] : 0) +
    Math.min(stretchCount(day), DAILY_LIMITS.stretches) * HEALTH.stretch +
    day.foodHealth
  );
}

/** Health shown right now: settled health + today's habits. */
export const displayHealth = (dino: DinoState) => Math.round(clamp(dino.health + dayHabitHealth(dino.today)));

export const totalXp = (dino: DinoState) => dino.xp + dayXp(dino.today);

export const lifetimeSteps = (dino: DinoState) => dino.settledSteps + creditedSteps(dino.today);

export const level = (dino: DinoState) => Math.floor(totalXp(dino) / XP.perLevel) + 1;

/** Growth stage – purely from the steps this dino has collected. */
export function stageOf(dino: DinoState): Stage {
  const steps = lifetimeSteps(dino);
  if (steps >= STAGE_STEPS.adult) return 'adult';
  if (steps >= STAGE_STEPS.teen) return 'teen';
  if (steps >= STAGE_STEPS.toddler) return 'toddler';
  if (steps >= STAGE_STEPS.hatchling) return 'hatchling';
  if (steps >= STAGE_STEPS.cracked) return 'cracked';
  return 'egg';
}

export const isAdult = (dino: DinoState) => stageOf(dino) === 'adult';

export interface StageProgress {
  stage: Stage;
  next: Stage | null;
  /** Steps collected inside the current stage. */
  current: number;
  /** Steps the current stage needs in total. */
  target: number;
  /** Steps still missing until the next stage. */
  remaining: number;
  ratio: number;
}

const STAGE_START: Record<Stage, number> = {
  egg: 0,
  cracked: STAGE_STEPS.cracked,
  hatchling: STAGE_STEPS.hatchling,
  toddler: STAGE_STEPS.toddler,
  teen: STAGE_STEPS.teen,
  adult: STAGE_STEPS.adult,
};
const NEXT_STAGE: Record<Stage, Stage | null> = { egg: 'cracked', cracked: 'hatchling', hatchling: 'toddler', toddler: 'teen', teen: 'adult', adult: null };

export function stageProgress(dino: DinoState): StageProgress {
  const stage = stageOf(dino);
  const steps = lifetimeSteps(dino);
  const next = NEXT_STAGE[stage];
  if (!next) return { stage, next, current: steps, target: steps, remaining: 0, ratio: 1 };
  const from = STAGE_START[stage];
  const target = STAGE_START[next] - from;
  const current = Math.max(0, steps - from);
  return { stage, next, current, target, remaining: Math.max(0, target - current), ratio: Math.min(1, current / target) };
}

/** Morning energy after a night with `minutes` of sleep. */
export function sleepEnergy(minutes: number): number {
  if (minutes >= SLEEP.goodMinutes) return 100;
  return Math.round(clamp(SLEEP.baseEnergy + (minutes / 60) * SLEEP.energyPerHour));
}

/**
 * Energy the dino starts the day with (from 06:00): from last night's sleep,
 * or a solid 80 % when Health Connect has no sleep data.
 */
export function morningEnergy(dino: DinoState): number {
  const sleep = daySleep(dino.today);
  return sleep === null ? SLEEP.fallbackEnergy : sleepEnergy(sleep);
}

/**
 * Current energy: morning energy, topped up towards 100 % by the day's goals –
 * steps (full after 6,000), fruit (full at the fruit goal), workouts and snacks.
 */
export function displayEnergy(dino: DinoState): number {
  const day = dino.today;
  const base = morningEnergy(dino);
  const recovery = Math.min(
    1,
    daySteps(day) / ENERGY.fullRecoverySteps + Math.min(day.fruit, FRUIT_GOAL) / FRUIT_GOAL + workoutMinutes(day) / WORKOUT.goalMinutes,
  );
  return Math.round(clamp(base + (100 - base) * recovery + day.foodEnergy));
}

/** Slept less than recommended and not fully awake yet. */
export function isGroggy(dino: DinoState): boolean {
  const sleep = daySleep(dino.today);
  return sleep !== null && sleep < SLEEP.goodMinutes && displayEnergy(dino) < MOOD_THRESHOLDS.sleepyBelowEnergy;
}

/** Rest day active right now (from activation until the next morning 06:00). */
export function isResting(dino: DinoState, now = new Date()): boolean {
  if (dino.today.relaxDay) return true;
  // The night after the rest day (game day + 1) until 06:00 still belongs to it.
  return !!dino.restDate && dino.today.date === addDays(dino.restDate, 1) && now.getHours() < MORNING_HOUR;
}

export function moodOf(dino: DinoState, now = new Date()): Mood {
  const energy = displayEnergy(dino);
  // Rest day: whatever happened before, today the dino just enjoys itself in the hammock.
  if (isResting(dino, now)) return 'relaxed';
  if (activityGoalReached(dino.today)) return 'happy';
  if (displayHealth(dino) < MOOD_THRESHOLDS.sickBelowHealth) return 'sick';
  if (energy < MOOD_THRESHOLDS.tiredBelowEnergy || dino.missedDays >= MOOD_THRESHOLDS.tiredAfterMissedDays) {
    return 'tired';
  }
  if (isGroggy(dino)) return 'sleepy';
  if (energy >= MOOD_THRESHOLDS.happyAboveEnergy && displayHealth(dino) >= MOOD_THRESHOLDS.happyAboveHealth) return 'happy';
  return 'normal';
}

// ---------------------------------------------------------------------------
// Actions (all pure – return a new state)
// ---------------------------------------------------------------------------

export const withToday = (dino: DinoState, patch: Partial<DayLog>): DinoState => ({ ...dino, today: { ...dino.today, ...patch } });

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
  return { rewarded, dino: withToday(dino, { fruit: dino.today.fruit + 1 }) };
}

/** Removes a portion logged by mistake. */
export function undoFruit(dino: DinoState): DinoState {
  return withToday(dino, { fruit: Math.max(0, dino.today.fruit - 1) });
}

/**
 * Manual workout: sets today's minutes. Only possible while no workout is
 * recorded today; `0` undoes a manual entry (not a synced one).
 * Counts as activity for the desk reminder.
 */
export function setWorkout(dino: DinoState, minutes: WorkoutTier, now = new Date()): DinoState {
  if (minutes > 0 && workoutLogged(dino.today)) return dino;
  if (minutes === 0 && syncedMinutes(dino.today) > 0) return dino;
  const active = minutes > dino.today.workoutMinutes;
  return withToday(dino, {
    workoutMinutes: minutes,
    ...(active ? { lastActiveAt: now.toISOString(), activeStepsMark: daySteps(dino.today) } : {}),
  });
}

/** A stretching break – logged separately from workouts, counts as activity. */
export function logStretch(dino: DinoState, now = new Date()): LogResult {
  const rewarded = stretchCount(dino.today) < DAILY_LIMITS.stretches;
  const next = withToday(dino, {
    stretches: Math.max(dino.today.stretches, dino.today.syncedStretches) + 1,
    lastActiveAt: now.toISOString(),
    activeStepsMark: daySteps(dino.today),
  });
  return { rewarded, dino: next };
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
 * neglect counter and streak. The activity goal counts (steps OR 60-min workout).
 *
 * Rest day: if the goal was missed, the inactive day is ignored – no energy or
 * health penalty, the neglect counter does not grow and the streak is kept.
 */
export function evaluateDinoHealth(dino: DinoState, day: DayLog): HealthEvaluation {
  const steps = daySteps(day);
  let { energy, missedDays, streak } = dino;
  let health = dino.health + dayHabitHealth(day);

  if (activityGoalReached(day)) {
    energy += ENERGY.goalReached;
    health += HEALTH.goalReached;
    missedDays = 0;
    streak += 1;
  } else if (day.relaxDay) {
    energy += RELAX.energyBonus;
  } else {
    energy += steps >= day.stepGoal / 2 ? ENERGY.partial : ENERGY.missed;
    missedDays += 1;
    streak = 0;
    if (missedDays >= HEALTH.neglectAfterDays) health -= HEALTH.neglectPerDay;
  }
  return { energy: clamp(energy), health: clamp(health), missedDays, streak };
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
  workoutDays: 0,
});

/** Adds a finished day to the dino's counters. */
function addDayToStats(stats: DinoStats, day: DayLog, streak: number): DinoStats {
  const steps = daySteps(day);
  const sleep = daySleep(day);
  return {
    ...stats,
    fruit: stats.fruit + day.fruit,
    workouts: stats.workouts + (workoutTier(day) ? 1 : 0) + stretchCount(day),
    workoutDays: stats.workoutDays + (workoutTier(day) ? 1 : 0),
    goalDays: stats.goalDays + (activityGoalReached(day) ? 1 : 0),
    bestSteps: Math.max(stats.bestSteps, steps),
    bestStreak: Math.max(stats.bestStreak, streak),
    goodSleepNights: stats.goodSleepNights + (sleep !== null && sleep >= SLEEP.goodMinutes ? 1 : 0),
    relaxDays: stats.relaxDays + (day.relaxDay ? 1 : 0),
  };
}

/** Counters including the (unfinished) current day – for live quest progress. */
export function liveStats(dino: DinoState): DinoStats {
  const streak = activityGoalReached(dino.today) ? dino.streak + 1 : dino.streak;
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
    workoutMinutes: workoutMinutes(day),
    sleepMinutes: daySleep(day),
    goalReached: activityGoalReached(day),
    xpEarned,
    coinsEarned,
    relaxDay: day.relaxDay,
    stepGoal: day.stepGoal,
  };

  return {
    ...dino,
    ...evaluation,
    expedition: settleExpeditionDay(dino.expedition, day),
    xp: dino.xp + xpEarned,
    settledSteps: dino.settledSteps + creditedSteps(day),
    pendingCoins: dino.pendingCoins + coinsEarned,
    stats: addDayToStats(dino.stats, day, evaluation.streak),
    history: [...dino.history, record].slice(-MAX_HISTORY_DAYS),
  };
}

export interface WorkoutDay {
  /** Workout minutes (stretching excluded) */
  minutes: number;
  /** Stretching sessions */
  stretches: number;
}

export interface HealthData {
  /** Daily step totals keyed by YYYY-MM-DD */
  steps?: Record<string, number>;
  /** Night sleep in minutes keyed by the date of waking up */
  sleep?: Record<string, number>;
  /** Workouts per day */
  workouts?: Record<string, WorkoutDay>;
}

function dayFromHealth(date: string, data: HealthData, stepGoal: number): DayLog {
  const day = emptyDay(date, Math.round(data.steps?.[date] ?? 0), data.sleep?.[date] ?? null, stepGoal);
  const w = data.workouts?.[date];
  return w ? { ...day, syncedWorkoutMinutes: Math.round(w.minutes), syncedStretches: w.stretches } : day;
}

/**
 * Settles every day between `dino.today.date` and `todayKey`.
 * Days the app was not opened count with the values from `data` (Health Connect) or 0.
 * New days start with `stepGoal` (the goal from the settings – a change made
 * during a day only applies from the next day on).
 */
export function rollover(dino: DinoState, todayKey: string, data: HealthData = {}, stepGoal = dino.today.stepGoal): DinoState {
  if (dino.today.date >= todayKey) return dino;
  let next = dino;
  // Safety cap – after two months away the dino has seen enough misery.
  for (let i = 0; i < MAX_HISTORY_DAYS && next.today.date < todayKey; i++) {
    const settled = settleDay(next);
    next = { ...settled, today: dayFromHealth(addDays(next.today.date, 1), data, stepGoal) };
  }
  if (next.today.date < todayKey) {
    next = { ...next, today: dayFromHealth(todayKey, data, stepGoal) };
  }
  return next;
}

/** Applies Health Connect data to the current day and rolls over to `todayKey`. */
export function applyHealthSync(dino: DinoState, data: HealthData, todayKey: string, stepGoal = dino.today.stepGoal): DinoState {
  const date = dino.today.date;
  const steps = data.steps?.[date];
  const sleep = data.sleep?.[date];
  const workout = data.workouts?.[date];
  const patched = withToday(dino, {
    healthSteps: steps === undefined ? dino.today.healthSteps : Math.max(0, Math.round(steps)),
    sleepMinutes: sleep === undefined ? dino.today.sleepMinutes : Math.round(sleep),
    ...(workout ? { syncedWorkoutMinutes: Math.round(workout.minutes), syncedStretches: workout.stretches } : {}),
  });
  return rollover(patched, todayKey, data, stepGoal);
}

// ---------------------------------------------------------------------------
// Freezing (switching the active dino)
// ---------------------------------------------------------------------------

/**
 * Takes the dino off duty. What it earned today (steps, XP, coins, health from
 * habits) is booked for it right away – without a day evaluation, so it never
 * loses energy or gets sick while paused. A running expedition pauses.
 */
export function freeze(dino: DinoState): DinoState {
  const day = dino.today;
  const expedition = pauseSegment(dino.expedition, day);
  return {
    ...dino,
    xp: dino.xp + dayXp(day),
    settledSteps: dino.settledSteps + creditedSteps(day),
    pendingCoins: dino.pendingCoins + dayCoins(day),
    health: clamp(dino.health + dayHabitHealth(day)),
    today: emptyDay(day.date, 0, null, day.stepGoal),
    restDate: null,
    expedition,
  };
}

/**
 * Today's log for the next active dino: your steps, sleep, rest day, lucky egg
 * etc. stay (it's still your day), but everything already credited to the
 * previous dino is marked, so nothing counts twice.
 */
export function continueDay(day: DayLog): DayLog {
  return {
    ...day,
    fruit: 0,
    workoutMinutes: 0,
    stretches: 0,
    foodEnergy: 0,
    foodHealth: 0,
    goalCelebrated: activityGoalReached(day) || day.goalCelebrated,
    credited: {
      steps: daySteps(day),
      syncedWorkoutMinutes: day.syncedWorkoutMinutes,
      syncedStretches: day.syncedStretches,
      minigameCoins: Math.min(day.minigameCoins, MINIGAME.maxCoinsPerDay),
      goalBonus: day.credited.goalBonus || activityGoalReached(day),
    },
  };
}

/** Puts a frozen dino back on duty with today's log – no days are settled in between. */
export function thaw(dino: DinoState, today: DayLog, now = new Date()): DinoState {
  const next = { ...dino, today };
  const exp = next.expedition;
  return exp && exp.status === 'active' ? { ...next, expedition: startSegment(exp, today, now) } : next;
}

/** Monday (YYYY-MM-DD) of the week containing `key`. */
export function weekOf(key: string): string {
  const weekday = (fromDayKey(key).getDay() + 6) % 7; // Monday = 0
  return addDays(key, -weekday);
}
