import { useState } from 'react';
import { AccessoryPreview } from '../components/dino/Accessories';
import { DinoSprite } from '../components/dino/DinoSprite';
import { RelaxButton } from '../components/RelaxButton';
import { Lock, usePaywall } from '../components/ui/Paywall';
import { SHOP_ITEMS, type Price, type ShopCategory, type ShopItem } from '../domain/catalog/shop';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import { speciesInfo } from '../domain/species';
import type { AppData } from '../domain/types';
import type { AppActions } from '../state/useAppStore';

interface ShopProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
}

const TABS: { id: ShopCategory; label: string }[] = [
  { id: 'accessory', label: '🎩 Gadgets' },
  { id: 'skin', label: '🎨 Skins' },
  { id: 'food', label: '🥗 Futter' },
  { id: 'relax', label: '🌴 Ruhetage' },
];

export const priceLabel = (price: Price) =>
  [price.coins && `🪙 ${price.coins}`, price.gems && `💎 ${price.gems}`, price.duplicates && `♻️ ${price.duplicates} doppelte`].filter(Boolean).join(' + ');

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
    onToast(result.ok ? `🛍️ ${item.name} ${item.category === 'food' ? 'in den Vorrat gelegt' : 'gekauft'}!` : result.reason);
  };

  const isWorn = (item: ShopItem) =>
    item.category === 'accessory' ? dino.equipped[item.slot] === item.id : item.category === 'skin' && dino.equipped.skin === item.id;

  return (
    <main className="screen shop">
      <header className="shop__header">
        <div>
          <h1>🛍️ Dino-Shop</h1>
          <p className="muted">Bezahle mit Münzen, Edelsteinen oder tausche doppelte Schätze ein.</p>
        </div>
        <div className="shop__wallet">
          <span className="badge badge--coins">🪙 {balance.toLocaleString('de-CH')}</span>
          <span className="badge badge--gems">💎 {profile.gems}</span>
          <span className="badge">♻️ {Game.duplicateCount(profile)}</span>
        </div>
      </header>

      <section className="card dressing-room">
        <div className="dressing-room__art">
          <DinoSprite species={dino.species} stage={adult ? 'adult' : Dino.stageOf(dino)} mood="happy" equipped={adult ? dino.equipped : {}} showEffects={false} />
        </div>
        <p className="muted">
          {adult ? `So sieht ${dino.name} gerade aus.` : `Gadgets & Skins kann ${dino.name} erst als ausgewachsener Dino tragen – shoppen geht schon jetzt!`}
        </p>
      </section>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tabs__tab ${tab === t.id ? 'tabs__tab--active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'relax' && (
        <section className="card relax-card">
          <p>
            🌴 Du hast <strong>{profile.relaxTokens}</strong> Ruhetag-Marke{profile.relaxTokens === 1 ? '' : 'n'}. Pro Woche kannst du dir bis zu 2 Marken
            mit Schritt-Meilensteinen (12.000 Schritte an einem Tag) verdienen. Ein Ruhetag gilt bis zum nächsten Morgen um 06:00 Uhr.
          </p>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}
      {tab === 'food' && (
        <p className="muted shop__hint">Snacks landen im Vorrat. Füttern kannst du sie auf dem Dino-Screen – sie füllen Energie und Gesundheit auf.</p>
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
              {item.species && <span className="pill pill--small">{forOther ? `🏆 Für ${speciesInfo(item.species).label}` : `Nur für ${speciesInfo(item.species).label}`}</span>}
              {stock > 0 && <span className="pill pill--small">Im Vorrat: {stock}</span>}
              {owned ? (
                <button
                  type="button"
                  className={`btn btn--small ${isWorn(item) ? '' : 'btn--primary'}`}
                  disabled={forOther || !adult}
                  title={forOther ? 'Im Gehege beim Meister-Dino anziehen' : undefined}
                  onClick={() => actions.toggleEquip(item.id)}
                >
                  {forOther ? 'Im Gehege anziehen' : isWorn(item) ? 'Ablegen' : 'Anlegen'}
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
