import { describe, expect, it } from 'vitest';
import { treasuresFor } from './catalog/expeditions';
import { questsFor } from './catalog/quests';
import { addSimulatedSteps, createDino, evaluateDinoHealth, moodOf, rollover } from './dino';
import * as Game from './game';
import { defaultAppData } from '../persistence/storage';
import type { AppData } from './types';

const DAY = '2026-11-09';
const morning = new Date(2026, 10, 9, 8, 0);

function adultApp(): AppData {
  const dino = { ...addSimulatedSteps(createDino('trex', 'Rexi', DAY), 0), settledSteps: 20_000, xp: 2_000 };
  return { ...defaultAppData(), dino };
}

describe('relax day (evaluateDinoHealth)', () => {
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

  it('keeps the dino relaxed instead of sick during the relax day', () => {
    let app = Game.dev.addRelaxToken({ ...defaultAppData(), dino: { ...createDino('trex', 'Rexi', DAY), health: 10 } });
    expect(moodOf(app.dino!)).toBe('sick');
    app = Game.activateRelaxDay(app);
    expect(app.profile.relaxTokens).toBe(0);
    expect(moodOf(app.dino!)).toBe('relaxed');
    // Settling the relax day counts it for quests.
    expect(rollover(app.dino!, '2026-11-10').stats.relaxDays).toBe(1);
  });
});

describe('coins', () => {
  it('earns coins for steps and moves them to the wallet at day change', () => {
    let app: AppData = { ...defaultAppData(), dino: addSimulatedSteps(createDino('trex', 'Rexi', DAY), 10_000) };
    expect(Game.coinBalance(app)).toBe(30); // 20 step coins + 10 goal bonus
    app = Game.syncDay(app, '2026-11-10');
    expect(app.profile.coins).toBe(30);
    expect(app.dino!.pendingCoins).toBe(0);
  });

  it('buys items only with enough coins', () => {
    const poor = Game.buyItem(adultApp(), 'acc-sunglasses');
    expect(poor.ok).toBe(false);
    const rich = Game.buyItem(Game.dev.addCoins(adultApp(), 500), 'acc-sunglasses');
    expect(rich.ok).toBe(true);
    if (!rich.ok) return;
    expect(rich.data.profile.coins).toBe(380);
    const worn = Game.toggleEquip(rich.data, 'acc-sunglasses');
    expect(worn.dino!.equipped.face).toBe('acc-sunglasses');
  });
});

describe('expeditions & museum', () => {
  it('only adults go on expeditions, only in the morning', () => {
    const egg: AppData = { ...defaultAppData(), dino: createDino('trex', 'Rexi', DAY) };
    expect(Game.canStartExpedition(egg, morning).ok).toBe(false);
    expect(Game.canStartExpedition(adultApp(), morning).ok).toBe(true);
    expect(Game.canStartExpedition(adultApp(), new Date(2026, 10, 9, 15, 0)).ok).toBe(false);
  });

  it('brings home a new treasure and coins on success', () => {
    let app = Game.startExpedition(adultApp(), 'trex-cave', morning);
    expect(Game.claimExpedition(app).treasure).toBeNull(); // not enough steps yet
    app = Game.dev.finishExpedition(app);
    const result = Game.claimExpedition(app, () => 0);
    expect(result.treasure?.id).toBe('glow-crystal');
    expect(result.data.profile.treasures['glow-crystal']).toBe(1);
    expect(result.data.dino!.stats.expeditions).toBe(1);
    expect(Game.canStartExpedition(result.data, morning).ok).toBe(false);
  });

  it('hands out an earned but unclaimed reward at day change, fails otherwise', () => {
    const success = Game.syncDay(Game.dev.finishExpedition(Game.startExpedition(adultApp(), 'trex-cave', morning)), '2026-11-10');
    expect(success.profile.expedition?.status).toBe('claimed');
    const fail = Game.syncDay(Game.startExpedition(adultApp(), 'trex-cave', morning), '2026-11-10');
    expect(fail.profile.expedition?.status).toBe('failed');
  });

  it('trades 3 duplicates for a relax berry without emptying the museum', () => {
    let app = adultApp();
    app = { ...app, profile: { ...app.profile, treasures: { 'glow-crystal': 3, 'fire-opal': 2 } } };
    expect(Game.duplicateCount(app.profile)).toBe(3);
    app = Game.exchangeBerry(app);
    expect(app.profile.relaxTokens).toBe(1);
    expect(app.profile.treasures).toEqual({ 'glow-crystal': 1, 'fire-opal': 1 });
  });
});

describe('generations', () => {
  it('reaches full potential only with all quests and treasures', () => {
    let app = adultApp();
    expect(Game.potentialReached(app)).toBe(false);
    app = Game.dev.collectAll(Game.dev.completeQuests(app));
    expect(Game.potentialReached(app)).toBe(false); // rewards not collected yet
    for (const q of questsFor('trex')) app = Game.claimQuest(app, q.id);
    expect(Game.potentialReached(app)).toBe(true);
    expect(Game.collectionProgress(app.profile, 'trex')).toEqual({ found: treasuresFor('trex').length, total: 9, complete: true });
  });

  it('rebirth keeps museum, coins and accessories, retires the old dino', () => {
    let app = Game.dev.addCoins(Game.dev.collectAll(adultApp()), 300);
    const bought = Game.buyItem(app, 'acc-headband');
    if (!bought.ok) throw new Error('buy failed');
    app = Game.toggleEquip(bought.data, 'acc-headband');
    const next = Game.rebirth(app, 'brachio', 'Longi', DAY);
    expect(next.dino!.species).toBe('brachio');
    expect(next.dino!.generation).toBe(2);
    expect(next.dino!.equipped.head).toBe('acc-headband');
    expect(next.profile.ancestors).toHaveLength(1);
    expect(next.profile.ancestors[0].name).toBe('Rexi');
    expect(next.profile.treasures).toEqual(app.profile.treasures);
    expect(next.profile.coins).toBe(app.profile.coins);
  });
});

describe('morning expedition prompt', () => {
  it('asks once per day, only when an expedition is possible', () => {
    const app = adultApp();
    expect(Game.shouldPromptExpedition(app, morning)).toBe(true);
    expect(Game.shouldPromptExpedition(app, new Date(2026, 10, 9, 15, 0))).toBe(false);
    expect(Game.shouldPromptExpedition(app, new Date(2026, 10, 9, 15, 0), true)).toBe(true); // dev mode
    expect(Game.shouldPromptExpedition(Game.skipExpeditionToday(app), morning)).toBe(false);
    expect(Game.shouldPromptExpedition(Game.startExpedition(app, 'trex-mist', morning), morning)).toBe(false);
    // Next day the question comes back.
    expect(Game.shouldPromptExpedition(Game.syncDay(Game.skipExpeditionToday(app), '2026-11-10'), new Date(2026, 10, 10, 8))).toBe(true);
  });

  it('dev reset allows a second expedition on the same day', () => {
    const done = Game.claimExpedition(Game.dev.finishExpedition(Game.startExpedition(adultApp(), 'trex-cave', morning))).data;
    expect(Game.canStartExpedition(done, morning).ok).toBe(false);
    expect(Game.canStartExpedition(Game.dev.resetExpeditionDay(done), morning).ok).toBe(true);
  });
});
