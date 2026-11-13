import { useCallback, useEffect, useRef, useState } from 'react';
import { currentDayKey } from '../domain/date';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import type { AppData, DinoState, ReminderKind, Settings, Species, TimeOfDayOverride } from '../domain/types';
import { notificationService } from '../reminders/notificationService';
import { useReminderScheduler } from '../reminders/useReminderScheduler';
import { healthService } from '../health/healthService';
import { loadAppData, saveAppData } from '../persistence/storage';

const REFRESH_INTERVAL_MS = 60_000;
const HEALTH_SYNC_INTERVAL_MS = 5 * 60_000;

export type SyncStatus =
  | { state: 'idle' }
  | { state: 'syncing' }
  | { state: 'ok'; at: Date }
  | { state: 'error'; message: string };

export function useAppStore() {
  const [data, setData] = useState<AppData>(loadAppData);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ state: 'idle' });
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
    saveAppData(data);
  }, [data]);

  const todayKey = (settings: Settings) => currentDayKey(settings.devDayOffset);

  /**
   * Applies `fn` to the dino after making sure the calendar day is current,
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

  /** Day rollover + (if connected) Health Connect sync. */
  const refresh = useCallback(async () => {
    const { dino, settings } = dataRef.current;
    if (!dino) return;
    if (!settings.healthConnected) {
      updateDino((d) => d);
      return;
    }
    setSyncStatus({ state: 'syncing' });
    try {
      const steps = await healthService.getDailySteps(dino.today.date);
      // Sleep is optional – a failure must not block the step sync.
      const sleep = settings.healthSleep
        ? await healthService.getNightlySleep(dino.today.date).catch((error) => {
            console.warn('Sleep sync failed', error);
            return {};
          })
        : {};
      setData((d) => {
        const synced = Game.syncDay(d, todayKey(d.settings), { steps, sleep });
        return synced.dino ? { ...synced, dino: Dino.trackActivity(synced.dino) } : synced;
      });
      setSyncStatus({ state: 'ok', at: new Date() });
    } catch (error) {
      console.error('Health Connect sync failed', error);
      updateDino((d) => d);
      setSyncStatus({ state: 'error', message: 'Schritte konnten nicht geladen werden' });
    }
  }, [updateDino]);

  // Periodic refresh, on app resume and whenever the connection / dev day changes.
  useEffect(() => {
    void refresh();
    const tick = setInterval(() => updateDino((d) => d), REFRESH_INTERVAL_MS);
    const sync = setInterval(() => void refresh(), HEALTH_SYNC_INTERVAL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(tick);
      clearInterval(sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh, updateDino, data.settings.healthConnected, data.settings.devDayOffset]);

  useReminderScheduler(data);

  const actions = {
    hatchDino: (species: Species, name: string) =>
      setData((d) => ({ ...d, dino: Dino.createDino(species, name, todayKey(d.settings)) })),

    /** Removes the dino. Museum, coins and purchases (profile) are kept. */
    resetDino: () =>
      setData((d) => ({ ...d, dino: null, profile: { ...d.profile, expedition: null }, settings: { ...d.settings, devDayOffset: 0 } })),

    // ---- Endgame ----
    startExpedition: (id: string) => updateGame((d) => Game.startExpedition(d, id, new Date(), d.settings.devMode)),

    /** Collects today's expedition reward and reports what was found. */
    claimExpedition: (): Game.ClaimResult => {
      const roll = Math.random();
      const result = Game.claimExpedition(current(), () => roll);
      if (result.treasure) updateGame((d) => Game.claimExpedition(d, () => roll).data);
      return result;
    },

    skipExpedition: () => updateGame(Game.skipExpeditionToday),
    openExpeditionPicker: () => updateGame(Game.reopenExpeditionPrompt),
    devResetExpedition: () => updateGame(Game.dev.resetExpeditionDay),

    claimQuest: (id: string) => updateGame((d) => Game.claimQuest(d, id)),

    buyItem: (id: string): Game.BuyResult => {
      const result = Game.buyItem(current(), id);
      if (result.ok) {
        updateGame((d) => {
          const bought = Game.buyItem(d, id);
          return bought.ok ? bought.data : d;
        });
      }
      return result;
    },

    toggleEquip: (id: string) => updateGame((d) => Game.toggleEquip(d, id)),
    exchangeBerry: () => updateGame(Game.exchangeBerry),
    activateRelaxDay: () => updateGame(Game.activateRelaxDay),

    /** "Keep my dino" – the potential question is not asked again. */
    keepDino: () => updateDino((d) => ({ ...d, potentialAnswered: true })),

    rebirth: (species: Species, name: string) => updateGame((d) => Game.rebirth(d, species, name, todayKey(d.settings))),

    renameDino: (name: string) => updateDino((d) => ({ ...d, name: name.trim() || d.name })),

    /** Returns whether a reward was granted. */
    logFruit: () => {
      const dino = dataRef.current.dino;
      const rewarded = dino ? Dino.logFruit(dino).rewarded : false;
      updateDino((d) => Dino.logFruit(d).dino);
      return rewarded;
    },

    logWorkout: () => {
      const dino = dataRef.current.dino;
      const rewarded = dino ? Dino.logWorkout(dino).rewarded : false;
      updateDino((d) => Dino.logWorkout(d).dino);
      return rewarded;
    },

    acknowledgeStage: () => updateDino(Dino.acknowledgeStage),

    /** Requests steps + sleep. Steps are required, sleep is optional. */
    connectHealth: async () => {
      const granted = await healthService.requestPermissions();
      updateSettings({ healthConnected: granted.steps, healthSleep: granted.sleep });
      return granted;
    },

    disconnectHealth: () => updateSettings({ healthConnected: false, healthSleep: false }),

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

    setDevMode: (devMode: boolean) =>
      updateSettings(devMode ? { devMode } : { devMode, devDayOffset: 0, devTimeOfDay: 'auto' }),

    // Dev tools
    simulateSteps: (steps: number) => updateDino((d) => Dino.addSimulatedSteps(d, steps)),
    addBonusXp: (xp: number) => updateDino((d) => Dino.addBonusXp(d, xp)),
    skipDay: () => updateSettings({ devDayOffset: dataRef.current.settings.devDayOffset + 1 }),
    /** null = use real sleep data again */
    simulateSleep: (minutes: number | null) => updateDino((d) => Dino.setSimulatedSleep(d, minutes)),
    setTimeOfDay: (devTimeOfDay: TimeOfDayOverride) => updateSettings({ devTimeOfDay }),
    setInactiveFor: (minutes: number) => setData((d) => (d.dino ? { ...d, dino: Dino.setInactiveFor(d.dino, minutes) } : d)),
    devAddCoins: (coins: number) => updateGame((d) => Game.dev.addCoins(d, coins)),
    devAddRelaxToken: () => updateGame(Game.dev.addRelaxToken),
    devFindTreasure: () => updateGame((d) => Game.dev.findTreasure(d)),
    devCollectAll: () => updateGame(Game.dev.collectAll),
    devCompleteQuests: () => updateGame(Game.dev.completeQuests),
    devFinishExpedition: () => updateGame(Game.dev.finishExpedition),
    /** Jumps straight to an adult dino. */
    devMakeAdult: () =>
      updateDino((d) => ({ ...d, settledSteps: Math.max(d.settledSteps, 12_000), xp: Math.max(d.xp, 1_800) })),

    refresh,
  };

  return { data, syncStatus, actions };
}

export type AppActions = ReturnType<typeof useAppStore>['actions'];
