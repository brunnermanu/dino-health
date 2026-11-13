import { useEffect, useState } from 'react';
import { NIGHT } from '../domain/rules';
import type { TimeOfDayOverride } from '../domain/types';

/** Night = 21:30 – 06:00: every dino (active and in the background) sleeps. */
export function isNightHour(date = new Date()): boolean {
  const minutes = date.getHours() * 60 + date.getMinutes();
  const start = NIGHT.startHour * 60 + NIGHT.startMinute;
  const end = NIGHT.endHour * 60 + NIGHT.endMinute;
  return start > end ? minutes >= start || minutes < end : minutes >= start && minutes < end;
}

export const NIGHT_LABEL = `${NIGHT.startHour}:${String(NIGHT.startMinute).padStart(2, '0')}–${String(NIGHT.endHour).padStart(2, '0')}:${String(NIGHT.endMinute).padStart(2, '0')}`;

/** True during the night (re-checked every minute), or forced in the dev profile. */
export function useIsNight(override: TimeOfDayOverride): boolean {
  const [night, setNight] = useState(() => isNightHour());

  useEffect(() => {
    const id = window.setInterval(() => setNight(isNightHour()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return override === 'auto' ? night : override === 'night';
}
