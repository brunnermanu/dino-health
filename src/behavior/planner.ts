import type { Mood, Stage } from '../domain/types';

/**
 * What the dino is doing right now. Purely visual – derived from the game
 * state, never persisted.
 */
export type Activity =
  | 'idle' // stands and looks at the user
  | 'walk'
  | 'sit'
  | 'sniff' // sniffs the ground
  | 'lie' // lies on the ground, awake (tired / sick)
  | 'sleep' // night
  | 'rub' // rubs its eyes after a short night
  | 'celebrate' // jump for joy
  | 'cheer' // small happy nod – the "celebration" of a tired/sick dino
  | 'relax' // relax day: swings in the hammock
  | 'tremble' // egg: slight shiver
  | 'wobble'; // egg: strong wobble when steps come in

export interface BehaviorContext {
  stage: Stage;
  mood: Mood;
  night: boolean;
}

export interface BehaviorState {
  activity: Activity;
  /** Horizontal position of the sprite box, in % of the scene width (CSS `left`). */
  x: number;
  facing: 1 | -1;
  /** How long this activity lasts; for walks also the duration of the movement. */
  durationMs: number;
}

/** Width of the sprite box in % of the scene. */
export const SPRITE_WIDTH = 58;
export const CENTER_X = (100 - SPRITE_WIDTH) / 2;

/** Walkable range (sprite box `left` in %) – smaller dinos may go further out. */
const WALK_RANGE: Partial<Record<Stage, [number, number]>> = {
  toddler: [-20, 62],
  teen: [-10, 52],
  adult: [-4, 46],
};

/** Walking speed in % of the scene per second. */
const WALK_SPEED: Partial<Record<Stage, number>> = { toddler: 5, teen: 6.5, adult: 7.5 };

const SPEED_FACTOR: Record<Mood, number> = { happy: 1.1, normal: 1, sleepy: 0.55, tired: 0.4, sick: 0.3, relaxed: 0.5 };

export const isMobile = (stage: Stage) => stage in WALK_RANGE;
export const isEgg = (stage: Stage) => stage === 'egg' || stage === 'cracked';

/** Gait of the leg animation – slow when the dino is not feeling well. */
export const isSlow = (mood: Mood) => mood === 'tired' || mood === 'sick' || mood === 'sleepy';

type Weights = Partial<Record<Activity, number>>;

const MOOD_WEIGHTS: Record<Mood, Weights> = {
  happy: { walk: 45, idle: 20, sit: 12, sniff: 23 },
  normal: { walk: 42, idle: 20, sit: 20, sniff: 18 },
  sleepy: { walk: 28, rub: 32, sit: 25, idle: 15 },
  tired: { walk: 25, lie: 50, sit: 25 },
  sick: { walk: 22, lie: 78 },
  relaxed: { relax: 100 },
};

const DURATION: Partial<Record<Activity, [number, number]>> = {
  idle: [2500, 4500],
  sit: [4000, 8000],
  sniff: [2500, 4000],
  lie: [6000, 12000],
  rub: [2800, 2800],
  sleep: [60000, 60000],
  relax: [20000, 30000],
  tremble: [900, 900],
  celebrate: [1800, 1800],
  cheer: [1500, 1500],
  wobble: [1600, 1600],
};

const between = ([min, max]: [number, number], rng: () => number) => min + (max - min) * rng();

function pickWeighted(weights: Weights, rng: () => number): Activity {
  const entries = Object.entries(weights) as [Activity, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [activity, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return activity;
  }
  return entries[entries.length - 1][0];
}

export function clampToRange(stage: Stage, x: number): number {
  const range = WALK_RANGE[stage];
  return range ? Math.min(range[1], Math.max(range[0], x)) : CENTER_X;
}

export function initialBehavior(ctx: BehaviorContext): BehaviorState {
  return { activity: ctx.night && !isEgg(ctx.stage) ? 'sleep' : 'idle', x: CENTER_X, facing: 1, durationMs: 1500 };
}

const hold = (prev: BehaviorState, activity: Activity, x: number, rng: () => number): BehaviorState => ({
  activity,
  x,
  facing: prev.facing,
  durationMs: between(DURATION[activity] ?? [3000, 3000], rng),
});

/** Decides what the dino does next. */
export function nextBehavior(ctx: BehaviorContext, prev: BehaviorState, rng: () => number = Math.random): BehaviorState {
  const { stage, mood, night } = ctx;

  if (isEgg(stage)) {
    // Mostly still, every now and then a slight shiver.
    const tremble = prev.activity !== 'tremble' && rng() < 0.35;
    return { ...hold(prev, tremble ? 'tremble' : 'idle', CENTER_X, rng), facing: 1 };
  }

  if (night) return hold(prev, 'sleep', clampToRange(stage, prev.x), rng);

  if (stage === 'hatchling') {
    const weights: Weights = mood === 'sleepy' ? { idle: 50, rub: 50 } : { idle: 65, sniff: 35 };
    return { ...hold(prev, pickWeighted(weights, rng), CENTER_X, rng), facing: 1 };
  }

  const weights = { ...MOOD_WEIGHTS[mood] };
  // After resting, prefer to move again.
  if (prev.activity !== 'walk' && weights.walk) weights.walk *= 2;
  const activity = pickWeighted(weights, rng);
  // The hammock hangs in the middle of the scene.
  if (activity === 'relax') return hold(prev, 'relax', CENTER_X, rng);
  const x = clampToRange(stage, prev.x);

  if (activity !== 'walk') return hold(prev, activity, x, rng);

  const [min, max] = WALK_RANGE[stage]!;
  let target = between([min, max], rng);
  if (Math.abs(target - x) < 15) target = x - min > max - x ? min + (x - min) * 0.3 : max - (max - x) * 0.3;
  const speed = WALK_SPEED[stage]! * SPEED_FACTOR[mood];
  return {
    activity: 'walk',
    x: target,
    facing: target >= x ? 1 : -1,
    durationMs: (Math.abs(target - x) / speed) * 1000,
  };
}

/** Reaction to a reward (goal reached, quick log) or new steps. */
export function reactTo(
  trigger: 'celebrate' | 'nudge',
  ctx: BehaviorContext,
  prev: BehaviorState,
  currentX: number,
  rng: () => number = Math.random,
): BehaviorState | null {
  const { stage, mood } = ctx;
  if (isEgg(stage)) return hold(prev, 'wobble', CENTER_X, rng);
  if (trigger === 'nudge') return null;
  const tooWeak = mood === 'tired' || mood === 'sick';
  return hold(prev, tooWeak ? 'cheer' : 'celebrate', clampToRange(stage, currentX), rng);
}
