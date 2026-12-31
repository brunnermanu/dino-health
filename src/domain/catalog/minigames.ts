/**
 * Dino minigames and how they are unlocked.
 *
 * - `runner` (Dino-Sprint) is part of the FREE version – it unlocks through
 *   your steps (or early through the lucky egg).
 * - The other games are exclusive to the full version AND are unlocked one
 *   after another by step / goal-day milestones (not all at once after buying).
 *
 * Milestones count all dinos together (steps of the whole roster, goal days of
 * all dinos), so switching dinos never locks a game again.
 */
import { t } from '../../i18n';
import * as Dino from '../dino';
import { isPremium } from '../premium';
import type { AppData } from '../types';

export type MinigameId = 'runner' | 'meteor' | 'fossil' | 'hurdles' | 'lava';

export type Requirement = { kind: 'steps'; value: number } | { kind: 'goalDays'; value: number };

export interface Minigame {
  id: MinigameId;
  emoji: string;
  premium: boolean;
  requirement: Requirement;
  /** Score points per bonus coin (coins collected in-game always count 1:1). */
  pointsPerCoin: number;
}

export const MINIGAMES: Minigame[] = [
  { id: 'runner', emoji: '🏃', premium: false, requirement: { kind: 'steps', value: 15_000 }, pointsPerCoin: 200 },
  { id: 'meteor', emoji: '☄️', premium: true, requirement: { kind: 'steps', value: 40_000 }, pointsPerCoin: 150 },
  { id: 'fossil', emoji: '🦴', premium: true, requirement: { kind: 'goalDays', value: 7 }, pointsPerCoin: 100 },
  { id: 'hurdles', emoji: '🪵', premium: true, requirement: { kind: 'steps', value: 100_000 }, pointsPerCoin: 150 },
  { id: 'lava', emoji: '🧪', premium: true, requirement: { kind: 'goalDays', value: 14 }, pointsPerCoin: 100 },
];

export const minigameName = (id: MinigameId) => t(`minigames.${id}.name`);
export const minigameDescription = (id: MinigameId) => t(`minigames.${id}.description`);

/** Progress of all dinos towards the unlock milestones. */
export function milestoneValues(data: AppData): Record<Requirement['kind'], number> {
  const dinos = data.dino ? [data.dino, ...data.profile.roster] : data.profile.roster;
  return {
    steps: dinos.reduce((sum, d) => sum + Dino.lifetimeSteps(d), 0),
    goalDays: dinos.reduce((sum, d) => sum + Dino.liveStats(d).goalDays, 0),
  };
}

export function requirementText(req: Requirement): string {
  return t(req.kind === 'steps' ? 'minigames.req.steps' : 'minigames.req.goalDays', { value: req.value });
}

export interface MinigameView {
  game: Minigame;
  /** Visible for this user (premium games are hidden in the free version). */
  visible: boolean;
  /** Milestone reached (or – runner only – unlocked early by the lucky egg). */
  unlocked: boolean;
  /** visible && unlocked */
  playable: boolean;
  /** 0..1 progress towards the milestone. */
  ratio: number;
  current: number;
  highScore: number;
}

export function minigameViews(data: AppData): MinigameView[] {
  const premium = isPremium(data.settings);
  const values = milestoneValues(data);
  return MINIGAMES.map((game) => {
    const current = values[game.requirement.kind];
    const early = !!data.settings.devAllGames || (game.id === 'runner' && data.profile.minigameUnlocked);
    const unlocked = early || current >= game.requirement.value;
    const visible = premium || !game.premium;
    const legacyHigh = game.id === 'runner' ? data.profile.minigameHighScore : 0;
    return {
      game,
      visible,
      unlocked,
      playable: visible && unlocked,
      ratio: unlocked ? 1 : Math.min(1, current / game.requirement.value),
      current,
      highScore: Math.max(legacyHigh, data.profile.minigameHighScores?.[game.id] ?? 0),
    };
  });
}
