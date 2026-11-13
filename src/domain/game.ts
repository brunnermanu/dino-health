/**
 * Endgame logic on the level of the whole app state (dino + profile):
 * coins, expeditions, museum, side quests, shop, relax days and generations.
 * Pure functions – the store only calls them.
 */
import { expeditionById, expeditionsFor, RARITY_WEIGHT, treasuresFor, type Expedition, type Treasure } from './catalog/expeditions';
import { questProgress, questsFor, type Quest } from './catalog/quests';
import { BERRY_COST_DUPLICATES, isAccessory, isSkin, shopItemById } from './catalog/shop';
import { EXPEDITION } from './rules';
import * as Dino from './dino';
import type { AppData, DinoState, Profile, Species } from './types';

export const emptyProfile = (): Profile => ({
  coins: 0,
  treasures: {},
  owned: [],
  relaxTokens: 0,
  ancestors: [],
  expedition: null,
  expeditionPromptDate: null,
});

type Rng = () => number;

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

/** Spendable coins: wallet + coins of settled days not yet collected + today's coins. */
export function coinBalance({ profile, dino }: AppData): number {
  if (!dino) return profile.coins;
  return profile.coins + dino.pendingCoins + Dino.dayCoins(dino.today);
}

const withDino = (data: AppData, dino: DinoState): AppData => ({ ...data, dino });
const withProfile = (data: AppData, patch: Partial<Profile>): AppData => ({ ...data, profile: { ...data.profile, ...patch } });

// ---------------------------------------------------------------------------
// Expeditions
// ---------------------------------------------------------------------------

function pickTreasure(expedition: Expedition, profile: Profile, rng: Rng): Treasure {
  // New treasures first, so every successful expedition fills the museum.
  const fresh = expedition.treasures.filter((t) => !profile.treasures[t.id]);
  const pool = fresh.length ? fresh : expedition.treasures;
  const total = pool.reduce((sum, t) => sum + RARITY_WEIGHT[t.rarity], 0);
  let roll = rng() * total;
  for (const t of pool) {
    roll -= RARITY_WEIGHT[t.rarity];
    if (roll <= 0) return t;
  }
  return pool[pool.length - 1];
}

export interface ExpeditionView {
  expedition: Expedition;
  steps: number;
  ratio: number;
  done: boolean;
  status: 'active' | 'claimed' | 'failed';
  treasureId?: string;
}

/** Today's expedition (if any) with live progress. */
export function todaysExpedition({ profile, dino }: AppData): ExpeditionView | null {
  const exp = profile.expedition;
  if (!dino || !exp || exp.date !== dino.today.date) return null;
  const expedition = expeditionById(exp.id);
  if (!expedition) return null;
  const steps = Dino.daySteps(dino.today);
  return {
    expedition,
    steps,
    ratio: Math.min(1, steps / expedition.steps),
    done: steps >= expedition.steps,
    status: exp.status,
    treasureId: exp.treasureId,
  };
}

export type StartCheck = { ok: true } | { ok: false; reason: string };

export function canStartExpedition(data: AppData, now: Date, ignoreTime = false): StartCheck {
  const { dino, profile } = data;
  if (!dino || Dino.stageOf(dino) !== 'adult') return { ok: false, reason: 'Nur ausgewachsene Dinos gehen auf Expedition.' };
  if (profile.expedition?.date === dino.today.date) return { ok: false, reason: 'Heute ist dein Dino schon unterwegs gewesen.' };
  if (!ignoreTime && now.getHours() >= EXPEDITION.latestStartHour) {
    return { ok: false, reason: `Expeditionen starten morgens – bis ${EXPEDITION.latestStartHour}:00 Uhr. Morgen geht's weiter!` };
  }
  return { ok: true };
}

export function startExpedition(data: AppData, id: string, now: Date, ignoreTime = false): AppData {
  if (!data.dino || !canStartExpedition(data, now, ignoreTime).ok || !expeditionById(id)) return data;
  const date = data.dino.today.date;
  return withProfile(data, { expedition: { id, date, status: 'active' }, expeditionPromptDate: date });
}

/** Show the morning "Expedition today?" dialog: once per day, when an expedition is possible. */
export function shouldPromptExpedition(data: AppData, now: Date, ignoreTime = false): boolean {
  if (!data.dino || data.profile.expeditionPromptDate === data.dino.today.date) return false;
  return canStartExpedition(data, now, ignoreTime).ok;
}

/** "Start the day without an expedition" – the dialog stays closed for today. */
export function skipExpeditionToday(data: AppData): AppData {
  return data.dino ? withProfile(data, { expeditionPromptDate: data.dino.today.date }) : data;
}

/** Re-opens the morning dialog (button on the home screen). */
export function reopenExpeditionPrompt(data: AppData): AppData {
  return withProfile(data, { expeditionPromptDate: null });
}

export interface ClaimResult {
  data: AppData;
  treasure: Treasure | null;
  duplicate: boolean;
  coins: number;
}

function claim(data: AppData, rng: Rng): ClaimResult {
  const { dino, profile } = data;
  const exp = profile.expedition;
  const expedition = exp && expeditionById(exp.id);
  if (!dino || !exp || !expedition || exp.status !== 'active') return { data, treasure: null, duplicate: false, coins: 0 };
  const treasure = pickTreasure(expedition, profile, rng);
  const duplicate = !!profile.treasures[treasure.id];
  const next: AppData = {
    ...data,
    dino: { ...dino, stats: { ...dino.stats, expeditions: dino.stats.expeditions + 1 } },
    profile: {
      ...profile,
      coins: profile.coins + expedition.coins,
      treasures: { ...profile.treasures, [treasure.id]: (profile.treasures[treasure.id] ?? 0) + 1 },
      expedition: { ...exp, status: 'claimed', treasureId: treasure.id },
    },
  };
  return { data: next, treasure, duplicate, coins: expedition.coins };
}

/** Collects the reward of today's finished expedition. */
export function claimExpedition(data: AppData, rng: Rng = Math.random): ClaimResult {
  const view = todaysExpedition(data);
  if (!view || !view.done || view.status !== 'active') return { data, treasure: null, duplicate: false, coins: 0 };
  return claim(data, rng);
}

// ---------------------------------------------------------------------------
// Day sync (rollover + wallet + stale expeditions)
// ---------------------------------------------------------------------------

/**
 * Brings the whole app state to `todayKey`: settles past days, moves earned
 * coins into the wallet and resolves yesterday's expedition (rewards that
 * were earned but not collected are handed out automatically).
 */
export function syncDay(data: AppData, todayKey: string, health?: Dino.HealthData, rng: Rng = Math.random): AppData {
  if (!data.dino) return data;
  let dino = health ? Dino.applyHealthSync(data.dino, health, todayKey) : Dino.rollover(data.dino, todayKey);
  let next: AppData = data;

  if (dino.pendingCoins > 0) {
    next = withProfile(next, { coins: next.profile.coins + dino.pendingCoins });
    dino = { ...dino, pendingCoins: 0 };
  }
  next = withDino(next, dino);

  const exp = next.profile.expedition;
  if (exp && exp.status === 'active' && exp.date < dino.today.date) {
    const record = dino.history.find((h) => h.date === exp.date);
    const expedition = expeditionById(exp.id);
    if (record && expedition && record.steps >= expedition.steps) {
      next = claim(next, rng).data;
    } else {
      next = withProfile(next, { expedition: { ...exp, status: 'failed' } });
    }
  }
  return next === data ? data : next;
}

// ---------------------------------------------------------------------------
// Museum & side quests
// ---------------------------------------------------------------------------

export interface QuestView {
  quest: Quest;
  progress: number;
  done: boolean;
  claimed: boolean;
}

export function questViews(dino: DinoState): QuestView[] {
  const input = { stats: Dino.liveStats(dino), lifetimeSteps: Dino.lifetimeSteps(dino) };
  return questsFor(dino.species).map((quest) => {
    const progress = Math.min(quest.target, questProgress(quest, input));
    return { quest, progress, done: progress >= quest.target, claimed: dino.questsClaimed.includes(quest.id) };
  });
}

export function claimQuest(data: AppData, id: string): AppData {
  const { dino } = data;
  const view = dino && questViews(dino).find((v) => v.quest.id === id);
  if (!dino || !view || !view.done || view.claimed) return data;
  return {
    ...data,
    dino: { ...dino, questsClaimed: [...dino.questsClaimed, id] },
    profile: { ...data.profile, coins: data.profile.coins + view.quest.coins },
  };
}

export function collectionProgress(profile: Profile, species: Species) {
  const all = treasuresFor(species);
  const found = all.filter((t) => profile.treasures[t.id]).length;
  return { found, total: all.length, complete: found === all.length };
}

/** Treasures found more than once – can be traded for relax berries. */
export function duplicateCount(profile: Profile): number {
  return Object.values(profile.treasures).reduce((sum, n) => sum + Math.max(0, n - 1), 0);
}

/** Trades BERRY_COST_DUPLICATES duplicate treasures for one relax berry. Museum pieces stay. */
export function exchangeBerry(data: AppData): AppData {
  if (duplicateCount(data.profile) < BERRY_COST_DUPLICATES) return data;
  const treasures = { ...data.profile.treasures };
  let toPay = BERRY_COST_DUPLICATES;
  // Pay with the most frequent duplicates first.
  for (const [id] of Object.entries(treasures).sort((a, b) => b[1] - a[1])) {
    while (toPay > 0 && treasures[id] > 1) {
      treasures[id] -= 1;
      toPay -= 1;
    }
  }
  return withProfile(data, { treasures, relaxTokens: data.profile.relaxTokens + 1 });
}

// ---------------------------------------------------------------------------
// Relax days
// ---------------------------------------------------------------------------

export function activateRelaxDay(data: AppData): AppData {
  const { dino, profile } = data;
  if (!dino || dino.today.relaxDay || profile.relaxTokens < 1) return data;
  return {
    ...data,
    dino: { ...dino, today: { ...dino.today, relaxDay: true } },
    profile: { ...profile, relaxTokens: profile.relaxTokens - 1 },
  };
}

// ---------------------------------------------------------------------------
// Shop
// ---------------------------------------------------------------------------

export type BuyResult = { ok: true; data: AppData } | { ok: false; reason: string };

export function buyItem(data: AppData, id: string): BuyResult {
  const item = shopItemById(id);
  if (!item) return { ok: false, reason: 'Unbekannter Artikel.' };
  if (item.category !== 'relax' && data.profile.owned.includes(id)) return { ok: false, reason: 'Schon gekauft.' };
  if (coinBalance(data) < item.price) return { ok: false, reason: 'Nicht genug Dino-Münzen.' };
  // Coins may dip below zero in the wallet while today's live coins cover it.
  const profile: Profile = {
    ...data.profile,
    coins: data.profile.coins - item.price,
    owned: item.category === 'relax' ? data.profile.owned : [...data.profile.owned, id],
    relaxTokens: data.profile.relaxTokens + (item.category === 'relax' ? item.tokens : 0),
  };
  return { ok: true, data: { ...data, profile } };
}

/** Puts on (or takes off, if already worn) an accessory or skin. */
export function toggleEquip(data: AppData, id: string): AppData {
  const { dino, profile } = data;
  const item = shopItemById(id);
  if (!dino || !item || !profile.owned.includes(id)) return data;
  if (isAccessory(item)) {
    const worn = dino.equipped[item.slot] === id;
    return withDino(data, { ...dino, equipped: { ...dino.equipped, [item.slot]: worn ? undefined : id } });
  }
  if (isSkin(item) && item.species === dino.species) {
    const worn = dino.equipped.skin === id;
    return withDino(data, { ...dino, equipped: { ...dino.equipped, skin: worn ? undefined : id } });
  }
  return data;
}

// ---------------------------------------------------------------------------
// Generations
// ---------------------------------------------------------------------------

/** Full potential: adult, every side quest done and the species' museum collection complete. */
export function potentialReached({ dino, profile }: AppData): boolean {
  if (!dino || Dino.stageOf(dino) !== 'adult') return false;
  const questsDone = questViews(dino).every((v) => v.claimed);
  return questsDone && collectionProgress(profile, dino.species).complete;
}

/** Retires the current dino (it keeps strolling in the background) and starts a new egg. */
export function rebirth(data: AppData, species: Species, name: string, todayKey: string): AppData {
  const old = data.dino;
  if (!old) return data;
  const fresh = Dino.createDino(species, name, todayKey);
  // Accessories are kept; skins belong to a species.
  const { skin: _skin, ...accessories } = old.equipped;
  void _skin;
  return {
    ...data,
    dino: { ...fresh, generation: old.generation + 1, equipped: accessories },
    profile: {
      ...data.profile,
      coins: data.profile.coins + old.pendingCoins + Dino.dayCoins(old.today),
      expedition: null,
      ancestors: [
        ...data.profile.ancestors,
        { species: old.species, name: old.name, generation: old.generation, equipped: old.equipped, retiredAt: new Date().toISOString() },
      ],
    },
  };
}

// ---------------------------------------------------------------------------
// Dev helpers
// ---------------------------------------------------------------------------

export const dev = {
  addCoins: (data: AppData, coins: number) => withProfile(data, { coins: data.profile.coins + coins }),

  addRelaxToken: (data: AppData) => withProfile(data, { relaxTokens: data.profile.relaxTokens + 1 }),

  /** Adds one treasure of the current species (new ones first, then duplicates). */
  findTreasure: (data: AppData, rng: Rng = Math.random): AppData => {
    if (!data.dino) return data;
    const all = treasuresFor(data.dino.species);
    const fresh = all.filter((t) => !data.profile.treasures[t.id]);
    const pool = fresh.length ? fresh : all;
    const t = pool[Math.floor(rng() * pool.length)];
    return withProfile(data, { treasures: { ...data.profile.treasures, [t.id]: (data.profile.treasures[t.id] ?? 0) + 1 } });
  },

  collectAll: (data: AppData): AppData => {
    if (!data.dino) return data;
    const treasures = { ...data.profile.treasures };
    for (const t of treasuresFor(data.dino.species)) treasures[t.id] = Math.max(1, treasures[t.id] ?? 0);
    return withProfile(data, { treasures });
  },

  /** Fulfils every side quest condition (rewards still need to be collected). */
  completeQuests: (data: AppData): AppData => {
    if (!data.dino) return data;
    let dino = data.dino;
    for (const quest of questsFor(dino.species)) {
      dino =
        quest.metric === 'lifetimeSteps'
          ? { ...dino, settledSteps: Math.max(dino.settledSteps, quest.target) }
          : { ...dino, stats: { ...dino.stats, [quest.metric]: Math.max(dino.stats[quest.metric], quest.target) } };
    }
    return withDino(data, dino);
  },

  /** Forgets today's expedition and question, so a new one can be started right away. */
  resetExpeditionDay: (data: AppData): AppData => {
    const today = data.dino?.today.date;
    const expedition = data.profile.expedition?.date === today ? null : data.profile.expedition;
    return withProfile(data, { expedition, expeditionPromptDate: null });
  },

  /** Adds exactly the steps still missing for today's expedition. */
  finishExpedition: (data: AppData): AppData => {
    const view = todaysExpedition(data);
    if (!view || !data.dino || view.done) return data;
    return withDino(data, Dino.addSimulatedSteps(data.dino, view.expedition.steps - view.steps));
  },
};

export { expeditionsFor };
