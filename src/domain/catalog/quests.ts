import { t } from '../../i18n';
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
  /** Localised (quests.<id>.title) */
  readonly title: string;
  /** Localised (quests.<id>.description) */
  readonly description: string;
  coins: number;
  emoji: string;
  target: number;
  metric: QuestMetric;
  /**
   * All-or-nothing challenge for a single day (e.g. 15,000 steps on ONE day):
   * the bar stays at 0 until it is reached – no partial progress from the best day.
   */
  milestone: boolean;
}

/** Current value of a quest towards its target. */
export const questProgress = (quest: Quest, { stats, lifetimeSteps }: QuestProgressInput): number =>
  quest.metric === 'lifetimeSteps' ? lifetimeSteps : (stats[quest.metric] ?? 0);

/** Metrics that describe a single day – quests on them are milestones. */
const SINGLE_DAY: QuestMetric[] = ['bestSteps'];

const q = (id: string, species: Species, emoji: string, target: number, coins: number, metric: QuestMetric): Quest => ({
  id,
  species,
  emoji,
  target,
  coins,
  metric,
  milestone: SINGLE_DAY.includes(metric),
  get title() {
    return t(`quests.${id}.title`);
  },
  get description() {
    return t(`quests.${id}.description`, { target });
  },
});

/**
 * Side quests – a different set for every species. Progress counts for the current dino only.
 * "Brüllend fit" (trex-roar) counts real workouts only (`workoutDays`), no stretching.
 */
export const QUESTS: Quest[] = [
  q('trex-power', 'trex', '💥', 15_000, 80, 'bestSteps'),
  q('trex-streak', 'trex', '🔥', 5, 100, 'bestStreak'),
  q('trex-veggie', 'trex', '🥦', 25, 70, 'fruit'),
  q('trex-roar', 'trex', '💪', 10, 70, 'workoutDays'),
  q('trex-explorer', 'trex', '🧭', 4, 120, 'expeditions'),
  q('tri-sleep', 'triceratops', '😴', 7, 80, 'goodSleepNights'),
  q('tri-garden', 'triceratops', '🥕', 40, 90, 'fruit'),
  q('tri-steady', 'triceratops', '🛡️', 10, 100, 'goalDays'),
  q('tri-stretch', 'triceratops', '🧘', 15, 80, 'workouts'),
  q('tri-travel', 'triceratops', '🗺️', 5, 120, 'expeditions'),
  q('brachio-far', 'brachio', '🦶', 20_000, 120, 'bestSteps'),
  q('brachio-week', 'brachio', '📅', 7, 120, 'bestStreak'),
  q('brachio-summit', 'brachio', '🏔️', 200_000, 100, 'lifetimeSteps'),
  q('brachio-calm', 'brachio', '🌴', 2, 60, 'relaxDays'),
  q('brachio-discover', 'brachio', '🔭', 6, 130, 'expeditions'),
  q('stego-plates', 'stego', '🛡️', 8, 100, 'goalDays'),
  q('stego-ice', 'stego', '🧊', 14_000, 90, 'bestSteps'),
  q('stego-sleep', 'stego', '🌙', 5, 80, 'goodSleepNights'),
  q('stego-fit', 'stego', '🏋️', 12, 90, 'workouts'),
  q('stego-explore', 'stego', '🧭', 5, 130, 'expeditions'),
  q('para-veggie', 'para', '🥬', 30, 80, 'fruit'),
  q('para-streak', 'para', '🎺', 4, 100, 'bestStreak'),
  q('para-calm', 'para', '🌴', 1, 50, 'relaxDays'),
  q('para-walk', 'para', '🦶', 150_000, 100, 'lifetimeSteps'),
  q('para-explore', 'para', '🔭', 5, 130, 'expeditions'),
  q('ankylo-armor', 'ankylo', '🪨', 10, 110, 'goalDays'),
  q('ankylo-power', 'ankylo', '💥', 16_000, 100, 'bestSteps'),
  q('ankylo-fit', 'ankylo', '💪', 10, 80, 'workouts'),
  q('ankylo-veggie', 'ankylo', '🥕', 25, 70, 'fruit'),
  q('ankylo-explore', 'ankylo', '🏜️', 5, 130, 'expeditions'),
  q('spino-river', 'spino', '🌊', 180_000, 110, 'lifetimeSteps'),
  q('spino-power', 'spino', '💥', 15_000, 90, 'bestSteps'),
  q('spino-fish', 'spino', '🐟', 30, 80, 'fruit'),
  q('spino-sleep', 'spino', '😴', 6, 80, 'goodSleepNights'),
  q('spino-explore', 'spino', '🧭', 5, 130, 'expeditions'),
  q('pachy-streak', 'pachy', '🔥', 6, 110, 'bestStreak'),
  q('pachy-goal', 'pachy', '🎯', 12, 100, 'goalDays'),
  q('pachy-fit', 'pachy', '💪', 10, 80, 'workoutDays'),
  q('pachy-calm', 'pachy', '🌴', 2, 60, 'relaxDays'),
  q('pachy-explore', 'pachy', '🧗', 5, 130, 'expeditions'),
  q('raptor-sprint', 'raptor', '⚡', 18_000, 120, 'bestSteps'),
  q('raptor-pack', 'raptor', '🐾', 5, 100, 'bestStreak'),
  q('raptor-fit', 'raptor', '🏃', 12, 90, 'workouts'),
  q('raptor-veggie', 'raptor', '🥕', 25, 70, 'fruit'),
  q('raptor-explore', 'raptor', '🔭', 5, 130, 'expeditions'),
];

export const questsFor = (species: Species) => QUESTS.filter((x) => x.species === species);
export const questById = (id: string) => QUESTS.find((x) => x.id === id);
