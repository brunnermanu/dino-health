import { useEffect, useState } from 'react';
import { NIGHT } from '../domain/rules';
import type { TimeOfDayOverride } from '../domain/types';

export function isNightHour(date = new Date()): boolean {
  const hour = date.getHours();
  return NIGHT.startHour > NIGHT.endHour
    ? hour >= NIGHT.startHour || hour < NIGHT.endHour
    : hour >= NIGHT.startHour && hour < NIGHT.endHour;
}

/** True between NIGHT.startHour and NIGHT.endHour (re-checked every minute), or forced in dev mode. */
export function useIsNight(override: TimeOfDayOverride): boolean {
  const [night, setNight] = useState(() => isNightHour());

  useEffect(() => {
    const id = window.setInterval(() => setNight(isNightHour()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return override === 'auto' ? night : override === 'night';
}
