import { useState } from 'react';
import { AccessoryPreview } from '../components/dino/Accessories';
import { DinoSprite } from '../components/dino/DinoSprite';
import { RelaxButton } from '../components/RelaxButton';
import { SHOP_ITEMS, type ShopCategory, type ShopItem } from '../domain/catalog/shop';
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
  { id: 'accessory', label: '🎩 Accessoires' },
  { id: 'skin', label: '🎨 Skins' },
  { id: 'relax', label: '🌴 Relax' },
];

export function Shop({ data, actions, onToast }: ShopProps) {
  const [tab, setTab] = useState<ShopCategory>('accessory');
  const { dino, profile } = data;
  if (!dino) return null;

  const balance = Game.coinBalance(data);
  const stage = Dino.stageOf(dino);
  const canWear = stage !== 'egg' && stage !== 'cracked';
  // Current species' skins first.
  const items = SHOP_ITEMS.filter((i) => i.category === tab).sort(
    (a, b) => Number(b.category === 'skin' && b.species === dino.species) - Number(a.category === 'skin' && a.species === dino.species),
  );

  const buy = (item: ShopItem) => {
    const result = actions.buyItem(item.id);
    onToast(result.ok ? `🛍️ ${item.name} gekauft!` : result.reason);
  };

  const isWorn = (item: ShopItem) =>
    item.category === 'accessory' ? dino.equipped[item.slot] === item.id : item.category === 'skin' && dino.equipped.skin === item.id;

  return (
    <main className="screen shop">
      <header className="shop__header">
        <div>
          <h1>🛍️ Dino-Shop</h1>
          <p className="muted">Münzen verdienst du mit Schritten, Zielen, Expeditionen und Sidequests.</p>
        </div>
        <span className="badge badge--coins">🪙 {balance.toLocaleString('de-CH')}</span>
      </header>

      <section className="card dressing-room">
        <div className="dressing-room__art">
          <DinoSprite species={dino.species} stage={canWear ? stage : 'adult'} mood="happy" equipped={dino.equipped} showEffects={false} />
        </div>
        <p className="muted">
          {canWear ? `So sieht ${dino.name} gerade aus.` : `Anziehen kann sich ${dino.name} erst nach dem Schlüpfen – shoppen geht schon jetzt!`}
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
            🫐 Du hast <strong>{profile.relaxTokens}</strong> Relax-Day{profile.relaxTokens === 1 ? '' : 's'}. An einem Relax-Day darfst du unter dem Ziel bleiben – {dino.name} macht Wellness statt traurig zu werden.
          </p>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}

      <div className="shop-grid">
        {items.map((item) => {
          const owned = item.category !== 'relax' && profile.owned.includes(item.id);
          const otherSpecies = item.category === 'skin' && item.species !== dino.species;
          return (
            <article key={item.id} className={`shop-item ${isWorn(item) ? 'shop-item--worn' : ''}`}>
              <div className="shop-item__preview">
                {item.category === 'accessory' && <AccessoryPreview item={item} />}
                {item.category === 'skin' && <DinoSprite species={item.species} stage="adult" mood="happy" equipped={{ skin: item.id }} showEffects={false} />}
                {item.category === 'relax' && <span className="shop-item__ticket">🎟️</span>}
              </div>
              <strong>{item.name}</strong>
              <span className="muted shop-item__desc">{item.description}</span>
              {item.category === 'skin' && otherSpecies && <span className="pill pill--small">Nur für {speciesInfo(item.species).label}</span>}
              {owned ? (
                <button
                  type="button"
                  className={`btn btn--small ${isWorn(item) ? '' : 'btn--primary'}`}
                  disabled={otherSpecies || !canWear}
                  onClick={() => actions.toggleEquip(item.id)}
                >
                  {isWorn(item) ? 'Ablegen' : 'Anlegen'}
                </button>
              ) : (
                <button type="button" className="btn btn--small btn--coins" disabled={balance < item.price} onClick={() => buy(item)}>
                  🪙 {item.price}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
