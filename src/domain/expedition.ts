/**
 * Step tracking of an expedition – completely separate from the daily step counter.
 *
 * The daily counter (`daySteps`) is never touched. An expedition only remembers
 * where your day stood when it started (`dayBaseline`) and adds up everything
 * after that, across midnight and over several days. When Health Connect is
 * connected, the exact steps since the start timestamp are queried as well
 * (`healthSteps`) – that number wins, because it is immune to a watch syncing
 * the morning's steps only after the expedition has started.
 *
 * Example: 2,000 steps in the morning → start at noon → 2,000 more steps.
 * Daily counter: 4,000. Expedition: 2,000.
 */
import type { DayLog, DinoExpedition } from './types';

/** Your steps of a day (same as Dino.daySteps – duplicated to avoid an import cycle). */
const stepsOf = (day: DayLog) => day.healthSteps + day.simulatedSteps;

/** Starts (or resumes) walking: remembers the current moment and your day steps. */
export function startSegment(exp: DinoExpedition, today: DayLog, now = new Date()): DinoExpedition {
  return {
    ...exp,
    startedAt: now.toISOString(),
    dayBaseline: stepsOf(today),
    baselineDate: today.date,
    segmentSettled: 0,
    healthSteps: null,
  };
}

/** Steps of the current day that belong to the segment. */
function todayPart(exp: DinoExpedition, day: DayLog): number {
  const base = day.date === exp.baselineDate ? (exp.dayBaseline ?? 0) : 0;
  return Math.max(0, stepsOf(day) - base);
}

/** Steps of the running segment (Health Connect value when known, local delta otherwise). */
export function segmentSteps(exp: DinoExpedition, today: DayLog): number {
  if (exp.status !== 'active' || !exp.startedAt) return 0;
  if (exp.healthSteps !== null && exp.healthSteps !== undefined) return exp.healthSteps;
  return (exp.segmentSettled ?? 0) + todayPart(exp, today);
}

/** Total expedition steps (all segments, all days). */
export const expeditionProgress = (exp: DinoExpedition, today: DayLog) => exp.carried + segmentSteps(exp, today);

/** End of a game day: the day's steps after the start move into `segmentSettled`. */
export function settleExpeditionDay(exp: DinoExpedition | null, day: DayLog): DinoExpedition | null {
  if (!exp || exp.status !== 'active' || !exp.startedAt) return exp;
  return { ...exp, segmentSettled: (exp.segmentSettled ?? 0) + todayPart(exp, day) };
}

/** The dino goes off duty: the segment is booked into `carried` and closed. */
export function pauseSegment(exp: DinoExpedition | null, today: DayLog): DinoExpedition | null {
  if (!exp || exp.status !== 'active') return exp;
  return {
    ...exp,
    carried: exp.carried + segmentSteps(exp, today),
    startedAt: undefined,
    dayBaseline: undefined,
    baselineDate: undefined,
    segmentSettled: 0,
    healthSteps: null,
  };
}

/** Exact Health Connect steps since `startedAt`. */
export function withHealthSteps(exp: DinoExpedition | null, steps: number | null): DinoExpedition | null {
  if (!exp || exp.status !== 'active' || !exp.startedAt || steps === null) return exp;
  const value = Math.max(0, Math.round(steps));
  return value === exp.healthSteps ? exp : { ...exp, healthSteps: value };
}

/**
 * Migration of an expedition saved by app versions ≤ 1.x (lifetime-step baseline).
 * `legacySegment` = steps the old formula had counted for the running segment.
 */
export function migrateLegacyExpedition(exp: DinoExpedition, legacySegment: number, today: DayLog, now = new Date()): DinoExpedition {
  if (exp.status !== 'active' || exp.startedAt) return exp;
  return startSegment({ ...exp, carried: exp.carried + Math.max(0, legacySegment) }, today, now);
}
