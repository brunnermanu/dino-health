import { describe, expect, it } from 'vitest';
import {
  addSimulatedSteps,
  applyHealthSync,
  createDino,
  displayEnergy,
  isGroggy,
  logFruit,
  moodOf,
  rollover,
  setSimulatedSleep,
  stageOf,
  totalXp,
} from './dino';
import { DAILY_LIMITS, STAGE_STEPS, STAGE_XP } from './rules';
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

  it('needs XP for teen and adult, but only after the toddler stage', () => {
    let dino: DinoState = { ...createDino('brachio', 'Longi', DAY), xp: STAGE_XP.adult };
    expect(stageOf(dino)).toBe('egg');
    dino = addSimulatedSteps(dino, STAGE_STEPS.toddler);
    expect(stageOf(dino)).toBe('adult');
    dino = { ...dino, xp: STAGE_XP.teen };
    expect(stageOf(dino)).toBe('teen');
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
    expect(extra.dino.health).toBe(dino.health);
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

describe('sleep and energy', () => {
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
