/**
 * Tests for the rules of the 2026-11 update: expedition step tracking, workout
 * share of the daily goal, single-day quest milestones, "Brüllend fit", step
 * goal changes from the next day, minigame unlocks and save-game safety.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { addSimulatedSteps, activityGoalReached, createDino, daySteps, goalProgress, setWorkout, stepsToGoal, withToday, workoutLogged } from './dino';
import * as Game from './game';
import { minigameViews } from './catalog/minigames';
import { CURRENT_SCHEMA, defaultAppData, loadAppData, parseAppData, saveAppData, storageKey } from '../persistence/storage';
import type { AppData, DinoState } from './types';

const DAY = '2026-11-09';

function adult(premium = true): AppData {
  const dino = { ...createDino('trex', 'Rexi', DAY, 'rexi'), settledSteps: 40_000 };
  return { ...defaultAppData(), dino, settings: { ...defaultAppData().settings, premium }, profile: { ...defaultAppData().profile, freeSpecies: 'trex' } };
}
const steps = (app: AppData, n: number): AppData => ({ ...app, dino: addSimulatedSteps(app.dino!, n) });

describe('expedition steps are tracked separately from the day counter', () => {
  it('2,000 in the morning, start at noon, 2,000 more → day 4,000 / expedition 2,000', () => {
    let app = steps(adult(), 2_000);
    app = Game.startExpedition(app, 'trex-cave', new Date(2026, 10, 9, 12));
    app = steps(app, 2_000);
    expect(daySteps(app.dino!.today)).toBe(4_000);
    expect(Game.currentExpedition(app)!.steps).toBe(2_000);
  });

  it('keeps counting over midnight and several days', () => {
    let app = steps(adult(), 1_000);
    app = Game.startExpedition(app, 'trex-cave');
    app = steps(app, 1_500);
    app = Game.syncDay(app, '2026-11-10');
    expect(daySteps(app.dino!.today)).toBe(0);
    expect(Game.currentExpedition(app)!.steps).toBe(1_500);
    app = steps(app, 2_000);
    expect(Game.currentExpedition(app)!.steps).toBe(3_500);
    app = Game.syncDay(app, '2026-11-12', { steps: { '2026-11-11': 3_000 } });
    expect(Game.currentExpedition(app)!.steps).toBe(6_500);
  });

  it('prefers the exact Health Connect steps since the start timestamp', () => {
    let app = steps(adult(), 500);
    app = Game.startExpedition(app, 'trex-cave');
    // The watch syncs the morning late: the day counter jumps, the expedition must not.
    app = steps(app, 3_500);
    app = Game.applyExpeditionHealthSteps(app, 2_000);
    expect(daySteps(app.dino!.today)).toBe(4_000);
    expect(Game.currentExpedition(app)!.steps).toBe(2_000);
  });

  it('pauses while another dino is active and resumes afterwards', () => {
    let app = Game.startExpedition(adult(), 'trex-cave');
    app = steps(app, 1_000);
    app = Game.hatchDino(app, 'brachio', 'Longi', DAY);
    app = steps(app, 5_000); // walked for the egg
    app = Game.switchDino(app, 'rexi', DAY);
    app = steps(app, 500);
    expect(Game.currentExpedition(app)!.steps).toBe(1_500);
  });

  it('migrates a running expedition of an old save without losing progress', () => {
    const dino: DinoState = {
      ...createDino('trex', 'Rexi', DAY, 'rexi'),
      settledSteps: 40_000,
      expedition: { id: 'trex-cave', startDate: DAY, status: 'active', carried: 300, baseline: 39_000 },
    };
    const migrated = parseAppData({ version: 2, dino, settings: {}, profile: {} });
    expect(migrated.dino!.expedition!.startedAt).toBeTruthy();
    expect(Game.currentExpedition(migrated)!.steps).toBe(1_300);
    // Idempotent: loading again doesn't add anything.
    expect(Game.currentExpedition(parseAppData(JSON.parse(JSON.stringify(migrated))))!.steps).toBe(1_300);
  });
});

describe('workouts count towards the daily goal', () => {
  const day = (stepCount: number, minutes: 0 | 30 | 45 | 60) => withToday(createDino('trex', 'R', DAY), { simulatedSteps: stepCount, workoutMinutes: minutes }).today;

  it('60 min = goal reached, 45 min = 3/4, 30 min = 1/2', () => {
    expect(activityGoalReached(day(0, 60))).toBe(true);
    expect(goalProgress(day(0, 45))).toBeCloseTo(0.75);
    expect(stepsToGoal(day(0, 45))).toBe(2_000);
    expect(activityGoalReached(day(1_999, 45))).toBe(false);
    expect(activityGoalReached(day(2_000, 45))).toBe(true);
    expect(stepsToGoal(day(0, 30))).toBe(4_000);
    expect(activityGoalReached(day(4_000, 30))).toBe(true);
  });

  it('synced minutes count linearly (20 min = 1/3)', () => {
    const d = { ...day(0, 0), syncedWorkoutMinutes: 20 };
    expect(goalProgress(d)).toBeCloseTo(1 / 3);
  });

  it('locks manual entry once any workout is recorded today', () => {
    let dino = setWorkout(createDino('trex', 'R', DAY), 30);
    expect(workoutLogged(dino.today)).toBe(true);
    expect(setWorkout(dino, 60).today.workoutMinutes).toBe(30);
    dino = setWorkout(dino, 0); // undo a manual entry
    expect(dino.today.workoutMinutes).toBe(0);
    const synced = withToday(createDino('trex', 'R', DAY), { syncedWorkoutMinutes: 25 });
    expect(workoutLogged(synced.today)).toBe(true);
    expect(setWorkout(synced, 60).today.workoutMinutes).toBe(0);
  });
});

describe('side quests', () => {
  it('a single-day milestone shows 0 % until it is reached on one day', () => {
    let app = steps(adult(), 12_000);
    app = Game.syncDay(app, '2026-11-10');
    const power = () => Game.questViews(app.dino!).find((q) => q.quest.id === 'trex-power')!;
    expect(power().progress).toBe(0);
    expect(power().value).toBe(12_000);
    app = steps(app, 15_000);
    expect(power().progress).toBe(15_000);
    expect(power().done).toBe(true);
  });

  it('"Brüllend fit" counts workouts only, never stretching', () => {
    let app = adult();
    for (let i = 0; i < 3; i++) {
      app = { ...app, dino: withToday(app.dino!, { stretches: 3 }) };
      app = Game.syncDay(app, `2026-11-${10 + i}`);
    }
    const roar = () => Game.questViews(app.dino!).find((q) => q.quest.id === 'trex-roar')!;
    expect(roar().progress).toBe(0);
    app = { ...app, dino: setWorkout(app.dino!, 30) };
    expect(roar().progress).toBe(1);
  });
});

describe('step goal history', () => {
  it('a change applies tomorrow and never rewrites past days', () => {
    let app = steps(adult(), 9_000);
    app = Game.syncDay(app, DAY);
    app = { ...app, settings: { ...app.settings, stepGoal: 12_000 } };
    app = Game.syncDay(app, DAY);
    expect(app.dino!.today.stepGoal).toBe(8_000);
    expect(activityGoalReached(app.dino!.today)).toBe(true);
    app = Game.syncDay(app, '2026-11-10');
    expect(app.dino!.history.at(-1)).toMatchObject({ date: DAY, stepGoal: 8_000, goalReached: true });
    expect(app.dino!.today.stepGoal).toBe(12_000);
  });
});

describe('minigames', () => {
  it('free: only the runner, unlocked by steps', () => {
    const free = adult(false);
    const views = minigameViews(free);
    expect(views.filter((v) => v.visible).map((v) => v.game.id)).toEqual(['runner']);
    expect(views[0].playable).toBe(true); // 40,000 steps
    expect(minigameViews({ ...free, dino: { ...free.dino!, settledSteps: 1_000 } })[0].playable).toBe(false);
  });

  it('premium: 3 more games, unlocked one after another by milestones', () => {
    const app = adult(true);
    const byId = Object.fromEntries(minigameViews(app).map((v) => [v.game.id, v]));
    expect(byId.meteor.playable).toBe(true); // 40,000 steps
    expect(byId.fossil.playable).toBe(false); // needs goal days
    expect(byId.hurdles.playable).toBe(false); // needs 100,000 steps
    expect(Game.recordMinigameRun(app, 1_000, 0, 'hurdles').coins).toBe(0);
    expect(Game.recordMinigameRun(app, 1_500, 2, 'meteor').coins).toBe(12);
  });
});

describe('save game safety', () => {
  class MemoryStorage {
    items = new Map<string, string>();
    getItem = (key: string) => this.items.get(key) ?? null;
    setItem = (key: string, value: string) => void this.items.set(key, value);
    removeItem = (key: string) => void this.items.delete(key);
  }
  let storage: MemoryStorage;
  beforeEach(() => {
    storage = new MemoryStorage();
    (globalThis as { localStorage?: unknown }).localStorage = storage;
  });

  it('an unreadable save is kept and never overwritten by an empty game', () => {
    storage.setItem(storageKey('main'), '{"version": 99, "dino": {"name": "Zukunft"}}');
    const loaded = loadAppData('main');
    expect(loaded.dino).toBeNull();
    saveAppData(loaded, 'main');
    expect(storage.getItem(storageKey('main'))).toContain('Zukunft');
    expect([...storage.items.keys()].some((k) => k.includes(':rescue-'))).toBe(true);
  });

  it('keeps a copy of the old save before the first migration', () => {
    const old = { version: 2, dino: createDino('trex', 'Alt', DAY), settings: {}, profile: { coins: 5 } };
    storage.setItem(storageKey('main'), JSON.stringify(old));
    const loaded = loadAppData('main');
    expect(loaded.schema).toBe(CURRENT_SCHEMA);
    expect(loaded.dino!.name).toBe('Alt');
    expect(storage.getItem(`${storageKey('main')}:pre-schema-${CURRENT_SCHEMA}`)).toContain('Alt');
  });
});
