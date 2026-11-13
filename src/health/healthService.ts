import { Capacitor } from '@capacitor/core';
import { Health, type HealthSample } from '@capgo/capacitor-health';
import { addDays, fromDayKey, toDayKey } from '../domain/date';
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
    if (!isAndroid()) return { steps: false, sleep: false };
    try {
      const { readAuthorized } = await Health.checkAuthorization({ read: ['steps', 'sleep'] });
      return { steps: readAuthorized.includes('steps'), sleep: readAuthorized.includes('sleep') };
    } catch {
      return { steps: false, sleep: false };
    }
  },

  async requestPermissions(): Promise<HealthPermissions> {
    if (!isAndroid()) return { steps: false, sleep: false };
    const { readAuthorized } = await Health.requestAuthorization({ read: ['steps', 'sleep'] });
    return { steps: readAuthorized.includes('steps'), sleep: readAuthorized.includes('sleep') };
  },

  /** Daily step totals from `fromKey` (inclusive) up to now, keyed by YYYY-MM-DD. */
  async getDailySteps(fromKey: string): Promise<Record<string, number>> {
    if (!isAndroid()) return {};
    const { samples } = await Health.queryAggregated({
      dataType: 'steps',
      bucket: 'day',
      aggregation: 'sum',
      startDate: fromDayKey(fromKey).toISOString(),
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
   * Night sleep in minutes, keyed by the day of waking up (the night before
   * `fromKey` is included). Naps ending in the afternoon are ignored.
   */
  async getNightlySleep(fromKey: string): Promise<Record<string, number>> {
    if (!isAndroid()) return {};
    const start = fromDayKey(addDays(fromKey, -1));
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

  openHealthConnectSettings: () => Health.openHealthConnectSettings(),

  installHealthConnect: () => {
    // Capacitor hands non-web URLs to Android, which opens the Play Store.
    window.location.href = `market://details?id=${HEALTH_CONNECT_PACKAGE}`;
  },
};
