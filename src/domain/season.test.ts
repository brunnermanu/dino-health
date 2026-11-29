import { describe, expect, it } from 'vitest';
import {
  GROWTH_STEPS,
  MAX_GROWTH,
  detectHemisphere,
  growthLevel,
  hasDetail,
  progressDays,
  seasonOf,
} from './season';
import type { AppData, DinoState } from './types';

const d = (month: number, day = 15) => new Date(2026, month - 1, day, 12);

describe('seasonOf', () => {
  it('uses meteorological seasons in the north', () => {
    expect(seasonOf(d(3, 1), 'north')).toBe('spring');
    expect(seasonOf(d(5, 31), 'north')).toBe('spring');
    expect(seasonOf(d(6, 1), 'north')).toBe('summer');
    expect(seasonOf(d(8, 31), 'north')).toBe('summer');
    expect(seasonOf(d(9, 1), 'north')).toBe('autumn');
    expect(seasonOf(d(11, 30), 'north')).toBe('autumn');
    expect(seasonOf(d(12, 1), 'north')).toBe('winter');
    expect(seasonOf(d(1), 'north')).toBe('winter');
    expect(seasonOf(d(2, 28), 'north')).toBe('winter');
  });

  it('is shifted by six months in the south', () => {
    expect(seasonOf(d(1), 'south')).toBe('summer');
    expect(seasonOf(d(4), 'south')).toBe('autumn');
    expect(seasonOf(d(7), 'south')).toBe('winter');
    expect(seasonOf(d(10), 'south')).toBe('spring');
    expect(seasonOf(d(12, 1), 'south')).toBe('summer');
    expect(seasonOf(d(2, 28), 'south')).toBe('summer');
  });

  it('defaults to the north', () => {
    expect(seasonOf(d(7))).toBe('summer');
  });
});

describe('detectHemisphere', () => {
  it('recognises southern time zones', () => {
    for (const tz of [
      'Australia/Sydney',
      'Australia/Perth',
      'Pacific/Auckland',
      'Antarctica/Casey',
      'America/Argentina/Buenos_Aires',
      'America/Santiago',
      'America/Sao_Paulo',
      'America/Lima',
      'Africa/Johannesburg',
      'Indian/Mauritius',
    ]) {
      expect(detectHemisphere(tz, 'de-DE'), tz).toBe('south');
    }
  });

  it('keeps northern time zones in the north, even with a southern locale', () => {
    for (const tz of ['Europe/Zurich', 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo', 'Africa/Cairo']) {
      expect(detectHemisphere(tz, 'en-AU'), tz).toBe('north');
    }
  });

  it('uses the locale region when the time zone is not informative', () => {
    expect(detectHemisphere('UTC', 'en-AU')).toBe('south');
    expect(detectHemisphere('Etc/GMT', 'pt-BR')).toBe('south');
    expect(detectHemisphere('', 'es_AR')).toBe('south');
    expect(detectHemisphere('UTC', 'de-CH')).toBe('north');
    expect(detectHemisphere('UTC', 'en')).toBe('north');
  });
});

describe('growthLevel', () => {
  it('starts plain and grows at the table thresholds', () => {
    expect(growthLevel(0)).toBe(0);
    GROWTH_STEPS.forEach((step, i) => {
      expect(growthLevel(step.days - 1)).toBe(i);
      expect(growthLevel(step.days)).toBe(i + 1);
    });
  });

  it('saturates', () => {
    expect(growthLevel(60)).toBe(MAX_GROWTH);
    expect(growthLevel(10_000)).toBe(MAX_GROWTH);
  });

  it('has a sorted table that saturates at ~60 days', () => {
    const days = GROWTH_STEPS.map((s) => s.days);
    expect([...days].sort((a, b) => a - b)).toEqual(days);
    expect(days[days.length - 1]).toBeLessThanOrEqual(60);
  });

  it('unlocks details in order', () => {
    expect(hasDetail(0, 'grass')).toBe(false);
    expect(hasDetail(1, 'grass')).toBe(true);
    expect(hasDetail(1, 'stones')).toBe(false);
    expect(hasDetail(MAX_GROWTH, 'birds')).toBe(true);
  });
});

describe('progressDays', () => {
  const dino = (id: string, historyLength: number, goalDays: number) =>
    ({
      id,
      history: Array.from({ length: historyLength }, () => ({})),
      stats: { goalDays },
    }) as unknown as DinoState;
  const data = (active: DinoState | null, roster: DinoState[]) =>
    ({ dino: active, profile: { roster } }) as unknown as AppData;

  it('is 0 without dinos', () => {
    expect(progressDays(data(null, []))).toBe(0);
  });

  it('sums the history of the active and roster dinos', () => {
    expect(progressDays(data(dino('a', 5, 2), [dino('b', 10, 4), dino('c', 3, 0)]))).toBe(18);
  });

  it('uses goalDays as a lower bound for capped histories', () => {
    expect(progressDays(data(dino('a', 60, 90), []))).toBe(90);
  });

  it('does not count the active dino twice', () => {
    const a = dino('a', 7, 0);
    expect(progressDays(data(a, [a]))).toBe(7);
  });
});
