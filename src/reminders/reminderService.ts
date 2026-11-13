import { daySteps } from '../domain/dino';
import { REMINDERS } from '../domain/rules';
import type { DinoState, ReminderKind } from '../domain/types';

/**
 * ReminderService – pure logic, no Capacitor/React.
 *
 * Evaluates the day's logs + the clock and decides
 *  a) which speech bubble to show right now (`activeReminder`)
 *  b) which Android notifications to schedule (`planNotifications`).
 *
 * Notifications can't evaluate conditions when they fire (the app may be
 * closed), so they are planned ahead and re-planned every time the app sees
 * new data: logging fruit cancels today's fruit reminder, reaching 5,000 steps
 * cancels today's walk reminder, new steps push the desk reminder back.
 */

export interface ReminderInput {
  dino: DinoState;
  now: Date;
  /** Desk/inactivity reminders enabled */
  office: boolean;
}

export interface PlannedNotification {
  id: number;
  kind: ReminderKind;
  at: Date;
  title: string;
  body: string;
}

/** Notification id ranges per kind – used to cancel only our own notifications. */
export const NOTIFICATION_IDS: Record<ReminderKind, number> = { fruit: 1000, walk: 2000, desk: 3000 };
export const isReminderId = (id: number) => id >= 1000 && id < 4000;

const MAX_DESK_NOTIFICATIONS = 4;

// ---------------------------------------------------------------------------
// Texts
// ---------------------------------------------------------------------------

export interface ReminderText {
  title: string;
  body: string;
  /** Short text for the speech bubble */
  bubble: string;
  /** Primary button in the bubble */
  action: string;
}

export function reminderText(kind: ReminderKind, name: string): ReminderText {
  switch (kind) {
    case 'fruit':
      return {
        title: `${name} hat Hunger auf Vitamine! 🍎`,
        body: 'Zeit für einen gesunden Snack zwischendurch – Obst oder Gemüse?',
        bubble: 'Ich hab Hunger auf Vitamine! 🍎 Zeit für einen gesunden Snack?',
        action: '🍎 Gegessen!',
      };
    case 'desk':
      return {
        title: 'Schreibtisch-Pause! 🧘',
        body: `${name} möchte sich strecken. Wie wäre es mit 2 Minuten Stretching?`,
        bubble: 'Schreibtisch-Pause! 🧘 Strecken wir uns 2 Minuten?',
        action: '🧘 Gestretcht!',
      };
    case 'walk':
      return {
        title: `${name} scharrt schon mit den Füssen! 👟`,
        body: 'Schnapp dir deine Schuhe für einen kurzen Feierabend-Spaziergang.',
        bubble: 'Ich scharre schon mit den Füssen! 👟 Kurzer Spaziergang?',
        action: "👟 Los geht's!",
      };
  }
}

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

const at = (base: Date, hour: number, minute = 0, addDays = 0) => {
  const d = new Date(base);
  d.setDate(d.getDate() + addDays);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const minutes = (n: number) => n * 60_000;

export function isWorkday(date: Date): boolean {
  return (REMINDERS.desk.weekdays as readonly number[]).includes(date.getDay());
}

export function isWorkTime(date: Date): boolean {
  const h = date.getHours();
  return isWorkday(date) && h >= REMINDERS.desk.startHour && h < REMINDERS.desk.endHour;
}

/** Since when the user has (probably) been sitting – never earlier than today's work start. */
export function inactiveSince(dino: DinoState, now: Date): Date {
  const workStart = at(now, REMINDERS.desk.startHour);
  const last = dino.today.lastActiveAt ? new Date(dino.today.lastActiveAt) : null;
  return last && last > workStart ? last : workStart;
}

const snoozed = (dino: DinoState, kind: ReminderKind, now: Date) => {
  const until = dino.today.snoozedUntil[kind];
  return until !== undefined && new Date(until) > now;
};

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------

function fruitDue({ dino, now }: ReminderInput): boolean {
  return now >= at(now, REMINDERS.fruit.hour, REMINDERS.fruit.minute) && dino.today.fruit === 0;
}

function walkDue({ dino, now }: ReminderInput): boolean {
  // Relax day: resting is the plan today.
  if (dino.today.relaxDay) return false;
  return now >= at(now, REMINDERS.walk.hour, REMINDERS.walk.minute) && daySteps(dino.today) < REMINDERS.walk.belowSteps;
}

function deskDue({ dino, now, office }: ReminderInput): boolean {
  if (!office || dino.today.relaxDay || !isWorkTime(now)) return false;
  return now.getTime() - inactiveSince(dino, now).getTime() >= minutes(REMINDERS.desk.inactiveMinutes);
}

/** Priority: moving now beats snacking. */
const CHECKS: [ReminderKind, (input: ReminderInput) => boolean][] = [
  ['desk', deskDue],
  ['walk', walkDue],
  ['fruit', fruitDue],
];

/** The speech bubble to show right now, or null. */
export function activeReminder(input: ReminderInput): ReminderKind | null {
  for (const [kind, due] of CHECKS) {
    if (!snoozed(input.dino, kind, input.now) && due(input)) return kind;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Notification planning
// ---------------------------------------------------------------------------

/** All notifications that should currently be pending (future only). */
export function planNotifications(input: ReminderInput): PlannedNotification[] {
  const { dino, now, office } = input;
  const planned: PlannedNotification[] = [];
  const add = (kind: ReminderKind, index: number, date: Date) => {
    if (date <= now) return;
    const text = reminderText(kind, dino.name);
    planned.push({ id: NOTIFICATION_IDS[kind] + index, kind, at: date, title: text.title, body: text.body });
  };

  for (let day = 0; day < REMINDERS.planDays; day++) {
    const today = day === 0;
    // Future days are unknown yet – planned unconditionally and re-evaluated once the app is opened.
    if (!today || (dino.today.fruit === 0 && !snoozed(dino, 'fruit', now))) {
      add('fruit', day, at(now, REMINDERS.fruit.hour, REMINDERS.fruit.minute, day));
    }
    if (!today || (daySteps(dino.today) < REMINDERS.walk.belowSteps && !dino.today.relaxDay && !snoozed(dino, 'walk', now))) {
      add('walk', day, at(now, REMINDERS.walk.hour, REMINDERS.walk.minute, day));
    }
  }

  // Desk: "dead man's switch" for today – fires after X minutes without movement,
  // then again every X minutes until the end of work time.
  if (office && !dino.today.relaxDay && isWorkday(now)) {
    const end = at(now, REMINDERS.desk.endHour);
    const snoozeEnd = dino.today.snoozedUntil.desk ? new Date(dino.today.snoozedUntil.desk) : null;
    let next = new Date(inactiveSince(dino, now).getTime() + minutes(REMINDERS.desk.inactiveMinutes));
    if (snoozeEnd && next < snoozeEnd) next = snoozeEnd;
    // Already overdue (app was open) → the bubble handles it; next push in a few minutes.
    if (next <= now) next = new Date(now.getTime() + minutes(REMINDERS.snoozeMinutes.desk));
    for (let i = 0; i < MAX_DESK_NOTIFICATIONS && next < end; i++) {
      add('desk', i, next);
      next = new Date(next.getTime() + minutes(REMINDERS.desk.inactiveMinutes));
    }
  }

  return planned.sort((a, b) => a.at.getTime() - b.at.getTime());
}
