import { useEffect } from 'react';
import { daySteps } from '../domain/dino';
import { REMINDERS } from '../domain/rules';
import { getLang } from '../i18n';
import type { AppData } from '../domain/types';
import { notificationService } from './notificationService';
import { planNotifications } from './reminderService';

const DEBOUNCE_MS = 1_500;

/**
 * Keeps the pending Android notifications in line with the current state:
 * re-plans whenever something relevant changes (fruit logged, step threshold
 * crossed, new activity, snooze, settings) and when the app comes back.
 */
export function useReminderScheduler({ dino, settings }: AppData): void {
  const today = dino?.today;
  // Only the facts the plan depends on – avoids re-scheduling on every step.
  const key = dino && today
    ? [
        settings.remindersEnabled,
        settings.officeReminders,
        // Notification texts are localised – re-plan after a language switch.
        getLang(),
        dino.name,
        today.date,
        today.fruit > 0,
        daySteps(today) >= REMINDERS.walk.belowSteps,
        today.lastActiveAt,
        JSON.stringify(today.snoozedUntil),
        today.relaxDay,
      ].join('|')
    : `none|${settings.remindersEnabled}`;

  useEffect(() => {
    if (!notificationService.isSupported()) return;
    const run = () => {
      const job = !settings.remindersEnabled || !dino
        ? notificationService.cancelAll()
        : notificationService.sync(planNotifications({ dino, now: new Date(), office: settings.officeReminders }));
      job.catch((error) => console.warn('Could not schedule reminders', error));
    };
    const timer = window.setTimeout(run, DEBOUNCE_MS);
    const onVisible = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
