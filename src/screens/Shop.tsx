import { useState } from 'react';
import { AccessoryPreview } from '../components/dino/Accessories';
import { DinoSprite } from '../components/dino/DinoSprite';
import { RelaxButton } from '../components/RelaxButton';
import { Lock, usePaywall } from '../components/ui/Paywall';
import { categoryLabel, SHOP_ITEMS, type Price, type ShopCategory, type ShopItem } from '../domain/catalog/shop';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import { RELAX } from '../domain/rules';
import { speciesInfo } from '../domain/species';
import type { AppData } from '../domain/types';
import { fmt, t } from '../i18n';
import type { AppActions } from '../state/useAppStore';

interface ShopProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
}

const TABS: ShopCategory[] = ['accessory', 'skin', 'food', 'relax'];

export const priceLabel = (price: Price) =>
  [
    price.coins && `🪙 ${fmt(price.coins)}`,
    price.gems && `💎 ${fmt(price.gems)}`,
    price.duplicates && t('shop.price.duplicates', { count: price.duplicates }),
  ]
    .filter(Boolean)
    .join(' + ');

/**
 * Shop & inventory. Only items for the active dino's species or for species
 * that were already completed (master dinos) are visible. Pay with coins,
 * gems, or by trading in duplicate treasures.
 */
export function Shop({ data, actions, onToast }: ShopProps) {
  const [tab, setTab] = useState<ShopCategory>('accessory');
  const paywall = usePaywall();
  const { dino, profile } = data;
  if (!dino) return null;

  const balance = Game.coinBalance(data);
  const adult = Dino.isAdult(dino);
  const visible = SHOP_ITEMS.filter((i) => i.category === tab && Game.isItemVisible(data, i) && (!i.lootOnly || profile.owned.includes(i.id)));
  // Items for the active species first.
  const items = visible.sort((a, b) => Number(b.species === dino.species) - Number(a.species === dino.species));

  const buy = (item: ShopItem, priceIndex: number) => {
    if (!Game.canUseItem(data, item)) return paywall(item.category === 'relax' ? 'rest' : 'wardrobe');
    const result = actions.buyItem(item.id, priceIndex);
    onToast(result.ok ? t(item.category === 'food' ? 'shop.toast.stocked' : 'shop.toast.bought', { name: item.name }) : result.reason);
  };

  const isWorn = (item: ShopItem) =>
    item.category === 'accessory' ? dino.equipped[item.slot] === item.id : item.category === 'skin' && dino.equipped.skin === item.id;

  return (
    <main className="screen shop">
      <header className="shop__header">
        <div>
          <h1>{t('shop.title')}</h1>
          <p className="muted">{t('shop.subtitle')}</p>
        </div>
        <div className="shop__wallet">
          <span className="badge badge--coins">🪙 {fmt(balance)}</span>
          <span className="badge badge--gems">💎 {fmt(profile.gems)}</span>
          <span className="badge">♻️ {fmt(Game.duplicateCount(profile))}</span>
        </div>
      </header>

      <section className="card dressing-room">
        <div className="dressing-room__art">
          <DinoSprite species={dino.species} stage={adult ? 'adult' : Dino.stageOf(dino)} mood="happy" equipped={adult ? dino.equipped : {}} showEffects={false} />
        </div>
        <p className="muted">
          {t(adult ? 'shop.dressing.adult' : 'shop.dressing.young', { name: dino.name })}
        </p>
      </section>

      <div className="tabs" role="tablist">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tabs__tab ${tab === id ? 'tabs__tab--active' : ''}`} onClick={() => setTab(id)}>
            {categoryLabel(id)}
          </button>
        ))}
      </div>

      {tab === 'relax' && (
        <section className="card relax-card">
          <p>
            <strong>{t('shop.relax.tokens', { count: profile.relaxTokens })}</strong>{' '}
            {t('shop.relax.info', { max: RELAX.maxEarnedPerWeek, steps: Dino.restMilestone(dino.today) })}
          </p>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}
      {tab === 'food' && (
        <p className="muted shop__hint">{t('shop.foodHint')}</p>
      )}

      <div className="shop-grid">
        {items.map((item) => {
          const owned = (item.category === 'accessory' || item.category === 'skin') && profile.owned.includes(item.id);
          const unlocked = Game.canUseItem(data, item);
          const forOther = !!item.species && item.species !== dino.species;
          const stock = item.category === 'food' ? (profile.inventory[item.id] ?? 0) : 0;
          return (
            <article key={item.id} className={`shop-item ${isWorn(item) ? 'shop-item--worn' : ''} ${unlocked ? '' : 'shop-item--locked'}`}>
              {!unlocked && <Lock />}
              <div className="shop-item__preview">
                {item.category === 'accessory' && <AccessoryPreview item={item} />}
                {item.category === 'skin' && <DinoSprite species={item.species} stage="adult" mood="happy" equipped={{ skin: item.id }} showEffects={false} />}
                {item.category === 'food' && <span className="shop-item__ticket">{item.emoji}</span>}
                {item.category === 'relax' && <span className="shop-item__ticket">🎟️</span>}
              </div>
              <strong>{item.name}</strong>
              <span className="muted shop-item__desc">{item.description}</span>
              {item.species && <span className="pill pill--small">{t(forOther ? 'shop.forSpecies' : 'shop.onlySpecies', { species: speciesInfo(item.species).label })}</span>}
              {stock > 0 && <span className="pill pill--small">{t('shop.stock', { count: stock })}</span>}
              {owned ? (
                <button
                  type="button"
                  className={`btn btn--small ${isWorn(item) ? '' : 'btn--primary'}`}
                  disabled={forOther || !adult}
                  title={forOther ? t('shop.equipInEnclosureHint') : undefined}
                  onClick={() => actions.toggleEquip(item.id)}
                >
                  {t(forOther ? 'shop.equipInEnclosure' : isWorn(item) ? 'shop.unequip' : 'shop.equip')}
                </button>
              ) : item.lootOnly ? null : (
                <div className="shop-item__prices">
                  {item.prices.map((price, i) => (
                    <button
                      key={i}
                      type="button"
                      className="btn btn--small btn--coins"
                      disabled={unlocked && !Game.canAfford(data, price)}
                      onClick={() => buy(item, i)}
                    >
                      {priceLabel(price)}
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
