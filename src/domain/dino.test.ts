import { describe, expect, it } from 'vitest';
import {
  activityGoalReached,
  addSimulatedSteps,
  dayCoins,
  dayXp,
  emptyDay,
  freeze,
  goalReached,
  isResting,
  lifetimeSteps,
  logStretch,
  setWorkout,
  stretchCount,
  thaw,
  withToday,
  workoutMinutes,
  workoutTier,
  applyHealthSync,
  createDino,
  displayEnergy,
  isGroggy,
  logFruit,
  moodOf,
  rollover,
  setSimulatedSleep,
  stageOf,
  stageProgress,
  totalXp,
} from './dino';
import { DAILY_LIMITS, FRUIT_GOAL, SLEEP, STAGE_STEPS, STEP_GOAL, WORKOUT, XP } from './rules';
import type { DinoState } from './types';

const DAY = '2026-11-08';

describe('growth stages', () => {
  it('goes egg → cracked → hatchling → toddler by lifetime steps', () => {
    let dino = createDino('trex', 'Rexi', DAY);
    expect(stageOf(dino)).toBe('egg');
    dino = addSimulatedSteps(dino, STAGE_STEPS.cracked);
    expect(stageOf(dino)).toBe('cracked');
    dino = addSimulatedSteps(dino, STAGE_STEPS.hatchling - STAGE_STEPS.cracked);
    expect(stageOf(dino)).toBe('hatchling');
    dino = addSimulatedSteps(dino, STAGE_STEPS.toddler - STAGE_STEPS.hatchling);
    expect(stageOf(dino)).toBe('toddler');
  });

  it('grows only with steps: 1k cracks, 2k baby, 7k child, 17k teen, 32k adult – XP does not matter', () => {
    const at = (steps: number) => stageOf({ ...createDino('brachio', 'Longi', DAY), settledSteps: steps, xp: 99_999 });
    expect(at(999)).toBe('egg');
    expect(at(1_000)).toBe('cracked');
    expect(at(2_000)).toBe('hatchling');
    expect(at(7_000)).toBe('toddler');
    expect(at(16_999)).toBe('toddler');
    expect(at(17_000)).toBe('teen');
    expect(at(32_000)).toBe('adult');
  });

  it('shows how many steps are missing for the next stage', () => {
    const dino: DinoState = { ...createDino('trex', 'Rexi', DAY), settledSteps: 12_800 };
    expect(stageProgress(dino)).toMatchObject({ stage: 'toddler', next: 'teen', current: 5_800, target: 10_000, remaining: 4_200 });
    expect(stageProgress({ ...dino, settledSteps: 40_000 }).next).toBeNull();
  });
});

describe('personal step goal', () => {
  it('the activity goal follows the day’s step goal', () => {
    const dino = addSimulatedSteps(createDino('trex', 'Rexi', DAY), 6_000);
    expect(dino.today.stepGoal).toBe(STEP_GOAL.default);
    expect(goalReached(dino.today)).toBe(false);
    expect(goalReached({ ...dino.today, stepGoal: 5_000 })).toBe(true);
    // The goal is carried over to the next days.
    expect(rollover(withToday(dino, { stepGoal: 12_000 }), '2026-11-10').today.stepGoal).toBe(12_000);
  });
});

describe('daily logic', () => {
  it('rewards fruit only up to the daily limit', () => {
    let dino = createDino('triceratops', 'Trixi', DAY);
    for (let i = 0; i < DAILY_LIMITS.fruit; i++) {
      const res = logFruit(dino);
      expect(res.rewarded).toBe(true);
      dino = res.dino;
    }
    const extra = logFruit(dino);
    expect(extra.rewarded).toBe(false);
    expect(dayXp(extra.dino.today)).toBe(dayXp(dino.today));
  });

  it('gives the fruit goal bonus at 3 portions and extra points beyond', () => {
    let dino = createDino('trex', 'Rexi', DAY);
    const xpAt = (n: number) => {
      while (dino.today.fruit < n) dino = logFruit(dino).dino;
      return dayXp(dino.today);
    };
    expect(xpAt(2)).toBe(2 * XP.fruit);
    expect(xpAt(FRUIT_GOAL)).toBe(FRUIT_GOAL * XP.fruit + XP.fruitGoalBonus);
    expect(xpAt(FRUIT_GOAL + 1)).toBe(FRUIT_GOAL * XP.fruit + XP.fruitGoalBonus + XP.extraFruit);
  });

  it('settles a successful day: XP is kept, streak grows, mood happy', () => {
    let dino = addSimulatedSteps(createDino('trex', 'Rexi', DAY), 10_000);
    expect(moodOf(dino)).toBe('happy');
    const xpBefore = totalXp(dino);
    dino = rollover(dino, '2026-11-09');
    expect(dino.streak).toBe(1);
    expect(totalXp(dino)).toBe(xpBefore);
    expect(dino.today.date).toBe('2026-11-09');
    expect(dino.today.goalCelebrated).toBe(false);
  });

  it('gets tired and finally sick when neglected for several days', () => {
    let dino = createDino('trex', 'Rexi', DAY);
    dino = rollover(dino, '2026-11-10');
    expect(moodOf(dino)).toBe('tired');
    dino = rollover(dino, '2026-11-15');
    expect(dino.health).toBeLessThan(30);
    expect(moodOf(dino)).toBe('sick');
  });

  it('uses Health Connect steps and sleep for days the app was closed', () => {
    const dino = createDino('trex', 'Rexi', DAY);
    const synced = applyHealthSync(
      dino,
      { steps: { [DAY]: 12_000, '2026-11-09': 11_000, '2026-11-10': 3_000 }, sleep: { '2026-11-10': 300 } },
      '2026-11-10',
    );
    expect(synced.history.map((h) => h.steps)).toEqual([12_000, 11_000]);
    expect(synced.streak).toBe(2);
    expect(synced.today.healthSteps).toBe(3_000);
    expect(synced.today.sleepMinutes).toBe(300);
  });
});

describe('workouts', () => {
  it('never double counts synced and manual minutes and gives a sync bonus', () => {
    let dino = setWorkout(createDino('trex', 'Rexi', DAY), 30);
    const manualCoins = dayCoins(dino.today);
    dino = withToday(dino, { syncedWorkoutMinutes: 35 });
    expect(workoutMinutes(dino.today)).toBe(35);
    expect(workoutTier(dino.today)).toBe(30);
    expect(dayCoins(dino.today) - manualCoins).toBe(WORKOUT.syncBonusCoins[30]);
  });

  it('a 60-minute workout fulfils the activity goal even with few steps', () => {
    let dino = { ...addSimulatedSteps(createDino('trex', 'Rexi', DAY), 1_000), missedDays: 1 };
    dino = setWorkout(dino, 60);
    expect(activityGoalReached(dino.today)).toBe(true);
    expect(goalReached(dino.today)).toBe(false);
    const next = rollover(dino, '2026-11-09');
    expect(next.missedDays).toBe(0);
    expect(next.streak).toBe(1);
  });

  it('counts stretching separately', () => {
    let dino = createDino('trex', 'Rexi', DAY);
    dino = logStretch(dino).dino;
    expect(stretchCount(dino.today)).toBe(1);
    expect(workoutTier(dino.today)).toBe(0);
    expect(dayXp(dino.today)).toBe(XP.stretch);
  });
});

describe('freezing', () => {
  it('a paused dino keeps its state – no days are settled while frozen', () => {
    const dino = { ...addSimulatedSteps(createDino('trex', 'Rexi', DAY), 3_000), health: 70, energy: 60 };
    const frozen = freeze(dino);
    // Today's steps are booked for the paused dino right away.
    expect(lifetimeSteps(frozen)).toBe(3_000);
    const back = thaw(frozen, emptyDay('2026-11-20'));
    expect(back.health).toBe(70);
    expect(back.missedDays).toBe(0);
    expect(back.history).toHaveLength(0);
  });
});

describe('rest days', () => {
  it('lasts until 06:00 of the next game day', () => {
    const dino = { ...createDino('trex', 'Rexi', '2026-11-10'), restDate: '2026-11-09' };
    expect(isResting(dino, new Date(2026, 10, 10, 5, 59))).toBe(true);
    expect(isResting(dino, new Date(2026, 10, 10, 6, 0))).toBe(false);
    // Two game days later (e.g. dev profile day skip) it's over, whatever the clock says.
    expect(isResting({ ...dino, today: emptyDay('2026-11-11') }, new Date(2026, 10, 10, 5, 0))).toBe(false);
  });
});

describe('sleep and energy', () => {
  it('starts with 80 % energy when there is no sleep data', () => {
    const dino = createDino('trex', 'Rexi', DAY);
    expect(displayEnergy(dino)).toBe(SLEEP.fallbackEnergy);
    // The rest is filled up by daily goals (here: the fruit goal).
    let fed = dino;
    for (let i = 0; i < FRUIT_GOAL; i++) fed = logFruit(fed).dino;
    expect(displayEnergy(fed)).toBe(100);
  });

  it('wakes up with full energy after a good night', () => {
    const dino = setSimulatedSleep({ ...createDino('trex', 'Rexi', DAY), energy: 20 }, 8 * 60);
    expect(displayEnergy(dino)).toBe(100);
    expect(isGroggy(dino)).toBe(false);
  });

  it('is groggy after a short night and recovers with steps', () => {
    let dino = setSimulatedSleep(createDino('trex', 'Rexi', DAY), 4 * 60);
    expect(displayEnergy(dino)).toBe(52);
    expect(moodOf(dino)).toBe('sleepy');
    dino = addSimulatedSteps(dino, 6_000);
    expect(displayEnergy(dino)).toBe(100);
    expect(isGroggy(dino)).toBe(false);
  });
});
