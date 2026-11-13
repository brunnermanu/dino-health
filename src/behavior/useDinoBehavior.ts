import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Mood, Stage } from '../domain/types';
import { initialBehavior, nextBehavior, reactTo, type BehaviorContext, type BehaviorState } from './planner';

export interface BehaviorTrigger {
  kind: 'celebrate' | 'nudge';
  /** Increase to fire the trigger again. */
  key: number;
}

interface Options {
  stage: Stage;
  mood: Mood;
  night: boolean;
  trigger: BehaviorTrigger | null;
  /** Element whose CSS `left` is animated – used to stop a walk where it currently is. */
  spriteRef: RefObject<HTMLElement | null>;
  /** Stop wandering and cheer on the spot (e.g. while the treasure chest opens). */
  paused?: boolean;
}

/** Reads the current (mid-transition) `left` of the sprite in % of its parent. */
function measureX(el: HTMLElement | null): number | null {
  const parent = el?.parentElement;
  if (!el || !parent || parent.clientWidth === 0) return null;
  return (parseFloat(getComputedStyle(el).left) / parent.clientWidth) * 100;
}

/**
 * Small state machine driving the dino's visual behaviour:
 * walk ↔ idle / sit / sniff, lying when unwell, sleeping at night,
 * jumping for joy on triggers.
 */
export function useDinoBehavior({ stage, mood, night, trigger, spriteRef, paused = false }: Options): BehaviorState {
  const ctx: BehaviorContext = { stage, mood, night };
  const ctxRef = useRef(ctx);
  const [state, setState] = useState<BehaviorState>(() => initialBehavior(ctx));

  // Keep the latest context for timers (declared first so it runs before the effects below).
  useEffect(() => {
    ctxRef.current = { stage, mood, night };
  });

  /** Stops any running walk at the dino's current position. */
  const here = (prev: BehaviorState) => (prev.activity === 'walk' ? (measureX(spriteRef.current) ?? prev.x) : prev.x);

  // Main loop: when the current activity is over, plan the next one.
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => setState((prev) => nextBehavior(ctxRef.current, prev)), state.durationMs);
    return () => window.clearTimeout(timer);
  }, [state, paused]);

  // Pause: stand still where we are and cheer; afterwards continue normally.
  useEffect(() => {
    setState((prev) =>
      paused
        ? { activity: 'cheer', x: here(prev), facing: prev.facing, durationMs: 0 }
        : nextBehavior(ctxRef.current, { ...prev, x: here(prev) }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  // Context changed (night, stage, mood) → re-plan right away.
  useEffect(() => {
    setState((prev) => nextBehavior(ctxRef.current, { ...prev, x: here(prev) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, mood, night]);

  // Rewards / new steps.
  useEffect(() => {
    if (!trigger || trigger.key === 0) return;
    setState((prev) => reactTo(trigger.kind, ctxRef.current, prev, here(prev)) ?? prev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger?.key]);

  return state;
}
