import type { DinoStats, Species } from '../types';

export interface QuestProgressInput {
  stats: DinoStats;
  lifetimeSteps: number;
}

/** What a quest measures: one of the dino's counters or its lifetime steps. */
export type QuestMetric = keyof DinoStats | 'lifetimeSteps';

export interface Quest {
  id: string;
  species: Species;
  title: string;
  description: string;
  coins: number;
  emoji: string;
  target: number;
  metric: QuestMetric;
}

/** Current value of a quest towards its target. */
export const questProgress = (quest: Quest, { stats, lifetimeSteps }: QuestProgressInput): number =>
  quest.metric === 'lifetimeSteps' ? lifetimeSteps : stats[quest.metric];

const q = (
  id: string,
  species: Species,
  emoji: string,
  title: string,
  description: string,
  target: number,
  coins: number,
  metric: QuestMetric,
): Quest => ({ id, species, emoji, title, description, target, coins, metric });

/** Side quests – a different set for every species. Progress counts for the current dino only. */
export const QUESTS: Quest[] = [
  q('trex-power', 'trex', '💥', 'Kraftprotz', 'Gehe an einem einzigen Tag 15.000 Schritte.', 15_000, 80, 'bestSteps'),
  q('trex-streak', 'trex', '🔥', 'Unaufhaltsam', 'Erreiche 5 Tage in Folge dein Schrittziel.', 5, 100, 'bestStreak'),
  q('trex-veggie', 'trex', '🥦', 'Fleischfresser? Nein danke!', 'Logge insgesamt 25 Portionen Obst oder Gemüse.', 25, 70, 'fruit'),
  q('trex-roar', 'trex', '💪', 'Brüllend fit', 'Mache 10 Workouts oder Stretching-Pausen.', 10, 70, 'workouts'),
  q('trex-explorer', 'trex', '🧭', 'Expeditionsleiter', 'Schliesse 4 Expeditionen erfolgreich ab.', 4, 120, 'expeditions'),

  q('tri-sleep', 'triceratops', '😴', 'Gemütlicher Geniesser', 'Schlafe in 7 Nächten mindestens 7 Stunden.', 7, 80, 'goodSleepNights'),
  q('tri-garden', 'triceratops', '🥕', 'Gemüsegarten', 'Logge insgesamt 40 Portionen Obst oder Gemüse.', 40, 90, 'fruit'),
  q('tri-steady', 'triceratops', '🛡️', 'Unerschütterlich', 'Erreiche an 10 Tagen dein Schrittziel.', 10, 100, 'goalDays'),
  q('tri-stretch', 'triceratops', '🧘', 'Dehnkünstler', 'Mache 15 Workouts oder Stretching-Pausen.', 15, 80, 'workouts'),
  q('tri-travel', 'triceratops', '🗺️', 'Weltenbummler', 'Schliesse 5 Expeditionen erfolgreich ab.', 5, 120, 'expeditions'),

  q('brachio-far', 'brachio', '🦶', 'Weitwanderer', 'Gehe an einem einzigen Tag 20.000 Schritte.', 20_000, 120, 'bestSteps'),
  q('brachio-week', 'brachio', '📅', 'Marathon-Woche', 'Erreiche 7 Tage in Folge dein Schrittziel.', 7, 120, 'bestStreak'),
  q('brachio-summit', 'brachio', '🏔️', 'Gipfelstürmer', 'Sammle insgesamt 300.000 Schritte mit diesem Dino.', 300_000, 100, 'lifetimeSteps'),
  q('brachio-calm', 'brachio', '🌴', 'Ruhepol', 'Geniesse 2 Relax-Days – Erholung gehört dazu!', 2, 60, 'relaxDays'),
  q('brachio-discover', 'brachio', '🔭', 'Entdecker', 'Schliesse 6 Expeditionen erfolgreich ab.', 6, 130, 'expeditions'),
];

export const questsFor = (species: Species) => QUESTS.filter((x) => x.species === species);
export const questById = (id: string) => QUESTS.find((x) => x.id === id);
