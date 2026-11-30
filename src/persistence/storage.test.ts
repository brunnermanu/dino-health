import { beforeEach, describe, expect, it } from 'vitest';
import { createDino } from '../domain/dino';
import { clearAppData, defaultAppData, loadAppData, saveAppData } from './storage';
import type { AppData } from '../domain/types';

/** Minimal in-memory localStorage for the node test environment. */
class MemoryStorage {
  private items = new Map<string, string>();
  getItem = (key: string) => this.items.get(key) ?? null;
  setItem = (key: string, value: string) => void this.items.set(key, value);
  removeItem = (key: string) => void this.items.delete(key);
  clear = () => this.items.clear();
}

const DAY = '2026-11-14';

const app = (name: string, patch: Partial<AppData['settings']> = {}): AppData => ({
  ...defaultAppData(),
  dino: createDino('trex', name, DAY),
  settings: { ...defaultAppData().settings, ...patch },
  profile: { ...defaultAppData().profile, coins: name === 'Echt' ? 111 : 999 },
});

describe('main and dev profile are strictly separated', () => {
  beforeEach(() => {
    (globalThis as { localStorage?: unknown }).localStorage = new MemoryStorage();
  });

  it('saves and loads each profile under its own key', () => {
    saveAppData(app('Echt'), 'main');
    saveAppData(app('Test', { devDayOffset: 5 }), 'dev');
    expect(loadAppData('main').dino?.name).toBe('Echt');
    expect(loadAppData('main').profile.coins).toBe(111);
    expect(loadAppData('dev').dino?.name).toBe('Test');
    expect(loadAppData('dev').settings.devDayOffset).toBe(5);
  });

  it('the main profile always runs on the real date and the real purchase', () => {
    saveAppData(app('Echt', { devDayOffset: 3, devTimeOfDay: 'night', devPremium: true, devSeason: 'winter', devGrowth: 3 }), 'main');
    const main = loadAppData('main');
    expect(main.settings.devDayOffset).toBe(0);
    expect(main.settings.devTimeOfDay).toBe('auto');
    expect(main.settings.devPremium).toBeNull();
    expect(main.settings.devSeason).toBeNull();
    expect(main.settings.devGrowth).toBeNull();
  });

  it('resetting the dev profile never touches the real dino', () => {
    saveAppData(app('Echt'), 'main');
    saveAppData(app('Test'), 'dev');
    clearAppData('dev');
    expect(loadAppData('dev').dino).toBeNull();
    expect(loadAppData('main').dino?.name).toBe('Echt');
  });
});
