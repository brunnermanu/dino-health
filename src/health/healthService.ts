import { Capacitor } from '@capacitor/core';
import { Health, type HealthSample, type Workout, type WorkoutType } from '@capgo/capacitor-health';
import { fromDayKey, toDayKey } from '../domain/date';
import type { WorkoutDay } from '../domain/dino';
import { SLEEP } from '../domain/rules';

/**
 * Thin adapter around the Health Connect plugin (@capgo/capacitor-health) so
 * the rest of the app never talks to the plugin directly (easy to swap or mock).
 *
 * Sleep from Garmin: the Garmin Connect app writes sleep sessions to Health
 * Connect (enable it in Garmin Connect → Settings → Health Connect).
 */
export type HealthAvailability = 'web' | 'not-installed' | 'available';

export interface HealthPermissions {
  steps: boolean;
  sleep: boolean;
  workouts: boolean;
}

/** The app only ever *reads* these data types (Health Connect privacy: minimal access). */
const READ_TYPES = ['steps', 'sleep', 'workouts'] as const;

const toPermissions = (readAuthorized: string[]): HealthPermissions => ({
  steps: readAuthorized.includes('steps'),
  sleep: readAuthorized.includes('sleep'),
  workouts: readAuthorized.includes('workouts'),
});

const NO_PERMISSIONS: HealthPermissions = { steps: false, sleep: false, workouts: false };

/** Workout types that count as stretching (separate points) instead of a workout. */
const STRETCH_TYPES: WorkoutType[] = ['stretching', 'flexibility', 'yoga', 'pilates', 'cooldown', 'mindAndBody', 'preparationAndRecovery'];

/** Duration of a session in minutes: endDate − startDate (falls back to the reported duration). */
function workoutMinutes(w: Workout): number {
  const span = (new Date(w.endDate).getTime() - new Date(w.startDate).getTime()) / 60_000;
  return Number.isFinite(span) && span > 0 ? span : (w.duration ?? 0) / 60;
}

/**
 * Start of the *real* calendar day (00:00 of the phone's system date) of
 * `fromKey`, but never later than today. Health data is always queried
 * against the real clock – never against a dev-mode shifted day.
 */
function realStart(fromKey: string): Date {
  const todayKey = toDayKey(new Date());
  return fromDayKey(fromKey < todayKey ? fromKey : todayKey);
}

const HEALTH_CONNECT_PACKAGE = 'com.google.android.apps.healthdata';

const isAndroid = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

/** Minutes actually asleep in a session (awake / in-bed phases excluded when stages are known). */
function asleepMinutes(sample: HealthSample): number {
  if (sample.stages?.length) {
    return sample.stages
      .filter((s) => s.stage !== 'awake' && s.stage !== 'inBed')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }
  return sample.value;
}

export const healthService = {
  async availability(): Promise<HealthAvailability> {
    if (!isAndroid()) return 'web';
    try {
      const { available } = await Health.isAvailable();
      return available ? 'available' : 'not-installed';
    } catch {
      return 'not-installed';
    }
  },

  async checkPermissions(): Promise<HealthPermissions> {
    if (!isAndroid()) return NO_PERMISSIONS;
    try {
      const { readAuthorized } = await Health.checkAuthorization({ read: [...READ_TYPES] });
      return toPermissions(readAuthorized);
    } catch {
      return NO_PERMISSIONS;
    }
  },

  async requestPermissions(): Promise<HealthPermissions> {
    if (!isAndroid()) return NO_PERMISSIONS;
    const { readAuthorized } = await Health.requestAuthorization({ read: [...READ_TYPES] });
    return toPermissions(readAuthorized);
  },

  /**
   * Daily step totals from 00:00 of the real day `fromKey` (inclusive) up to
   * now, keyed by the real YYYY-MM-DD.
   */
  async getDailySteps(fromKey: string): Promise<Record<string, number>> {
    if (!isAndroid()) return {};
    const { samples } = await Health.queryAggregated({
      dataType: 'steps',
      bucket: 'day',
      aggregation: 'sum',
      startDate: realStart(fromKey).toISOString(),
      endDate: new Date().toISOString(),
    });
    const result: Record<string, number> = {};
    for (const sample of samples) {
      const key = toDayKey(new Date(sample.startDate));
      result[key] = (result[key] ?? 0) + Math.round(sample.value);
    }
    return result;
  },

  /**
   * Exact steps from a timestamp (e.g. the start of an expedition) until now –
   * independent of calendar days, so steps walked before the start never count.
   */
  async getStepsSince(startIso: string): Promise<number | null> {
    if (!isAndroid()) return null;
    const start = new Date(startIso);
    const end = new Date();
    if (!(start.getTime() < end.getTime())) return 0;
    const { samples } = await Health.queryAggregated({
      dataType: 'steps',
      bucket: 'day',
      aggregation: 'sum',
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    });
    return samples.reduce((sum, sample) => sum + Math.round(sample.value), 0);
  },

  /**
   * Night sleep in minutes, keyed by the day of waking up (the night before
   * `fromKey` is included). Naps ending in the afternoon are ignored.
   */
  async getNightlySleep(fromKey: string): Promise<Record<string, number>> {
    if (!isAndroid()) return {};
    const start = realStart(fromKey);
    start.setDate(start.getDate() - 1);
    start.setHours(12);
    const { samples } = await Health.readSamples({
      dataType: 'sleep',
      startDate: start.toISOString(),
      endDate: new Date().toISOString(),
      limit: 200,
      ascending: true,
    });
    const result: Record<string, number> = {};
    for (const sample of samples) {
      const end = new Date(sample.endDate);
      if (end.getHours() >= SLEEP.nightEndsBeforeHour) continue;
      const key = toDayKey(end);
      result[key] = (result[key] ?? 0) + Math.round(asleepMinutes(sample));
    }
    return result;
  },

  /**
   * Workouts (Garmin, Technogym … via Health Connect "exercise" sessions) per
   * real day: minutes of workouts and the number of stretching sessions.
   */
  async getDailyWorkouts(fromKey: string): Promise<Record<string, WorkoutDay>> {
    if (!isAndroid()) return {};
    const { workouts } = await Health.queryWorkouts({
      startDate: realStart(fromKey).toISOString(),
      endDate: new Date().toISOString(),
      limit: 200,
      ascending: true,
    });
    const result: Record<string, WorkoutDay> = {};
    for (const w of workouts) {
      const key = toDayKey(new Date(w.startDate));
      const day = (result[key] ??= { minutes: 0, stretches: 0 });
      if (STRETCH_TYPES.includes(w.workoutType)) day.stretches += 1;
      else day.minutes += workoutMinutes(w);
    }
    return result;
  },

  openHealthConnectSettings: () => Health.openHealthConnectSettings(),

  installHealthConnect: () => {
    // Capacitor hands non-web URLs to Android, which opens the Play Store.
    window.location.href = `market://details?id=${HEALTH_CONNECT_PACKAGE}`;
  },
};
