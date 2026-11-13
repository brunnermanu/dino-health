import { describe, expect, it } from 'vitest';
import { addSimulatedSteps, createDino, logFruit, snoozeReminder, trackActivity } from '../domain/dino';
import type { DinoState } from '../domain/types';
import { activeReminder, planNotifications } from './reminderService';

// Monday, 2026-11-09
const time = (h: number, m = 0) => new Date(2026, 10, 9, h, m);
const fresh = (): DinoState => createDino('trex', 'Rexi', '2026-11-09');

describe('in-app reminders', () => {
  it('asks for fruit from 14:00 if none was logged', () => {
    const dino = trackActivity(addSimulatedSteps(fresh(), 6_000), time(13, 50));
    expect(activeReminder({ dino, now: time(13, 59), office: true })).toBeNull();
    expect(activeReminder({ dino, now: time(14, 10), office: true })).toBe('fruit');
    expect(activeReminder({ dino: logFruit(dino).dino, now: time(14, 10), office: true })).toBeNull();
  });

  it('suggests a walk from 15:30 below 5,000 steps', () => {
    const dino = trackActivity(logFruit(addSimulatedSteps(fresh(), 3_000)).dino, time(15, 20));
    expect(activeReminder({ dino, now: time(15, 35), office: true })).toBe('walk');
    const walked = trackActivity(addSimulatedSteps(dino, 2_000), time(15, 36));
    expect(activeReminder({ dino: walked, now: time(15, 40), office: true })).toBeNull();
  });

  it('warns about sitting after 90 minutes without steps during work time', () => {
    const dino = trackActivity(addSimulatedSteps(fresh(), 1_000), time(10, 0));
    expect(activeReminder({ dino, now: time(11, 20), office: true })).toBeNull();
    expect(activeReminder({ dino, now: time(11, 31), office: true })).toBe('desk');
    expect(activeReminder({ dino, now: time(11, 31), office: false })).toBeNull();
    // Saturday: no office reminders
    expect(activeReminder({ dino, now: new Date(2026, 10, 14, 11, 31), office: true })).toBeNull();
  });

  it('respects snoozing', () => {
    const dino = snoozeReminder(fresh(), 'fruit', time(14, 0));
    expect(activeReminder({ dino: logFruit(dino).dino, now: time(14, 30), office: false })).toBeNull();
    expect(activeReminder({ dino, now: time(14, 30), office: false })).toBeNull();
    expect(activeReminder({ dino, now: time(15, 1), office: false })).toBe('fruit');
  });
});

describe('notification planning', () => {
  it('plans fruit + walk for a week, minus what is already done today', () => {
    const dino = logFruit(fresh()).dino;
    const plan = planNotifications({ dino, now: time(8), office: false });
    expect(plan.filter((p) => p.kind === 'fruit')).toHaveLength(6);
    expect(plan.filter((p) => p.kind === 'walk')).toHaveLength(7);
    expect(plan[0].kind).toBe('walk');
    expect(plan[0].at).toEqual(time(15, 30));
  });

  it('pushes the desk reminder back when the user moves', () => {
    const dino = trackActivity(addSimulatedSteps(fresh(), 500), time(9, 30));
    const desk = planNotifications({ dino, now: time(9, 31), office: true }).filter((p) => p.kind === 'desk');
    expect(desk[0].at).toEqual(time(11, 0));
    expect(desk.every((p) => p.at < time(17))).toBe(true);

    const moved = trackActivity(addSimulatedSteps(dino, 500), time(10, 45));
    const later = planNotifications({ dino: moved, now: time(10, 46), office: true }).filter((p) => p.kind === 'desk');
    expect(later[0].at).toEqual(time(12, 15));
  });

  it('plans no desk reminders on weekends or when disabled', () => {
    const saturday = new Date(2026, 10, 14, 9, 0);
    expect(planNotifications({ dino: fresh(), now: saturday, office: true }).some((p) => p.kind === 'desk')).toBe(false);
    expect(planNotifications({ dino: fresh(), now: time(9), office: false }).some((p) => p.kind === 'desk')).toBe(false);
  });
});
