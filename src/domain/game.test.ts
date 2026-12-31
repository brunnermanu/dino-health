import { describe, expect, it } from 'vitest';
import { expeditionsFor, treasureCountOf, treasuresFor } from './catalog/expeditions';
import { questsFor } from './catalog/quests';
import { shopItemById } from './catalog/shop';
import { addSimulatedSteps, createDino, daySteps, evaluateDinoHealth, lifetimeSteps, moodOf, rollover, stageOf, withToday } from './dino';
import * as Game from './game';
import { defaultAppData, parseAppData } from '../persistence/storage';
import { SECRET_SPECIES } from './species';
import { LUCKY_EGG, MASTER_BONUS, MYSTERY, RELAX } from './rules';
import type { AppData } from './types';

const DAY = '2026-11-09'; // a Monday
const morning = new Date(2026, 10, 9, 8, 0);

const withPremium = (app: AppData, premium = true): AppData => ({ ...app, settings: { ...app.settings, premium } });

function adultApp(premium = true): AppData {
  const dino = { ...createDino('trex', 'Rexi', DAY, 'rexi'), settledSteps: 40_000, xp: 2_000 };
  return withPremium({ ...defaultAppData(), dino, profile: { ...defaultAppData().profile, freeSpecies: 'trex' } }, premium);
}

describe('rest day (evaluateDinoHealth)', () => {
  it('ignores an inactive day: no penalty, streak kept', () => {
    const dino = { ...createDino('trex', 'Rexi', DAY), streak: 4, missedDays: 1, energy: 60, health: 70 };
    const lazy = { ...dino.today, simulatedSteps: 2_000 };

    const normal = evaluateDinoHealth(dino, lazy);
    expect(normal.streak).toBe(0);
    expect(normal.missedDays).toBe(2);
    expect(normal.health).toBeLessThan(70);

    const relaxed = evaluateDinoHealth(dino, { ...lazy, relaxDay: true });
    expect(relaxed.streak).toBe(4);
    expect(relaxed.missedDays).toBe(1);
    expect(relaxed.health).toBe(70);
    expect(relaxed.energy).toBeGreaterThanOrEqual(60);
  });

  it('keeps the dino relaxed instead of sick and lasts until 06:00', () => {
    const evening = new Date(2026, 10, 9, 17, 0);
    let app = Game.dev.addRelaxToken(withPremium({ ...defaultAppData(), dino: { ...createDino('trex', 'Rexi', DAY), health: 10 } }));
    expect(moodOf(app.dino!, evening)).toBe('sick');
    app = Game.activateRelaxDay(app, evening);
    expect(app.profile.relaxTokens).toBe(0);
    expect(moodOf(app.dino!, evening)).toBe('relaxed');
    expect(app.dino!.restDate).toBe(DAY);
    // The following night until 06:00 (of the *game* day) still belongs to it …
    const next = rollover(app.dino!, '2026-11-10');
    expect(moodOf(next, new Date(2026, 10, 10, 5, 0))).toBe('relaxed');
    // … afterwards it's over – also when the dev profile skips days.
    expect(moodOf(next, new Date(2026, 10, 10, 9, 0))).not.toBe('relaxed');
    expect(moodOf(rollover(app.dino!, '2026-11-12'), new Date(2026, 10, 9, 5, 0))).not.toBe('relaxed');
    // Settling the rest day counts it for quests.
    expect(next.stats.relaxDays).toBe(1);
  });

  it('is a premium feature and limited to 2 per week', () => {
    const free = Game.dev.addRelaxToken({ ...defaultAppData(), dino: createDino('trex', 'Rexi', DAY) });
    expect(Game.canActivateRestDay(free).ok).toBe(false);
    let app = withPremium({ ...free, profile: { ...free.profile, relaxTokens: 5, restWeek: { week: DAY, earned: 0, used: RELAX.maxUsedPerWeek } } });
    expect(Game.canActivateRestDay(app, morning).ok).toBe(false);
    // Next Monday the allowance is back.
    app = Game.syncDay(app, '2026-11-16');
    expect(Game.canActivateRestDay(app, new Date(2026, 10, 16, 9)).ok).toBe(true);
  });

  it('the rest-day milestone follows the personal goal (1.5 ×)', () => {
    let app: AppData = { ...defaultAppData(), dino: createDino('trex', 'Rexi', DAY) };
    app = { ...app, settings: { ...app.settings, stepGoal: 10_000 } };
    app = Game.syncDay(app, DAY);
    expect(app.dino!.today.stepGoal).toBe(8_000); // a goal change applies from the next day
    app = Game.syncDay(app, '2026-11-10');
    expect(app.dino!.today.stepGoal).toBe(10_000);
    app = Game.syncDay({ ...app, dino: addSimulatedSteps(app.dino!, 12_000) }, '2026-11-10');
    expect(app.profile.relaxTokens).toBe(0); // needs 15,000 now
    app = Game.syncDay({ ...app, dino: addSimulatedSteps(app.dino!, 3_000) }, '2026-11-10');
    expect(app.profile.relaxTokens).toBe(1);
  });

  it('earns a token on a step milestone day, max 2 per week', () => {
    let app: AppData = { ...defaultAppData(), dino: createDino('trex', 'Rexi', DAY) };
    for (let i = 0; i < 3; i++) {
      app = { ...app, dino: addSimulatedSteps(app.dino!, 12_000) };
      app = Game.syncDay(app, DAY);
      app = Game.syncDay(app, `2026-11-${10 + i}`);
    }
    expect(app.profile.relaxTokens).toBe(RELAX.maxEarnedPerWeek);
  });
});

describe('coins & shop', () => {
  it('earns coins for steps and moves them to the wallet at day change', () => {
    let app: AppData = { ...defaultAppData(), dino: addSimulatedSteps(createDino('trex', 'Rexi', DAY), 10_000) };
    expect(Game.coinBalance(app)).toBe(30); // 20 step coins + 10 goal bonus
    app = Game.syncDay(app, '2026-11-10');
    expect(app.profile.coins).toBe(30);
    expect(app.dino!.pendingCoins).toBe(0);
  });

  it('buys with coins and equips only on adult dinos', () => {
    expect(Game.buyItem(adultApp(), 'acc-sunglasses').ok).toBe(false);
    const rich = Game.buyItem(Game.dev.addCoins(adultApp(), 500), 'acc-sunglasses');
    expect(rich.ok).toBe(true);
    if (!rich.ok) return;
    expect(rich.data.profile.coins).toBe(380);
    expect(Game.toggleEquip(rich.data, 'acc-sunglasses').dino!.equipped.face).toBe('acc-sunglasses');
    const baby = { ...rich.data, dino: { ...rich.data.dino!, settledSteps: 10_000 } };
    expect(Game.toggleEquip(baby, 'acc-sunglasses').dino!.equipped.face).toBeUndefined();
  });

  it('can pay by trading in duplicate treasures – museum pieces stay', () => {
    const app = adultApp();
    const withDupes = { ...app, profile: { ...app.profile, treasures: { 'glow-crystal': 3, 'fire-opal': 2 } } };
    const bought = Game.buyItem(withDupes, 'acc-sunglasses', 1); // 3 duplicates
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.data.profile.treasures).toEqual({ 'glow-crystal': 1, 'fire-opal': 1 });
    expect(bought.data.profile.coins).toBe(0);
  });

  it('locks premium items in the free tier and hides items of other species', () => {
    const free = Game.dev.addCoins(adultApp(false), 1_000);
    expect(Game.buyItem(free, 'acc-wizard').ok).toBe(false);
    expect(Game.buyItem(withPremium(free), 'acc-wizard').ok).toBe(true);
    expect(Game.buyItem(withPremium(free), 'skin-tri-ice').ok).toBe(false); // no triceratops (master) yet
  });

  it('free tier: the 2 plain skins are buyable, rainbow & neon skins need the full version', () => {
    const free = Game.dev.addCoins(adultApp(false), 2_000);
    expect(Game.buyItem(free, 'skin-trex-fire').ok).toBe(true);
    expect(Game.buyItem(free, 'skin-trex-night').ok).toBe(true);
    expect(Game.buyItem(free, 'skin-trex-rainbow').ok).toBe(false);
    expect(Game.buyItem(free, 'skin-trex-neon').ok).toBe(false);
    expect(Game.buyItem(withPremium(free), 'skin-trex-neon').ok).toBe(true);
  });

  it('feeds snacks from the inventory', () => {
    const bought = Game.buyItem(Game.dev.addCoins(adultApp(), 100), 'food-fern');
    if (!bought.ok) throw new Error('buy failed');
    expect(bought.data.profile.inventory['food-fern']).toBe(1);
    const fed = Game.feed(bought.data, 'food-fern');
    expect(fed.ok).toBe(true);
    if (!fed.ok) return;
    expect(fed.data.dino!.today.foodEnergy).toBe(10);
    expect(fed.data.profile.inventory['food-fern']).toBe(0);
  });
});

describe('expeditions & museum', () => {
  it('only adults go on expeditions', () => {
    const egg: AppData = { ...defaultAppData(), dino: createDino('trex', 'Rexi', DAY) };
    expect(Game.canStartExpedition(egg).ok).toBe(false);
    expect(Game.canStartExpedition(adultApp()).ok).toBe(true);
  });

  it('free tier: only the first two biomes', () => {
    const free = adultApp(false);
    expect(Game.startExpedition(free, 'trex-mist').dino!.expedition).toBeNull();
    expect(Game.startExpedition(free, 'trex-cave').dino!.expedition?.status).toBe('active');
  });

  it('brings home a new treasure and coins on success', () => {
    let app = Game.startExpedition(adultApp(), 'trex-cave');
    expect(Game.claimExpedition(app).treasure).toBeNull(); // not enough steps yet
    app = Game.dev.finishExpedition(app);
    const result = Game.claimExpedition(app, () => 0);
    expect(result.treasure?.id).toBe('glow-crystal');
    expect(result.data.profile.treasures['glow-crystal']).toBe(1);
    expect(result.data.profile.pendingReveal?.treasureId).toBe('glow-crystal');
    expect(result.data.dino!.stats.expeditions).toBe(1);
    expect(Game.canStartExpedition(result.data).ok).toBe(false);
  });

  it('grand expedition: many steps, lots of coins and two different treasures at once', () => {
    const grand = expeditionsFor('trex').at(-1)!;
    expect(grand.steps).toBeGreaterThanOrEqual(2 * Math.max(...expeditionsFor('trex').slice(0, -1).map((e) => e.steps)));
    expect(treasureCountOf(grand)).toBe(2);
    expect(Game.startExpedition(adultApp(false), grand.id).dino!.expedition).toBeNull(); // full version only
    const app = Game.dev.finishExpedition(Game.startExpedition(adultApp(), grand.id));
    const coinsBefore = app.profile.coins;
    const result = Game.claimExpedition(app, () => 0);
    expect(result.treasures.map((x) => x.id).sort()).toEqual(grand.treasures.map((x) => x.id).sort());
    expect(result.duplicate).toBe(false);
    expect(result.data.profile.coins).toBe(coinsBefore + grand.coins);
    for (const tr of grand.treasures) expect(result.data.profile.treasures[tr.id]).toBe(1);
    expect(Game.foundTreasureIds(result.data.profile.pendingReveal!)).toHaveLength(2);
    expect(Game.currentExpedition(result.data)!.treasureIds).toHaveLength(2);
  });

  it('older saves with a single treasureId still show their treasure', () => {
    expect(Game.foundTreasureIds({ treasureId: 'glow-crystal' })).toEqual(['glow-crystal']);
    expect(Game.foundTreasureIds({})).toEqual([]);
  });

  it('continues over several days – workouts do not count, only steps', () => {
    let app = Game.startExpedition(adultApp(), 'trex-cave'); // 8,000 steps
    app = { ...app, dino: withToday(addSimulatedSteps(app.dino!, 1_000), { workoutMinutes: 60 }) };
    expect(Game.currentExpedition(app)!.steps).toBe(1_000);
    app = Game.syncDay(app, '2026-11-10');
    expect(Game.currentExpedition(app)!.status).toBe('active');
    app = { ...app, dino: addSimulatedSteps(app.dino!, 7_000) };
    expect(Game.currentExpedition(app)!.done).toBe(true);
  });

  it('trades 3 duplicates for a rest-day token without emptying the museum', () => {
    let app = adultApp();
    app = { ...app, profile: { ...app.profile, treasures: { 'glow-crystal': 3, 'fire-opal': 2 } } };
    expect(Game.duplicateCount(app.profile)).toBe(3);
    app = Game.exchangeBerry(app);
    expect(app.profile.relaxTokens).toBe(1);
    expect(app.profile.treasures).toEqual({ 'glow-crystal': 1, 'fire-opal': 1 });
  });
});

describe('morning expedition prompt', () => {
  it('asks once per day, only when an expedition is possible', () => {
    const app = adultApp();
    expect(Game.shouldPromptExpedition(app, morning)).toBe(true);
    expect(Game.shouldPromptExpedition(app, new Date(2026, 10, 9, 15, 0))).toBe(false);
    expect(Game.shouldPromptExpedition(app, new Date(2026, 10, 9, 15, 0), true)).toBe(true); // dev profile
    expect(Game.shouldPromptExpedition(Game.skipExpeditionToday(app), morning)).toBe(false);
    expect(Game.shouldPromptExpedition(Game.startExpedition(app, 'trex-mist'), morning)).toBe(false);
    // Next day the question comes back.
    expect(Game.shouldPromptExpedition(Game.syncDay(Game.skipExpeditionToday(app), '2026-11-10'), new Date(2026, 10, 10, 8))).toBe(true);
  });

  it('dev reset allows a second expedition on the same day', () => {
    const done = Game.claimExpedition(Game.dev.finishExpedition(Game.startExpedition(adultApp(), 'trex-cave'))).data;
    expect(Game.canStartExpedition(done).ok).toBe(false);
    expect(Game.canStartExpedition(Game.dev.resetExpeditionDay(done)).ok).toBe(true);
  });
});

describe('lucky egg & minigame', () => {
  it('appears at 5,000 steps, once per day', () => {
    let app = adultApp();
    expect(Game.luckyEggAvailable(app)).toBe(false);
    app = { ...app, dino: addSimulatedSteps(app.dino!, LUCKY_EGG.steps) };
    expect(Game.luckyEggAvailable(app)).toBe(true);
    const coins = Game.openLuckyEgg({ ...app, profile: { ...app.profile, minigameUnlocked: true } }, () => 0.1);
    expect(coins.loot).toEqual({ kind: 'coins', coins: LUCKY_EGG.minCoins + 2 });
    expect(Game.luckyEggAvailable(coins.data)).toBe(false);
  });

  it('can unlock the minigame and grants capped coins per run', () => {
    let app: AppData = { ...adultApp(), dino: addSimulatedSteps(adultApp().dino!, LUCKY_EGG.steps) };
    const result = Game.openLuckyEgg(app, () => 0);
    expect(result.loot).toEqual({ kind: 'minigame' });
    app = result.data;
    expect(Game.canPlayMinigame(app)).toBe(true);
    expect(Game.canPlayMinigame(withPremium(app, false))).toBe(true); // the runner is part of the free version
    const run = Game.recordMinigameRun(app, 5_000, 30);
    expect(run.coins).toBe(20);
    expect(run.data.profile.minigameHighScore).toBe(5_000);
    expect(Game.recordMinigameRun(run.data, 1_000, 5).coins).toBe(0);
  });
});

describe('roster, master dinos & mystery eggs', () => {
  it('a new egg starts at 0 – the previous dino keeps what it walked today', () => {
    let app = Game.hatchDino(withPremium(defaultAppData()), 'trex', 'Rexi', DAY);
    app = { ...app, dino: addSimulatedSteps(app.dino!, 13_000) };
    expect(stageOf(app.dino!)).toBe('toddler');
    app = Game.hatchDino(app, 'brachio', 'Longi', DAY);
    // The new egg: still an egg, but it's still *your* day (step goal, lucky egg).
    expect(stageOf(app.dino!)).toBe('egg');
    expect(lifetimeSteps(app.dino!)).toBe(0);
    expect(daySteps(app.dino!.today)).toBe(13_000);
    expect(Game.luckyEggAvailable(app)).toBe(true);
    // Rexi keeps the 13,000 steps and stays a toddler.
    const rexi = app.profile.roster[0];
    expect(lifetimeSteps(rexi)).toBe(13_000);
    expect(stageOf(rexi)).toBe('toddler');
    // Only new steps count for the egg, and coins are not paid twice.
    const coins = Game.coinBalance(app);
    app = { ...app, dino: addSimulatedSteps(app.dino!, 2_500) };
    expect(lifetimeSteps(app.dino!)).toBe(2_500);
    expect(Game.coinBalance(app) - coins).toBe(5);
  });

  it('switching back: the paused dino stays frozen exactly, no penalties', () => {
    let app = Game.hatchDino(withPremium(defaultAppData()), 'trex', 'Rexi', DAY);
    app = Game.hatchDino({ ...app, dino: addSimulatedSteps(app.dino!, 3_000) }, 'brachio', 'Longi', DAY);
    const rexi = app.profile.roster[0];
    // Days pass – only the active dino is settled, Rexi stays frozen.
    app = Game.syncDay(app, '2026-11-14');
    app = Game.switchDino(app, rexi.id, '2026-11-14');
    expect(app.dino!.name).toBe('Rexi');
    expect(app.dino!.health).toBe(rexi.health);
    expect(app.dino!.missedDays).toBe(0);
    expect(lifetimeSteps(app.dino!)).toBe(3_000);
    expect(app.profile.roster.map((d) => d.name)).toEqual(['Longi']);
  });

  it('free tier: only the first starter species', () => {
    const app = Game.hatchDino(defaultAppData(), 'triceratops', 'Trixi', DAY);
    expect(app.profile.freeSpecies).toBe('triceratops');
    expect(Game.canHatch(app, 'trex').ok).toBe(false);
    expect(Game.canHatch(withPremium(app), 'trex').ok).toBe(true);
    expect(Game.canHatch(withPremium(app), 'stego').ok).toBe(false); // secret species: only from mystery eggs
  });

  it('masters a dino at 100 %: bonus, trophy, mystery egg', () => {
    let app = Game.dev.collectAll(Game.dev.completeQuests(adultApp()));
    expect(Game.potentialReached(app)).toBe(false); // rewards not collected yet
    for (const q of questsFor('trex')) app = Game.claimQuest(app, q.id);
    expect(Game.potentialReached(app)).toBe(true);
    expect(Game.collectionProgress(app, 'trex')).toEqual({ found: treasuresFor('trex').length, total: 11, complete: true });
    const coins = app.profile.coins;
    app = Game.claimMastery(app);
    expect(app.dino!.mastered).toBe(true);
    expect(app.profile.coins).toBe(coins + MASTER_BONUS.coins);
    expect(app.profile.gems).toBe(MASTER_BONUS.gems);
    expect(app.profile.mysteryEggs).toBe(1);
    // A master dino can't be played again, but a new egg can start; it keeps museum & coins.
    expect(Game.canStartExpedition(app).ok).toBe(false);
    const next = Game.hatchDino(app, 'para', 'Tuti', DAY, true);
    expect(next.dino!.species).toBe('para');
    expect(next.profile.mysteryEggs).toBe(0);
    expect(next.profile.roster[0].mastered).toBe(true);
    expect(next.profile.treasures).toEqual(app.profile.treasures);
    expect(Game.backgroundDinos(next)).toHaveLength(1);
    // Master dinos' species items become visible.
    expect(Game.visibleSpecies(next).has('trex')).toBe(true);
  });

  it('free users master with the playable collection (first 2 biomes)', () => {
    let app = Game.dev.completeQuests(adultApp(false));
    for (const q of questsFor('trex')) app = Game.claimQuest(app, q.id);
    const treasures = Object.fromEntries(treasuresFor('trex').slice(0, 6).map((t) => [t.id, 1]));
    app = { ...app, profile: { ...app.profile, treasures } };
    expect(Game.potentialReached(app)).toBe(true);
  });

  it('free tier: the first mystery egg hatches, further ones need the full version', () => {
    let app: AppData = adultApp(false);
    app = { ...app, dino: { ...app.dino!, settledSteps: MYSTERY.stepsPerEgg * 2 } };
    app = Game.syncDay(app, DAY);
    expect(app.profile.mysteryEggs).toBe(2);
    expect(Game.canOpenMysteryEgg(app)).toBe(true);
    expect(Game.canUseItem(app, shopItemById('skin-stego-frost')!)).toBe(false);
    app = Game.hatchDino(app, 'stego', 'Steggi', DAY, true);
    expect(app.dino!.species).toBe('stego');
    expect(app.profile.mysteryEggs).toBe(1);
    // The secret dino's plain skins are free now, its flashy ones are not.
    expect(Game.canUseItem(app, shopItemById('skin-stego-frost')!)).toBe(true);
    expect(Game.canUseItem(app, shopItemById('skin-stego-opal')!)).toBe(false);
    // Second egg: full version only.
    expect(Game.canOpenMysteryEgg(app)).toBe(false);
    expect(Game.canHatch(app, 'para', true).ok).toBe(false);
    expect(Game.canHatch(withPremium(app), 'para', true).ok).toBe(true);
  });

  it('a mystery egg appears every 120,000 total steps', () => {
    let app: AppData = adultApp();
    app = { ...app, dino: { ...app.dino!, settledSteps: MYSTERY.stepsPerEgg } };
    app = Game.syncDay(app, DAY);
    expect(app.profile.mysteryEggs).toBe(1);
    expect(Game.revealMysterySpecies(app, () => 0)).toBe('stego');
  });

  it('every further 120,000 steps brings another egg – also after all secret species', () => {
    let app: AppData = adultApp();
    app = { ...app, dino: { ...app.dino!, settledSteps: MYSTERY.stepsPerEgg - 1_000 } };
    app = Game.syncDay(app, DAY);
    expect(app.profile.mysteryEggs).toBe(0);
    app = { ...app, dino: addSimulatedSteps(app.dino!, 1_000) };
    app = Game.syncDay(app, DAY);
    expect(app.profile.mysteryEggs).toBe(1);

    // All secret species are already in the enclosure.
    const secrets = SECRET_SPECIES.map((s, i) => ({ ...createDino(s.id, s.id, DAY, `s${i}`), settledSteps: 135_000 / SECRET_SPECIES.length }));
    app = { ...app, profile: { ...app.profile, roster: secrets } };
    app = Game.syncDay(app, DAY); // 240k+ total → second egg
    expect(app.profile.mysteryEggs).toBe(2);
    // The egg now contains any species – duplicates are fine.
    expect(Game.revealMysterySpecies(app, () => 0)).toBe('trex');
    const hatched = Game.hatchDino(app, 'stego', 'Steggi 2', DAY, true);
    expect(hatched.dino!.species).toBe('stego');
    expect(Game.allDinos(hatched).filter((d) => d.species === 'stego')).toHaveLength(2);
  });

  it('the new secret species hatch once the first three are discovered', () => {
    const old = (['stego', 'para', 'ankylo'] as const).map((s, i) => createDino(s, s, DAY, `o${i}`));
    const app: AppData = { ...adultApp(), profile: { ...adultApp().profile, roster: old } };
    const found = new Set([0, 0.34, 0.67, 0.99].map((r) => Game.revealMysterySpecies(app, () => r)));
    expect([...found].sort()).toEqual(['pachy', 'raptor', 'spino']);
  });

  it('every species has its own expeditions, treasures and quests', () => {
    for (const s of SECRET_SPECIES) {
      expect(expeditionsFor(s.id)).toHaveLength(4);
      expect(treasuresFor(s.id)).toHaveLength(11);
      expect(questsFor(s.id)).toHaveLength(5);
    }
  });

  it('master dinos can be restyled from the roster (full version)', () => {
    let app = Game.dev.addCoins(adultApp(), 1_000);
    const bought = Game.buyItem(app, 'acc-headband');
    if (!bought.ok) throw new Error('buy failed');
    app = { ...bought.data, dino: { ...bought.data.dino!, mastered: true } };
    app = Game.hatchDino(app, 'brachio', 'Longi', DAY);
    const master = app.profile.roster[0];
    app = Game.toggleEquip(app, 'acc-headband', master.id);
    expect(app.profile.roster[0].equipped.head).toBe('acc-headband');
    expect(Game.toggleEquip(withPremium(app, false), 'acc-headband', master.id)).toEqual(withPremium(app, false));
  });
});

describe('save game migration', () => {
  it('turns a v1 save with ancestors into a roster of master dinos', () => {
    const v1 = {
      version: 1,
      dino: { ...createDino('brachio', 'Longi', DAY), today: { date: DAY, healthSteps: 500, simulatedSteps: 0, fruit: 2, workouts: 1 } },
      settings: { devMode: true, healthConnected: true },
      profile: { coins: 42, treasures: {}, owned: [], relaxTokens: 1, expedition: null, ancestors: [{ species: 'trex', name: 'Rexi', generation: 1, equipped: {}, retiredAt: '2026-01-01' }] },
    };
    const data = parseAppData(v1);
    expect(data.version).toBe(2);
    expect(data.profile.coins).toBe(42);
    expect(data.dino!.today.stretches).toBe(1);
    expect(data.profile.roster).toHaveLength(1);
    expect(data.profile.roster[0].mastered).toBe(true);
    expect(stageOf(data.profile.roster[0])).toBe('adult');
  });

  it('rejects files that are not a save game', () => {
    expect(() => parseAppData({ foo: 1 })).toThrow();
  });
});

describe('level minigames', () => {
  it('stores the next lava level and never goes back', () => {
    let app = defaultAppData();
    expect(Game.minigameLevel(app, 'lava')).toBe(1);
    app = Game.reachMinigameLevel(app, 'lava', 4);
    expect(Game.minigameLevel(app, 'lava')).toBe(4);
    expect(Game.reachMinigameLevel(app, 'lava', 2)).toBe(app);
  });

  it('old saves without minigameLevels start at level 1', () => {
    const { minigameLevels: _drop, ...oldProfile } = defaultAppData().profile;
    const loaded = parseAppData(JSON.parse(JSON.stringify({ ...defaultAppData(), profile: oldProfile })));
    expect(loaded.profile.minigameLevels).toEqual({});
    expect(Game.minigameLevel(loaded, 'lava')).toBe(1);
  });
});

describe('reviewer code', () => {
  it('unlocks premium separately from the Play purchase, only until the deadline', async () => {
    const { isValidReviewCode, normalizeCode, REVIEW_CODE } = await import('./premium');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeCode('wrong-code')));
    const wrong = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    expect(isValidReviewCode(wrong, '2027-01-01')).toBe(false);
    expect(isValidReviewCode(REVIEW_CODE.sha256, REVIEW_CODE.validUntil)).toBe(true);
    expect(isValidReviewCode(REVIEW_CODE.sha256, '2027-07-01')).toBe(false);
    expect(normalizeCode(' dino-review x ')).toBe('DINO-REVIEWX');
    const settings = { ...defaultAppData().settings, premium: false, devPremium: null };
    expect(Game.isPremium(settings)).toBe(false);
    expect(Game.isPremium({ ...settings, reviewUnlock: true })).toBe(true);
  });
});
