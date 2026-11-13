import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { billingService, type PurchaseOutcome } from '../billing/billingService';
import { addDays, currentDayKey } from '../domain/date';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import type { AppData, DinoState, ReminderKind, Settings, Species, TimeOfDayOverride, WorkoutTier } from '../domain/types';
import { healthService } from '../health/healthService';
import { exportBackup, parseBackup } from '../persistence/backup';
import {
  activeStorageProfile,
  clearAppData,
  defaultAppData,
  loadAppData,
  saveAppData,
  setActiveStorageProfile,
  type StorageProfile,
} from '../persistence/storage';
import { notificationService } from '../reminders/notificationService';
import { useReminderScheduler } from '../reminders/useReminderScheduler';

const REFRESH_INTERVAL_MS = 60_000;
const HEALTH_SYNC_INTERVAL_MS = 5 * 60_000;

export type SyncStatus =
  | { state: 'idle' }
  | { state: 'syncing' }
  | { state: 'ok'; at: Date }
  | { state: 'error'; message: string };

/** Shifts the keys of a per-day record by `days` (maps real days onto dev-profile days). */
function shiftKeys<T>(record: Record<string, T>, days: number): Record<string, T> {
  if (!days) return record;
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [addDays(key, days), value]));
}

export function useAppStore() {
  const [storageProfile, setStorageProfile] = useState<StorageProfile>(activeStorageProfile);
  const [data, setData] = useState<AppData>(() => loadAppData(storageProfile));
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ state: 'idle' });
  const dataRef = useRef(data);
  /** Dev tools & cheats: only in dev builds AND only in the dev profile – never in production. */
  const devTools = import.meta.env.DEV && storageProfile === 'dev';
  const premium = Game.isPremium(data.settings);

  useEffect(() => {
    dataRef.current = data;
    saveAppData(data, storageProfile);
  }, [data, storageProfile]);

  /** The game day: the real date, shifted only in the dev profile. */
  const todayKey = (settings: Settings) => currentDayKey(settings.devDayOffset);

  /**
   * Applies `fn` to the active dino after making sure the calendar day is current,
   * then records activity (new steps) for the desk reminder.
   */
  const updateDino = useCallback((fn: (dino: DinoState) => DinoState) => {
    setData((d) => {
      const synced = Game.syncDay(d, todayKey(d.settings));
      return synced.dino ? { ...synced, dino: Dino.trackActivity(fn(synced.dino)) } : synced;
    });
  }, []);

  /** Applies an app-level (dino + profile) change after syncing the day. */
  const updateGame = useCallback((fn: (data: AppData) => AppData) => {
    setData((d) => fn(Game.syncDay(d, todayKey(d.settings))));
  }, []);

  /** Current state, synced to today – for actions that need to report a result. */
  const current = () => Game.syncDay(dataRef.current, todayKey(dataRef.current.settings));

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  /**
   * Day rollover + Health Connect sync (steps, sleep, workouts). Health data is
   * ALWAYS queried for the phone's real date (00:00 of the real day until now);
   * a dev-profile day shift is mapped onto the result afterwards.
   */
  const refresh = useCallback(async () => {
    const { dino, settings } = dataRef.current;
    if (!dino) return;
    if (!settings.healthConnected) {
      updateDino((d) => d);
      return;
    }
    const offset = settings.devDayOffset;
    const realFrom = addDays(dino.today.date, -offset);
    setSyncStatus({ state: 'syncing' });
    try {
      const steps = await healthService.getDailySteps(realFrom);
      // Sleep and workouts are optional – a failure must not block the step sync.
      const optional = <T,>(enabled: boolean, job: () => Promise<Record<string, T>>, what: string) =>
        enabled
          ? job().catch((error) => {
              console.warn(`${what} sync failed`, error);
              return {} as Record<string, T>;
            })
          : Promise.resolve({} as Record<string, T>);
      const sleep = await optional(settings.healthSleep, () => healthService.getNightlySleep(realFrom), 'Sleep');
      const workouts = await optional(settings.healthWorkouts, () => healthService.getDailyWorkouts(realFrom), 'Workout');
      const health: Dino.HealthData = { steps: shiftKeys(steps, offset), sleep: shiftKeys(sleep, offset), workouts: shiftKeys(workouts, offset) };
      setData((d) => {
        const synced = Game.syncDay(d, todayKey(d.settings), health);
        return synced.dino ? { ...synced, dino: Dino.trackActivity(synced.dino) } : synced;
      });
      setSyncStatus({ state: 'ok', at: new Date() });
    } catch (error) {
      console.error('Health Connect sync failed', error);
      updateDino((d) => d);
      setSyncStatus({ state: 'error', message: 'Schritte konnten nicht geladen werden' });
    }
  }, [updateDino]);

  // Periodic refresh, on app start / resume and whenever the connection / dev day changes.
  useEffect(() => {
    void refresh();
    const tick = setInterval(() => updateDino((d) => d), REFRESH_INTERVAL_MS);
    const sync = setInterval(() => void refresh(), HEALTH_SYNC_INTERVAL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    // Native: re-fetch steps & workouts whenever the app comes back to the foreground.
    const listener = Capacitor.isNativePlatform()
      ? CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) void refresh();
        })
      : null;
    return () => {
      clearInterval(tick);
      clearInterval(sync);
      document.removeEventListener('visibilitychange', onVisible);
      void listener?.then((l) => l.remove());
    };
  }, [refresh, updateDino, data.settings.healthConnected, data.settings.healthWorkouts, data.settings.devDayOffset, storageProfile]);

  // Lifetime unlock: re-check the Google Play purchase silently on every start.
  useEffect(() => {
    void billingService.checkEntitlement().then((owned) => {
      if (owned !== null && owned !== dataRef.current.settings.premium) updateSettings({ premium: owned });
    });
  }, [updateSettings, storageProfile]);

  useReminderScheduler(data);

  const actions = useMemo(
    () => ({
      /** First dino (onboarding) or a new egg from the roster. */
      hatchDino: (species: Species, name: string, mystery = false) => updateGame((d) => Game.hatchDino(d, species, name, todayKey(d.settings), mystery)),
      revealMysterySpecies: () => Game.revealMysterySpecies(current()),
      switchDino: (id: string) => updateGame((d) => Game.switchDino(d, id, todayKey(d.settings))),
      claimMastery: () => updateGame((d) => Game.claimMastery(d)),

      /** "App zurücksetzen": deletes every local data of this app (profile). */
      resetApp: async () => {
        clearAppData(storageProfile);
        await notificationService.cancelAll().catch(() => undefined);
        // The Google Play purchase stays valid and is restored on the next check.
        setData({ ...defaultAppData(), settings: { ...defaultAppData().settings, premium: dataRef.current.settings.premium } });
      },

      // ---- Backup ----
      exportBackup: () => exportBackup(dataRef.current),
      /** Replaces the save game with the file's content. Throws a readable error. */
      importBackup: (text: string) => {
        const imported = parseBackup(text);
        setData({ ...imported, settings: { ...imported.settings, premium: dataRef.current.settings.premium } });
        return imported;
      },

      // ---- Premium ----
      purchasePremium: async (): Promise<PurchaseOutcome> => {
        const outcome = await billingService.purchase();
        if (outcome === 'purchased') updateSettings({ premium: true });
        return outcome;
      },
      restorePurchases: async (): Promise<boolean> => {
        const owned = await billingService.restore();
        updateSettings({ premium: owned });
        return owned;
      },

      // ---- Expeditions ----
      startExpedition: (id: string) => updateGame((d) => Game.startExpedition(d, id)),
      abandonExpedition: () => updateGame(Game.abandonExpedition),
      /** Collects the reward of a finished expedition (also stored as pendingReveal). */
      claimExpedition: (): Game.ClaimResult => {
        const roll = Math.random();
        const result = Game.claimExpedition(current(), () => roll);
        if (result.treasure) updateGame((d) => Game.claimExpedition(d, () => roll).data);
        return result;
      },
      dismissReveal: () => updateGame(Game.dismissReveal),
      skipExpedition: () => updateGame(Game.skipExpeditionToday),
      openExpeditionPicker: () => updateGame(Game.reopenExpeditionPrompt),

      claimQuest: (id: string) => updateGame((d) => Game.claimQuest(d, id)),

      // ---- Shop & wardrobe ----
      buyItem: (id: string, priceIndex = 0): Game.BuyResult => {
        const result = Game.buyItem(current(), id, priceIndex);
        if (result.ok) {
          updateGame((d) => {
            const bought = Game.buyItem(d, id, priceIndex);
            return bought.ok ? bought.data : d;
          });
        }
        return result;
      },
      feed: (id: string): Game.BuyResult => {
        const result = Game.feed(current(), id);
        if (result.ok) {
          updateGame((d) => {
            const fed = Game.feed(d, id);
            return fed.ok ? fed.data : d;
          });
        }
        return result;
      },
      /** `dinoId` = restyle a master dino from the roster. */
      toggleEquip: (id: string, dinoId?: string) => updateGame((d) => Game.toggleEquip(d, id, dinoId)),
      exchangeBerry: () => updateGame(Game.exchangeBerry),
      activateRelaxDay: () => updateGame((d) => Game.activateRelaxDay(d, new Date())),

      // ---- Lucky egg & minigame ----
      openLuckyEgg: (): Game.LuckyLoot | null => {
        // Same random rolls for the preview and the state update.
        const rolls = [Math.random(), Math.random(), Math.random()];
        const rngFrom = () => {
          let i = 0;
          return () => rolls[i++] ?? 0.5;
        };
        const result = Game.openLuckyEgg(current(), rngFrom());
        if (result.loot) updateGame((d) => Game.openLuckyEgg(d, rngFrom()).data);
        return result.loot;
      },
      recordMinigameRun: (score: number, collected: number): number => {
        const result = Game.recordMinigameRun(current(), score, collected);
        updateGame((d) => Game.recordMinigameRun(d, score, collected).data);
        return result.coins;
      },

      renameDino: (name: string) => updateDino((d) => ({ ...d, name: name.trim() || d.name })),

      // ---- Daily goals ----
      /** Returns whether a reward was granted. */
      logFruit: () => {
        const dino = dataRef.current.dino;
        const rewarded = dino ? Dino.logFruit(dino).rewarded : false;
        updateDino((d) => Dino.logFruit(d).dino);
        return rewarded;
      },
      undoFruit: () => updateDino(Dino.undoFruit),
      setWorkout: (minutes: WorkoutTier) => updateDino((d) => Dino.setWorkout(d, minutes)),
      logStretch: () => {
        const dino = dataRef.current.dino;
        const rewarded = dino ? Dino.logStretch(dino).rewarded : false;
        updateDino((d) => Dino.logStretch(d).dino);
        return rewarded;
      },

      acknowledgeStage: () => updateDino(Dino.acknowledgeStage),

      /** Requests steps, sleep and workouts (read only). Steps are required, the rest optional. */
      connectHealth: async () => {
        const granted = await healthService.requestPermissions();
        updateSettings({ healthConnected: granted.steps, healthSleep: granted.sleep, healthWorkouts: granted.workouts });
        return granted;
      },

      disconnectHealth: () => updateSettings({ healthConnected: false, healthSleep: false, healthWorkouts: false }),

      markGoalCelebrated: () => updateDino(Dino.markGoalCelebrated),

      snoozeReminder: (kind: ReminderKind) => updateDino((d) => Dino.snoozeReminder(d, kind)),

      /** Turns Android notifications on (asks for permission) or off. Returns the new state. */
      setRemindersEnabled: async (enabled: boolean): Promise<boolean> => {
        if (!enabled) {
          updateSettings({ remindersEnabled: false });
          await notificationService.cancelAll();
          return false;
        }
        const granted = await notificationService.requestPermission();
        updateSettings({ remindersEnabled: granted });
        return granted;
      },

      setOfficeReminders: (officeReminders: boolean) => updateSettings({ officeReminders }),

      /** Dev builds: switch between the main profile (real data) and the dev profile. */
      switchStorageProfile: (next: StorageProfile) => {
        if (!import.meta.env.DEV) return;
        saveAppData(dataRef.current, storageProfile);
        setActiveStorageProfile(next);
        const loaded = loadAppData(next);
        dataRef.current = loaded;
        setStorageProfile(next);
        setData(loaded);
      },

      // ---- Dev tools (dev profile only) ----
      simulateSteps: (steps: number) => updateDino((d) => Dino.addSimulatedSteps(d, steps)),
      addBonusXp: (xp: number) => updateDino((d) => Dino.addBonusXp(d, xp)),
      skipDay: () => updateSettings({ devDayOffset: dataRef.current.settings.devDayOffset + 1 }),
      resetDayOffset: () => updateSettings({ devDayOffset: 0 }),
      /** null = use real sleep data again */
      simulateSleep: (minutes: number | null) => updateDino((d) => Dino.setSimulatedSleep(d, minutes)),
      setTimeOfDay: (devTimeOfDay: TimeOfDayOverride) => updateSettings({ devTimeOfDay }),
      /** null = use the real Google Play purchase */
      setDevPremium: (devPremium: boolean | null) => updateSettings({ devPremium }),
      setInactiveFor: (minutes: number) => setData((d) => (d.dino ? { ...d, dino: Dino.setInactiveFor(d.dino, minutes) } : d)),
      devAddCoins: (coins: number) => updateGame((d) => Game.dev.addCoins(d, coins)),
      devAddGems: (gems: number) => updateGame((d) => Game.dev.addGems(d, gems)),
      devAddRelaxToken: () => updateGame(Game.dev.addRelaxToken),
      devAddMysteryEgg: () => updateGame(Game.dev.addMysteryEgg),
      devResetLuckyEgg: () => updateGame(Game.dev.resetLuckyEgg),
      devEndRestDay: () => updateGame(Game.dev.endRestDay),
      devUnlockMinigame: () => updateGame(Game.dev.unlockMinigame),
      devFindTreasure: () => updateGame((d) => Game.dev.findTreasure(d)),
      devCollectAll: () => updateGame(Game.dev.collectAll),
      devCompleteQuests: () => updateGame(Game.dev.completeQuests),
      devFinishExpedition: () => updateGame(Game.dev.finishExpedition),
      devResetExpedition: () => updateGame(Game.dev.resetExpeditionDay),
      /** Jumps straight to an adult dino. */
      devMakeAdult: () => updateDino((d) => ({ ...d, settledSteps: Math.max(d.settledSteps, 12_000), xp: Math.max(d.xp, 1_800) })),

      refresh,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refresh, updateDino, updateGame, updateSettings, storageProfile],
  );

  return { data, syncStatus, actions, devTools, premium, storageProfile };
}

export type AppActions = ReturnType<typeof useAppStore>['actions'];
