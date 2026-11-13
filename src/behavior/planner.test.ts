import { describe, expect, it } from 'vitest';
import { initialBehavior, nextBehavior, reactTo, type BehaviorContext } from './planner';

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('behavior planner', () => {
  it('lets a healthy toddler walk with a duration matching the distance', () => {
    const ctx: BehaviorContext = { stage: 'toddler', mood: 'normal', night: false };
    const next = nextBehavior(ctx, initialBehavior(ctx), seq(0.01, 0.9));
    expect(next.activity).toBe('walk');
    expect(next.facing).toBe(1);
    expect(next.durationMs).toBeGreaterThan(1000);
  });

  it('sleeps at night', () => {
    const ctx: BehaviorContext = { stage: 'adult', mood: 'happy', night: true };
    expect(nextBehavior(ctx, initialBehavior(ctx)).activity).toBe('sleep');
  });

  it('never leaves the egg position', () => {
    const ctx: BehaviorContext = { stage: 'cracked', mood: 'happy', night: false };
    for (let i = 0; i < 20; i++) {
      const next = nextBehavior(ctx, initialBehavior(ctx));
      expect(['idle', 'tremble']).toContain(next.activity);
    }
  });

  it('only jumps for joy when healthy', () => {
    const healthy: BehaviorContext = { stage: 'teen', mood: 'normal', night: false };
    const sick: BehaviorContext = { stage: 'teen', mood: 'sick', night: false };
    expect(reactTo('celebrate', healthy, initialBehavior(healthy), 20)?.activity).toBe('celebrate');
    expect(reactTo('celebrate', sick, initialBehavior(sick), 20)?.activity).toBe('cheer');
  });

  it('walks slower when tired', () => {
    const rng = () => 0.01;
    const fast = nextBehavior({ stage: 'adult', mood: 'normal', night: false }, { activity: 'idle', x: 46, facing: 1, durationMs: 0 }, rng);
    const slow = nextBehavior({ stage: 'adult', mood: 'tired', night: false }, { activity: 'idle', x: 46, facing: 1, durationMs: 0 }, rng);
    expect(fast.activity).toBe('walk');
    expect(slow.activity).toBe('walk');
    expect(slow.durationMs).toBeGreaterThan(fast.durationMs * 2);
  });
});
