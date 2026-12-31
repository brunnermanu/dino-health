/**
 * Game logic on the level of the whole app state (active dino + roster + profile):
 * coins, expeditions, museum, side quests, shop, rest days, lucky egg,
 * minigame, dino roster (switching, hatching, master dinos) and mystery eggs.
 * Pure functions – the store only calls them.
 */
import {
  expeditionById,
  expeditionsFor,
  isFreeExpedition,
  RARITY_WEIGHT,
  treasureCountOf,
  treasuresFor,
  type Expedition,
  type Treasure,
} from './catalog/expeditions';
import { questProgress, questsFor, type Quest } from './catalog/quests';
import {
  BERRY_COST_DUPLICATES,
  fitsSpecies,
  isAccessory,
  isFood,
  isSkin,
  LUCKY_ACCESSORIES,
  shopItemById,
  type Price,
  type ShopItem,
} from './catalog/shop';
import { t } from '../i18n';
import { minigameViews } from './catalog/minigames';
import { expeditionProgress, startSegment, withHealthSteps } from './expedition';
import { clampStepGoal, EXPEDITION, LUCKY_EGG, MASTER_BONUS, MINIGAME, MYSTERY, RELAX } from './rules';
import * as Dino from './dino';
import { SECRET_SPECIES, SPECIES, speciesInfo } from './species';
import type { AppData, DinoState, Profile, Settings, Species } from './types';

export const emptyProfile = (): Profile => ({
  coins: 0,
  gems: 0,
  treasures: {},
  owned: [],
  inventory: {},
  relaxTokens: 0,
  restWeek: { week: '', earned: 0, used: 0 },
  roster: [],
  mysteryEggs: 0,
  mysteryMilestones: 0,
  freeSpecies: null,
  minigameUnlocked: false,
  minigameHighScore: 0,
  minigameHighScores: {},
  minigameLevels: {},
  expeditionPromptDate: null,
  pendingReveal: null,
});

type Rng = () => number;

const withDino = (data: AppData, dino: DinoState): AppData => ({ ...data, dino });
const withProfile = (data: AppData, patch: Partial<Profile>): AppData => ({ ...data, profile: { ...data.profile, ...patch } });

// ---------------------------------------------------------------------------
// Premium (lifetime unlock) – feature gates
// ---------------------------------------------------------------------------

/** Lifetime unlock active (dev builds may override it for testing). */
export const isPremium = (settings: Settings) => settings.devPremium ?? settings.premium;

export const canPlayExpedition = (data: AppData, exp: Expedition) => isPremium(data.settings) || isFreeExpedition(exp);

/** Free tier: only the first starter species. Secret species always need the full version. */
export function canHatchSpecies(data: AppData, species: Species): boolean {
  if (isPremium(data.settings)) return true;
  if (speciesInfo(species).secret) return false;
  const free = data.profile.freeSpecies;
  return free === null || free === species;
}

/** Free tier: non-premium items; items of a secret species only once such a dino lives in the roster (free mystery egg). */
export const canUseItem = (data: AppData, item: ShopItem) =>
  isPremium(data.settings) ||
  (!item.premium && !(item.species && speciesInfo(item.species).secret && !allDinos(data).some((d) => d.species === item.species)));

/** Free tier: the very first mystery egg can be hatched – as long as no secret dino lives in the roster yet. */
export const canOpenMysteryEgg = (data: AppData) =>
  isPremium(data.settings) || !allDinos(data).some((d) => speciesInfo(d.species).secret);

export const canUseRestDays = (data: AppData) => isPremium(data.settings);

/** At least one minigame can be played right now (free: the runner, once unlocked). */
export const canPlayMinigame = (data: AppData) => minigameViews(data).some((g) => g.playable);

// ---------------------------------------------------------------------------
// Roster helpers
// ---------------------------------------------------------------------------

/** Active dino first, then the roster. */
export const allDinos = ({ dino, profile }: AppData): DinoState[] => (dino ? [dino, ...profile.roster] : profile.roster);

/** Steps of all dinos together (basis for mystery eggs). */
export const totalSteps = (data: AppData) => allDinos(data).reduce((sum, d) => sum + Dino.lifetimeSteps(d), 0);

export const masteredDinos = (data: AppData) => allDinos(data).filter((d) => d.mastered);

/**
 * Species whose skins, gadgets and expeditions are visible: the active dino's
 * species and every species that was already completed (master dinos).
 */
export function visibleSpecies(data: AppData): Set<Species> {
  const set = new Set<Species>(masteredDinos(data).map((d) => d.species));
  if (data.dino) set.add(data.dino.species);
  return set;
}

export const isItemVisible = (data: AppData, item: ShopItem) => !item.species || visibleSpecies(data).has(item.species);

/** Dinos strolling around in the background of the dino world (everyone except the active one, no eggs). */
export const backgroundDinos = (data: AppData) => data.profile.roster.filter((d) => !['egg', 'cracked'].includes(Dino.stageOf(d)));

/** Secret species that were not discovered yet and are not waiting in an egg. */
function undiscoveredSecrets(data: AppData): Species[] {
  const owned = new Set(allDinos(data).map((d) => d.species));
  return SECRET_SPECIES.map((s) => s.id).filter((id) => !owned.has(id));
}


/**
 * Mystery eggs never run out: first they contain the secret species, after
 * that any species – then you simply have several dinos of the same kind.
 */
export const mysteryEggPossible = (_data: AppData) => true;

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

/** Spendable coins: wallet + coins of settled days not yet collected + today's coins. */
export function coinBalance({ profile, dino }: AppData): number {
  if (!dino) return profile.coins;
  return profile.coins + dino.pendingCoins + Dino.dayCoins(dino.today);
}

/** Treasures found more than once – can be traded in. */
export function duplicateCount(profile: Profile): number {
  return Object.values(profile.treasures).reduce((sum, n) => sum + Math.max(0, n - 1), 0);
}

/** Removes `amount` duplicates (most frequent first). The museum pieces themselves stay. */
function spendDuplicates(profile: Profile, amount: number): Profile['treasures'] {
  const treasures = { ...profile.treasures };
  let toPay = amount;
  for (const [id] of Object.entries(treasures).sort((a, b) => b[1] - a[1])) {
    while (toPay > 0 && treasures[id] > 1) {
      treasures[id] -= 1;
      toPay -= 1;
    }
  }
  return treasures;
}

export function canAfford(data: AppData, price: Price): boolean {
  return (
    coinBalance(data) >= (price.coins ?? 0) &&
    data.profile.gems >= (price.gems ?? 0) &&
    duplicateCount(data.profile) >= (price.duplicates ?? 0)
  );
}

function pay(data: AppData, price: Price): AppData {
  const { profile } = data;
  return withProfile(data, {
    // Coins may dip below zero in the wallet while today's live coins cover it.
    coins: profile.coins - (price.coins ?? 0),
    gems: profile.gems - (price.gems ?? 0),
    treasures: price.duplicates ? spendDuplicates(profile, price.duplicates) : profile.treasures,
  });
}

// ---------------------------------------------------------------------------
// Expeditions (multi-day: steps accumulate until the goal is reached)
// ---------------------------------------------------------------------------

function pickTreasure(pool: Treasure[], rng: Rng): Treasure {
  const total = pool.reduce((sum, t) => sum + RARITY_WEIGHT[t.rarity], 0);
  let roll = rng() * total;
  for (const t of pool) {
    roll -= RARITY_WEIGHT[t.rarity];
    if (roll <= 0) return t;
  }
  return pool[pool.length - 1];
}

/** Picks the chest's treasures – all different, new ones first, so every successful expedition fills the museum. */
function pickTreasures(expedition: Expedition, profile: Profile, rng: Rng): Treasure[] {
  const picked: Treasure[] = [];
  for (let i = 0; i < treasureCountOf(expedition); i++) {
    const left = expedition.treasures.filter((t) => !picked.includes(t));
    const fresh = left.filter((t) => !profile.treasures[t.id]);
    picked.push(pickTreasure(fresh.length ? fresh : left, rng));
  }
  return picked;
}

/** All treasure ids of a claimed expedition or reveal (older saves only know `treasureId`). */
export const foundTreasureIds = (x: { treasureId?: string; treasureIds?: string[] }): string[] =>
  x.treasureIds?.length ? x.treasureIds : x.treasureId ? [x.treasureId] : [];

/** Steps walked on the dino's current expedition since its start (all days together). */
export function expeditionSteps(dino: DinoState): number {
  const exp = dino.expedition;
  return exp ? expeditionProgress(exp, dino.today) : 0;
}

/** Stores the exact Health Connect steps since the expedition start. */
export function applyExpeditionHealthSteps(data: AppData, steps: number | null): AppData {
  const { dino } = data;
  if (!dino) return data;
  const expedition = withHealthSteps(dino.expedition, steps);
  return expedition === dino.expedition ? data : withDino(data, { ...dino, expedition });
}

export interface ExpeditionView {
  expedition: Expedition;
  steps: number;
  ratio: number;
  done: boolean;
  status: 'active' | 'claimed';
  startDate: string;
  /** The game day (to tell "started today" apart). */
  today: string;
  treasureId?: string;
  /** All treasures found (see `foundTreasureIds`). */
  treasureIds: string[];
}

/** The active dino's running expedition, or the one finished today. */
export function currentExpedition({ dino }: AppData): ExpeditionView | null {
  const exp = dino?.expedition;
  if (!dino || !exp) return null;
  if (exp.status === 'claimed' && exp.claimedDate !== dino.today.date) return null;
  const expedition = expeditionById(exp.id);
  if (!expedition) return null;
  const steps = exp.status === 'claimed' ? expedition.steps : expeditionSteps(dino);
  return {
    expedition,
    steps,
    ratio: Math.min(1, steps / expedition.steps),
    done: steps >= expedition.steps,
    status: exp.status,
    startDate: exp.startDate,
    today: dino.today.date,
    treasureId: exp.treasureId,
    treasureIds: foundTreasureIds(exp),
  };
}

export type StartCheck = { ok: true } | { ok: false; reason: string };

export function canStartExpedition(data: AppData): StartCheck {
  const { dino } = data;
  if (!dino || dino.mastered || !Dino.isAdult(dino)) return { ok: false, reason: t('game.exp.adultsOnly') };
  const exp = dino.expedition;
  if (exp?.status === 'active') return { ok: false, reason: t('game.exp.alreadyAway', { name: dino.name }) };
  if (exp?.claimedDate === dino.today.date) return { ok: false, reason: t('game.exp.doneToday') };
  return { ok: true };
}

export function startExpedition(data: AppData, id: string, now = new Date()): AppData {
  const { dino } = data;
  const expedition = expeditionById(id);
  if (!dino || !expedition || expedition.species !== dino.species) return data;
  if (!canStartExpedition(data).ok || !canPlayExpedition(data, expedition)) return data;
  const date = dino.today.date;
  return {
    ...withDino(data, {
      ...dino,
      expedition: startSegment({ id, startDate: date, status: 'active', carried: 0, baseline: 0 }, dino.today, now),
    }),
    profile: { ...data.profile, expeditionPromptDate: date },
  };
}

/** Gives up the running expedition (no reward). */
export function abandonExpedition(data: AppData): AppData {
  return data.dino?.expedition?.status === 'active' ? withDino(data, { ...data.dino, expedition: null }) : data;
}

/** Show the morning "Expedition today?" dialog: once per day, in the morning, when possible. */
export function shouldPromptExpedition(data: AppData, now: Date, ignoreTime = false): boolean {
  if (!data.dino || data.profile.expeditionPromptDate === data.dino.today.date) return false;
  if (!ignoreTime && now.getHours() >= EXPEDITION.latestStartHour) return false;
  return canStartExpedition(data).ok;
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
  /** First (or only) treasure – null when nothing was claimed. */
  treasure: Treasure | null;
  /** All treasures of the chest (grand expeditions: several). */
  treasures: Treasure[];
  /** True when every treasure was already in the museum. */
  duplicate: boolean;
  coins: number;
}

/**
 * Collects the reward as soon as the goal is reached. The result is also
 * stored as `pendingReveal`, so the chest animation is shown even if the app
 * was in the background or closed in the meantime.
 */
export function claimExpedition(data: AppData, rng: Rng = Math.random): ClaimResult {
  const view = currentExpedition(data);
  const { dino, profile } = data;
  if (!dino || !view || !view.done || view.status !== 'active') return { data, treasure: null, treasures: [], duplicate: false, coins: 0 };
  const { expedition } = view;
  const found = pickTreasures(expedition, profile, rng);
  const ids = found.map((t) => t.id);
  const duplicate = found.every((t) => !!profile.treasures[t.id]);
  const treasures = { ...profile.treasures };
  for (const id of ids) treasures[id] = (treasures[id] ?? 0) + 1;
  const next: AppData = {
    ...data,
    dino: {
      ...dino,
      stats: { ...dino.stats, expeditions: dino.stats.expeditions + 1 },
      expedition: { ...dino.expedition!, status: 'claimed', claimedDate: dino.today.date, treasureId: ids[0], treasureIds: ids },
    },
    profile: {
      ...profile,
      coins: profile.coins + expedition.coins,
      treasures,
      pendingReveal: { treasureId: ids[0], treasureIds: ids, coins: expedition.coins, duplicate, expeditionName: expedition.name },
    },
  };
  return { data: next, treasure: found[0], treasures: found, duplicate, coins: expedition.coins };
}

export const dismissReveal = (data: AppData) => withProfile(data, { pendingReveal: null });

// ---------------------------------------------------------------------------
// Day sync (rollover + wallet + weekly rest days + mystery eggs)
// ---------------------------------------------------------------------------

/**
 * Brings the whole app state to `todayKey`: settles past days of the active
 * dino (paused dinos stay frozen), moves earned coins into the wallet, earns
 * rest-day tokens and mystery eggs.
 */
export function syncDay(data: AppData, todayKey: string, health?: Dino.HealthData): AppData {
  if (!data.dino) return data;
  // New days get the goal from the settings; today keeps the goal it started with.
  const goal = clampStepGoal(data.settings.stepGoal);
  let dino = health ? Dino.applyHealthSync(data.dino, health, todayKey, goal) : Dino.rollover(data.dino, todayKey, {}, goal);
  let profile = data.profile;

  if (dino.pendingCoins > 0) {
    profile = { ...profile, coins: profile.coins + dino.pendingCoins };
    dino = { ...dino, pendingCoins: 0 };
  }

  // New week (Monday) → fresh rest-day allowance.
  const week = Dino.weekOf(dino.today.date);
  if (profile.restWeek.week !== week) profile = { ...profile, restWeek: { week, earned: 0, used: 0 } };

  // Step milestone (1.5 × your goal) → one rest-day token (max 2 per week).
  if (!dino.today.restTokenEarned && Dino.daySteps(dino.today) >= Dino.restMilestone(dino.today) && profile.restWeek.earned < RELAX.maxEarnedPerWeek) {
    dino = Dino.withToday(dino, { restTokenEarned: true });
    profile = { ...profile, relaxTokens: profile.relaxTokens + 1, restWeek: { ...profile.restWeek, earned: profile.restWeek.earned + 1 } };
  }

  let next: AppData = { ...data, dino, profile };

  // Every 120,000 steps (all dinos together) a mystery egg appears.
  const milestones = Math.floor(totalSteps(next) / MYSTERY.stepsPerEgg);
  if (milestones > profile.mysteryMilestones) {
    const eggs = milestones - profile.mysteryMilestones;
    next = withProfile(next, { mysteryMilestones: milestones, mysteryEggs: profile.mysteryEggs + eggs });
  }

  return dino === data.dino && next.profile === data.profile ? data : next;
}

// ---------------------------------------------------------------------------
// Museum & side quests
// ---------------------------------------------------------------------------

export interface QuestView {
  quest: Quest;
  /** Value shown on the bar (milestones: 0 until reached, then the target). */
  progress: number;
  /** Raw value (e.g. the best day so far) – for a "best so far" hint on milestones. */
  value: number;
  done: boolean;
  claimed: boolean;
}

export function questViews(dino: DinoState): QuestView[] {
  const input = { stats: Dino.liveStats(dino), lifetimeSteps: Dino.lifetimeSteps(dino) };
  return questsFor(dino.species).map((quest) => {
    const value = questProgress(quest, input);
    const done = value >= quest.target;
    // Single-day milestones are all or nothing – no partial progress from a lifetime best.
    const progress = quest.milestone ? (done ? quest.target : 0) : Math.min(quest.target, value);
    return { quest, progress, value, done, claimed: dino.questsClaimed.includes(quest.id) };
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

/**
 * Museum collection of a species. With `playableOnly` only treasures from
 * expeditions the user can actually play count (free tier: first 2 biomes).
 */
export function collectionProgress(data: AppData, species: Species, playableOnly = false) {
  const all = playableOnly
    ? expeditionsFor(species)
        .filter((e) => canPlayExpedition(data, e))
        .flatMap((e) => e.treasures)
    : treasuresFor(species);
  const found = all.filter((t) => data.profile.treasures[t.id]).length;
  return { found, total: all.length, complete: found === all.length };
}

/** Trades BERRY_COST_DUPLICATES duplicate treasures for one rest-day token. Museum pieces stay. */
export function exchangeBerry(data: AppData): AppData {
  if (duplicateCount(data.profile) < BERRY_COST_DUPLICATES) return data;
  return withProfile(data, {
    treasures: spendDuplicates(data.profile, BERRY_COST_DUPLICATES),
    relaxTokens: data.profile.relaxTokens + 1,
  });
}

// ---------------------------------------------------------------------------
// Rest days (hammock)
// ---------------------------------------------------------------------------

export function canActivateRestDay(data: AppData, now = new Date()): StartCheck {
  const { dino, profile } = data;
  if (!dino) return { ok: false, reason: t('game.rest.noDino') };
  if (!canUseRestDays(data)) return { ok: false, reason: t('game.rest.premium') };
  if (Dino.isResting(dino, now)) return { ok: false, reason: t('game.rest.already') };
  if (profile.relaxTokens < 1) return { ok: false, reason: t('game.rest.noToken') };
  const used = profile.restWeek.week === Dino.weekOf(dino.today.date) ? profile.restWeek.used : 0;
  if (used >= RELAX.maxUsedPerWeek) return { ok: false, reason: t('game.rest.weekLimit', { max: RELAX.maxUsedPerWeek }) };
  return { ok: true };
}

/** Rest day: from now until the next morning 06:00 – no energy/health loss, never sad. */
export function activateRelaxDay(data: AppData, now = new Date()): AppData {
  const { dino, profile } = data;
  if (!dino || !canActivateRestDay(data, now).ok) return data;
  const week = Dino.weekOf(dino.today.date);
  const used = profile.restWeek.week === week ? profile.restWeek.used : 0;
  return {
    ...data,
    dino: { ...Dino.withToday(dino, { relaxDay: true }), restDate: dino.today.date },
    profile: {
      ...profile,
      relaxTokens: profile.relaxTokens - 1,
      restWeek: { week, earned: profile.restWeek.week === week ? profile.restWeek.earned : 0, used: used + 1 },
    },
  };
}

// ---------------------------------------------------------------------------
// Shop, wardrobe & feeding
// ---------------------------------------------------------------------------

export type BuyResult = { ok: true; data: AppData } | { ok: false; reason: string };

const consumable = (item: ShopItem) => item.category === 'food' || item.category === 'relax';

export function buyItem(data: AppData, id: string, priceIndex = 0): BuyResult {
  const item = shopItemById(id);
  const price = item?.prices[priceIndex];
  if (!item || !price || item.lootOnly) return { ok: false, reason: t('game.shop.notForSale') };
  if (!canUseItem(data, item)) return { ok: false, reason: t('game.shop.premium') };
  if (!isItemVisible(data, item)) return { ok: false, reason: t('game.shop.otherDino') };
  if (!consumable(item) && data.profile.owned.includes(id)) return { ok: false, reason: t('game.shop.owned') };
  if (!canAfford(data, price)) return { ok: false, reason: t('game.shop.tooExpensive') };
  const paid = pay(data, price);
  const { profile } = paid;
  if (item.category === 'relax') return { ok: true, data: withProfile(paid, { relaxTokens: profile.relaxTokens + item.tokens }) };
  if (item.category === 'food') {
    return { ok: true, data: withProfile(paid, { inventory: { ...profile.inventory, [id]: (profile.inventory[id] ?? 0) + 1 } }) };
  }
  return { ok: true, data: withProfile(paid, { owned: [...profile.owned, id] }) };
}

/** Max energy a dino can get from snacks per day. */
const MAX_FOOD_ENERGY = 50;

/** Feeds a snack from the inventory to the active dino. */
export function feed(data: AppData, id: string): BuyResult {
  const { dino, profile } = data;
  const item = shopItemById(id);
  if (!dino || !isFood(item)) return { ok: false, reason: t('game.feed.unknown') };
  if (['egg', 'cracked'].includes(Dino.stageOf(dino))) return { ok: false, reason: t('game.feed.egg') };
  if ((profile.inventory[id] ?? 0) < 1) return { ok: false, reason: t('game.feed.empty') };
  if (dino.today.foodEnergy >= MAX_FOOD_ENERGY) return { ok: false, reason: t('game.feed.full', { name: dino.name }) };
  return {
    ok: true,
    data: {
      ...data,
      dino: Dino.withToday(dino, {
        foodEnergy: Math.min(MAX_FOOD_ENERGY, dino.today.foodEnergy + item.energy),
        foodHealth: dino.today.foodHealth + item.health,
      }),
      profile: { ...profile, inventory: { ...profile.inventory, [id]: profile.inventory[id] - 1 } },
    },
  };
}

/**
 * Puts on (or takes off, if already worn) an accessory or skin.
 * `dinoId` = a dino from the roster (only master dinos can be restyled, full version).
 * The active dino can wear gadgets once it is grown up.
 */
export function toggleEquip(data: AppData, id: string, dinoId?: string): AppData {
  const item = shopItemById(id);
  if (!item || !data.profile.owned.includes(id) || !(isAccessory(item) || isSkin(item))) return data;
  const activeTarget = !dinoId || dinoId === data.dino?.id;
  const target = activeTarget ? data.dino : data.profile.roster.find((d) => d.id === dinoId);
  if (!target || !fitsSpecies(item, target.species) || !canUseItem(data, item)) return data;
  if (activeTarget && !Dino.isAdult(target)) return data;
  if (!activeTarget && (!target.mastered || !isPremium(data.settings))) return data;

  const slot = isAccessory(item) ? item.slot : 'skin';
  const worn = target.equipped[slot] === id;
  const updated = { ...target, equipped: { ...target.equipped, [slot]: worn ? undefined : id } };
  return activeTarget
    ? withDino(data, updated)
    : withProfile(data, { roster: data.profile.roster.map((d) => (d.id === updated.id ? updated : d)) });
}

// ---------------------------------------------------------------------------
// 5,000-steps lucky egg & minigame
// ---------------------------------------------------------------------------

export const luckyEggAvailable = ({ dino }: AppData) =>
  !!dino && !dino.mastered && !dino.today.luckyEggOpened && Dino.daySteps(dino.today) >= LUCKY_EGG.steps;

export type LuckyLoot =
  | { kind: 'coins'; coins: number }
  | { kind: 'relax' }
  | { kind: 'accessory'; itemId: string }
  | { kind: 'minigame' };

export interface LuckyResult {
  data: AppData;
  loot: LuckyLoot | null;
}

/** Opens today's lucky egg: a loot drop or – once – the minigame unlock. */
export function openLuckyEgg(data: AppData, rng: Rng = Math.random): LuckyResult {
  if (!luckyEggAvailable(data) || !data.dino) return { data, loot: null };
  const opened = withDino(data, Dino.withToday(data.dino, { luckyEggOpened: true }));
  const { profile } = opened;

  if (!profile.minigameUnlocked && rng() < LUCKY_EGG.minigameChance) {
    return { data: withProfile(opened, { minigameUnlocked: true }), loot: { kind: 'minigame' } };
  }

  const roll = rng();
  if (roll >= 0.6 && roll < 0.8 && profile.restWeek.earned < RELAX.maxEarnedPerWeek) {
    return {
      data: withProfile(opened, { relaxTokens: profile.relaxTokens + 1, restWeek: { ...profile.restWeek, earned: profile.restWeek.earned + 1 } }),
      loot: { kind: 'relax' },
    };
  }
  const hats = LUCKY_ACCESSORIES.filter((id) => !profile.owned.includes(id));
  if (roll >= 0.8 && hats.length) {
    const itemId = hats[Math.floor(rng() * hats.length) % hats.length];
    return { data: withProfile(opened, { owned: [...profile.owned, itemId] }), loot: { kind: 'accessory', itemId } };
  }
  const coins = LUCKY_EGG.minCoins + Math.floor(rng() * (LUCKY_EGG.maxCoins - LUCKY_EGG.minCoins + 1));
  return { data: withProfile(opened, { coins: profile.coins + coins }), loot: { kind: 'coins', coins } };
}

/**
 * Books a finished minigame run. Returns the coins actually granted (daily cap,
 * shared by all minigames). `pointsPerCoin` depends on the game's scoring.
 */
export function recordMinigameRun(
  data: AppData,
  score: number,
  collected: number,
  gameId = 'runner',
): { data: AppData; coins: number } {
  const { dino, profile } = data;
  const game = minigameViews(data).find((g) => g.game.id === gameId);
  if (!dino || !game?.playable) return { data, coins: 0 };
  const left = Math.max(0, MINIGAME.maxCoinsPerDay - dino.today.minigameCoins);
  const coins = Math.min(left, Math.max(0, Math.round(collected)) + Math.floor(Math.max(0, score) / game.game.pointsPerCoin));
  const best = Math.max(profile.minigameHighScores[gameId] ?? 0, Math.round(score));
  return {
    coins,
    data: {
      ...data,
      dino: Dino.withToday(dino, { minigameCoins: dino.today.minigameCoins + coins }),
      profile: {
        ...profile,
        minigameHighScores: { ...profile.minigameHighScores, [gameId]: best },
        minigameHighScore: gameId === 'runner' ? Math.max(profile.minigameHighScore, best) : profile.minigameHighScore,
      },
    },
  };
}

/** Level of a level-based minigame (lava sort) the player continues with – starts at 1. */
export const minigameLevel = (data: AppData, gameId: string) => Math.max(1, data.profile.minigameLevels?.[gameId] ?? 1);

/** Stores the next level after a solved one (never goes back). */
export function reachMinigameLevel(data: AppData, gameId: string, level: number): AppData {
  if (level <= minigameLevel(data, gameId)) return data;
  return withProfile(data, { minigameLevels: { ...data.profile.minigameLevels, [gameId]: Math.floor(level) } });
}

// ---------------------------------------------------------------------------
// Roster: active dino, new eggs, master dinos
// ---------------------------------------------------------------------------

/** The dino reached 100 %: adult, every side quest done and the (playable) collection complete. */
export function potentialReached(data: AppData): boolean {
  const { dino } = data;
  if (!dino || dino.mastered || !Dino.isAdult(dino)) return false;
  const questsDone = questViews(dino).every((v) => v.claimed);
  return questsDone && collectionProgress(data, dino.species, true).complete;
}

/**
 * Makes the 100 % dino a master dino: big coin & gem bonus, maybe a mystery egg.
 * It stays the active dino until the user picks the next one (keeps today's log).
 */
export function claimMastery(data: AppData, now = new Date()): AppData {
  if (!potentialReached(data) || !data.dino) return data;
  const mastered: DinoState = { ...data.dino, mastered: true, masteredAt: now.toISOString(), expedition: null };
  const next = withDino(data, mastered);
  return withProfile(next, {
    coins: data.profile.coins + MASTER_BONUS.coins,
    gems: data.profile.gems + MASTER_BONUS.gems,
    mysteryEggs: data.profile.mysteryEggs + 1,
  });
}

/**
 * The current dino goes off duty (its today is booked for it, coins go to the
 * wallet); the next dino continues *your* day, counting only from now on.
 */
function handOver(data: AppData, todayKey: string): { data: AppData; today: DinoState['today']; restDate: string | null } {
  const synced = syncDay(data, todayKey);
  const current = synced.dino;
  if (!current) return { data: synced, today: Dino.emptyDay(todayKey, 0, null, clampStepGoal(data.settings.stepGoal)), restDate: null };
  const frozen = Dino.freeze(current);
  return {
    data: {
      ...synced,
      dino: null,
      profile: {
        ...synced.profile,
        coins: synced.profile.coins + frozen.pendingCoins,
        roster: [...synced.profile.roster, { ...frozen, pendingCoins: 0 }],
      },
    },
    today: Dino.continueDay(current.today),
    restDate: current.restDate,
  };
}

/** Picks a paused dino as the active dino of the day. The previous one freezes exactly as it is. */
export function switchDino(data: AppData, id: string, todayKey: string): AppData {
  const target = data.profile.roster.find((d) => d.id === id);
  if (!target || target.mastered || id === data.dino?.id) return data;
  const { data: next, today, restDate } = handOver(data, todayKey);
  const active = { ...Dino.thaw(target, today), restDate };
  return { ...next, dino: active, profile: { ...next.profile, roster: next.profile.roster.filter((d) => d.id !== id) } };
}

export type HatchCheck = StartCheck;

export function canHatch(data: AppData, species: Species, mystery = false): HatchCheck {
  if (mystery) {
    if (!canOpenMysteryEgg(data)) return { ok: false, reason: t('game.hatch.mysteryPremium') };
    if (data.profile.mysteryEggs < 1) return { ok: false, reason: t('game.hatch.noMystery') };
    return { ok: true };
  }
  if (speciesInfo(species).secret) return { ok: false, reason: t('game.hatch.secret') };
  if (!canHatchSpecies(data, species)) return { ok: false, reason: t('game.hatch.premium') };
  // One playing dino per species – a master dino of that species can be followed by a new egg.
  if (allDinos(data).some((d) => d.species === species && !d.mastered)) return { ok: false, reason: t('game.hatch.duplicate') };
  return { ok: true };
}

/** Which secret species sleeps in the mystery egg (random among the undiscovered ones). */
export function revealMysterySpecies(data: AppData, rng: Rng = Math.random): Species | null {
  // Secret species first; once all are discovered, any species can hatch (duplicates welcome).
  const secrets = undiscoveredSecrets(data);
  const pool = secrets.length ? secrets : SPECIES.map((s) => s.id);
  return pool.length ? pool[Math.floor(rng() * pool.length) % pool.length] : null;
}

/** A new egg becomes the active dino; the previous one is frozen in the roster. */
export function hatchDino(data: AppData, species: Species, name: string, todayKey: string, mystery = false): AppData {
  if (!canHatch(data, species, mystery).ok) return data;
  const generation = allDinos(data).length + 1;
  const { data: next, today, restDate } = handOver(data, todayKey);
  // The egg starts at 0 – only steps walked after hatching count for it.
  const fresh: DinoState = { ...Dino.createDino(species, name, todayKey), generation, today, restDate };
  return {
    ...next,
    dino: fresh,
    profile: {
      ...next.profile,
      freeSpecies: next.profile.freeSpecies ?? species,
      mysteryEggs: next.profile.mysteryEggs - (mystery ? 1 : 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Dev helpers (dev profile only)
// ---------------------------------------------------------------------------

export const dev = {
  addCoins: (data: AppData, coins: number) => withProfile(data, { coins: data.profile.coins + coins }),

  addGems: (data: AppData, gems: number) => withProfile(data, { gems: data.profile.gems + gems }),

  addRelaxToken: (data: AppData) => withProfile(data, { relaxTokens: data.profile.relaxTokens + 1 }),

  addMysteryEgg: (data: AppData) => withProfile(data, { mysteryEggs: data.profile.mysteryEggs + 1 }),

  /** Ends an active rest day right away. */
  endRestDay: (data: AppData) => (data.dino ? withDino(data, { ...Dino.withToday(data.dino, { relaxDay: false }), restDate: null }) : data),

  resetLuckyEgg: (data: AppData) => (data.dino ? withDino(data, Dino.withToday(data.dino, { luckyEggOpened: false })) : data),

  unlockMinigame: (data: AppData) => withProfile(data, { minigameUnlocked: true }),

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
    const dino = data.dino;
    const reset = dino && dino.expedition?.status === 'claimed' ? withDino(data, { ...dino, expedition: null }) : data;
    return withProfile(reset, { expeditionPromptDate: null });
  },

  /** Adds exactly the steps still missing for the running expedition (expedition only – the day counter stays). */
  finishExpedition: (data: AppData): AppData => {
    const view = currentExpedition(data);
    const exp = data.dino?.expedition;
    if (!view || !data.dino || !exp || view.done || view.status !== 'active') return data;
    return withDino(data, { ...data.dino, expedition: { ...exp, carried: exp.carried + view.expedition.steps - view.steps } });
  },
};

export { expeditionsFor };
