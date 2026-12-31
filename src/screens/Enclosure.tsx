import { useState } from 'react';
import { DinoSprite } from '../components/dino/DinoSprite';
import { AccessoryPreview } from '../components/dino/Accessories';
import { Lock, usePaywall } from '../components/ui/Paywall';
import { fitsSpecies, isAccessory, isSkin, SHOP_ITEMS } from '../domain/catalog/shop';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import { MASTER_BONUS, MYSTERY } from '../domain/rules';
import { STAGE_LABELS, STARTER_SPECIES, speciesInfo } from '../domain/species';
import type { AppData, DinoState, Species } from '../domain/types';
import type { AppActions } from '../state/useAppStore';
import { fmt, t } from '../i18n';

interface EnclosureProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
  /** After a new egg / switch the app jumps to the dino screen. */
  onDone: () => void;
}

type Hatching = { species: Species; mystery: boolean };

/**
 * "Gehege": tile grid of all dinos. Tap a tile to make it the active dino of
 * the day; master dinos (🏆) only open their wardrobe.
 */
export function Enclosure({ data, actions, onToast, onDone }: EnclosureProps) {
  const paywall = usePaywall();
  const [hatching, setHatching] = useState<Hatching | null>(null);
  const [wardrobe, setWardrobe] = useState<string | null>(null);
  const [confirmSwitch, setConfirmSwitch] = useState<DinoState | null>(null);
  const { dino, profile } = data;
  const premium = Game.isPremium(data.settings);
  const choosing = !dino || dino.mastered;
  const others = profile.roster;

  const openNewEgg = (species: Species) => {
    const check = Game.canHatch(data, species);
    if (check.ok) setHatching({ species, mystery: false });
    else if (!Game.canHatchSpecies(data, species)) paywall('species');
    else onToast(check.reason);
  };

  const openMystery = () => {
    if (!Game.canOpenMysteryEgg(data)) return paywall('mystery');
    const species = actions.revealMysterySpecies();
    if (species) setHatching({ species, mystery: true });
  };

  const tapDino = (d: DinoState) => {
    if (d.mastered) {
      if (!premium) return paywall('wardrobe');
      return setWardrobe(d.id);
    }
    setConfirmSwitch(d);
  };

  // Starter species that can get a new egg: none of that species is still playing.
  const eggSpecies = STARTER_SPECIES.filter((s) => !Game.allDinos(data).some((d) => d.species === s.id && !d.mastered));
  const wardrobeDino = wardrobe ? profile.roster.find((d) => d.id === wardrobe) ?? (dino?.id === wardrobe ? dino : undefined) : undefined;

  return (
    <main className="screen enclosure">
      <header>
        <h1>{t('enclosure.title')}</h1>
        <p className="muted">
          {choosing ? t('enclosure.introChoose') : t('enclosure.intro')}
        </p>
      </header>

      <div className="dino-grid">
        {dino && (
          <DinoTile
            dino={dino}
            badge={dino.mastered ? t('enclosure.badge.master') : t('enclosure.badge.active')}
            className={dino.mastered ? 'dino-tile--master' : 'dino-tile--active'}
            onClick={() => (dino.mastered ? tapDino(dino) : onDone())}
          />
        )}
        {others.map((d) => (
          <DinoTile
            key={d.id}
            dino={d}
            badge={
              d.mastered
                ? t('enclosure.badge.master')
                : d.expedition?.status === 'active'
                  ? t('enclosure.badge.expeditionPaused')
                  : t('enclosure.badge.paused')
            }
            className={d.mastered ? 'dino-tile--master' : ''}
            locked={d.mastered && !premium}
            onClick={() => tapDino(d)}
          />
        ))}

        {profile.mysteryEggs > 0 && (
          <button type="button" className="dino-tile dino-tile--mystery" onClick={openMystery}>
            <div className="dino-tile__art dino-tile__art--egg" aria-hidden>
              <MysteryEgg />
            </div>
            <strong>{t('enclosure.mysteryEgg')}{profile.mysteryEggs > 1 ? ` ×${profile.mysteryEggs}` : ''}</strong>
            <span className="muted">{t('enclosure.mysteryHint')}</span>
            {!Game.canOpenMysteryEgg(data) && <Lock />}
          </button>
        )}

        {eggSpecies.map((s) => {
          const allowed = Game.canHatchSpecies(data, s.id);
          return (
            <button key={s.id} type="button" className="dino-tile dino-tile--egg" onClick={() => openNewEgg(s.id)}>
              <div className="dino-tile__art dino-tile__art--egg" aria-hidden>
                <DinoSprite species={s.id} stage="egg" mood="normal" showEffects={false} />
              </div>
              <strong>{t('enclosure.newEgg', { species: s.label })}</strong>
              <span className="muted">{s.tagline}</span>
              {!allowed && <Lock />}
            </button>
          );
        })}
      </div>

      <p className="muted enclosure__hint">
        {t('enclosure.hint', { steps: MYSTERY.stepsPerEgg, total: Game.totalSteps(data) })}
      </p>

      {hatching && (
        <HatchModal
          hatching={hatching}
          onCancel={() => setHatching(null)}
          onHatch={(name) => {
            actions.hatchDino(hatching.species, name, hatching.mystery);
            setHatching(null);
            onToast(t('enclosure.welcome', { name }));
            onDone();
          }}
        />
      )}
      {confirmSwitch && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="switch-title">
          <div className="modal">
            <div className="evolution__sprite">
              <DinoSprite species={confirmSwitch.species} stage={Dino.stageOf(confirmSwitch)} mood="happy" activity="celebrate" equipped={confirmSwitch.equipped} />
            </div>
            <h2 id="switch-title">{t('enclosure.switch.title', { name: confirmSwitch.name })}</h2>
            <p className="muted">
              {dino && !dino.mastered ? `${t('enclosure.switch.pause', { name: dino.name })} ` : ''}
              {t('enclosure.switch.body', { name: confirmSwitch.name })}
            </p>
            <div className="potential__actions">
              <button
                type="button"
                className="btn btn--primary btn--big"
                onClick={() => {
                  actions.switchDino(confirmSwitch.id);
                  onToast(t('enclosure.switch.toast', { name: confirmSwitch.name }));
                  setConfirmSwitch(null);
                  onDone();
                }}
              >
                {t('enclosure.switch.confirm')}
              </button>
              <button type="button" className="btn btn--big" onClick={() => setConfirmSwitch(null)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
      {wardrobeDino && <WardrobeModal data={data} dino={wardrobeDino} actions={actions} onClose={() => setWardrobe(null)} />}
    </main>
  );
}

function DinoTile({ dino, badge, className = '', locked = false, onClick }: { dino: DinoState; badge: string; className?: string; locked?: boolean; onClick: () => void }) {
  const stage = Dino.stageOf(dino);
  return (
    <button type="button" className={`dino-tile ${className}`} onClick={onClick}>
      {dino.mastered && (
        <span className="dino-tile__trophy" aria-label={t('enclosure.completed')}>
          🏆
        </span>
      )}
      <div className="dino-tile__art" aria-hidden>
        <DinoSprite species={dino.species} stage={stage} mood={dino.mastered ? 'happy' : 'normal'} equipped={dino.equipped} showEffects={false} hatchProgress={0.5} />
      </div>
      <strong>{dino.name}</strong>
      <span className="muted">
        {speciesInfo(dino.species).label} · {STAGE_LABELS[stage]}
      </span>
      <span className="pill pill--small">{badge}</span>
      {locked && <Lock />}
    </button>
  );
}

function MysteryEgg() {
  return (
    <svg viewBox="0 0 200 200" className="mystery-egg">
      <g stroke="#2b2836" strokeWidth={3} strokeLinejoin="round">
        <ellipse cx={100} cy={190} rx={38} ry={6} fill="rgba(0,0,0,0.12)" stroke="none" />
        <path d="M 100 70 C 128 70 142 120 142 148 C 142 172 124 188 100 188 C 76 188 58 172 58 148 C 58 120 72 70 100 70 Z" fill="#6b4fd6" />
        <g fill="#ffd34d" stroke="none">
          <circle cx={84} cy={118} r={5} />
          <circle cx={116} cy={140} r={6} />
          <circle cx={92} cy={162} r={4} />
          <circle cx={118} cy={100} r={3.5} />
        </g>
        <text x={100} y={150} textAnchor="middle" fontSize={34} fontWeight={900} fill="#fff" stroke="none">
          ?
        </text>
      </g>
    </svg>
  );
}

function HatchModal({ hatching, onHatch, onCancel }: { hatching: Hatching; onHatch: (name: string) => void; onCancel: () => void }) {
  const info = speciesInfo(hatching.species);
  const [name, setName] = useState('');
  const finalName = name.trim() || info.suggestedName;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="hatch-title">
      <div className="modal hatch">
        {hatching.mystery && <span className="pill pill--gold">{t('enclosure.hatch.surprise')}</span>}
        <div className="evolution__sprite">
          <DinoSprite species={hatching.species} stage={hatching.mystery ? 'adult' : 'egg'} mood="happy" activity={hatching.mystery ? 'celebrate' : 'idle'} />
        </div>
        <h2 id="hatch-title">{hatching.mystery ? t('enclosure.hatch.mysteryTitle', { species: info.label }) : t('enclosure.hatch.eggTitle', { species: info.label })}</h2>
        <p className="muted">
          {info.tagline} – {info.description}
        </p>
        <label className="field">
          <span>{t('common.nameQuestion')}</span>
          <input type="text" value={name} maxLength={20} placeholder={info.suggestedName} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="potential__actions">
          <button type="button" className="btn btn--primary btn--big" onClick={() => onHatch(finalName)}>
            {t('common.hatchEgg', { name: finalName })}
          </button>
          <button type="button" className="btn btn--big" onClick={onCancel}>
            {t('common.later')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Wardrobe of a master dino: put on owned skins & gadgets – visible in the dino world and on expeditions. */
function WardrobeModal({ data, dino, actions, onClose }: { data: AppData; dino: DinoState; actions: AppActions; onClose: () => void }) {
  const items = SHOP_ITEMS.filter(
    (i) => (isAccessory(i) || isSkin(i)) && data.profile.owned.includes(i.id) && fitsSpecies(i, dino.species) && Game.canUseItem(data, i),
  );
  const worn = (id: string) => Object.values(dino.equipped).includes(id);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wardrobe-title" onClick={onClose}>
      <div className="modal wardrobe" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" aria-label={t('common.close')} onClick={onClose}>
          ✕
        </button>
        <span className="pill pill--gold">{t('enclosure.wardrobe.pill')}</span>
        <div className="evolution__sprite">
          <DinoSprite species={dino.species} stage="adult" mood="happy" equipped={dino.equipped} showEffects={false} />
        </div>
        <h2 id="wardrobe-title">{t('enclosure.wardrobe.title', { name: dino.name })}</h2>
        {items.length === 0 ? (
          <p className="muted">{t('enclosure.wardrobe.empty')}</p>
        ) : (
          <div className="wardrobe__grid">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`wardrobe__item ${worn(item.id) ? 'wardrobe__item--worn' : ''}`}
                onClick={() => actions.toggleEquip(item.id, dino.id)}
                aria-pressed={worn(item.id)}
              >
                <span className="wardrobe__preview">
                  {isAccessory(item) ? (
                    <AccessoryPreview item={item} />
                  ) : (
                    <DinoSprite species={dino.species} stage="adult" mood="happy" equipped={{ skin: item.id }} showEffects={false} />
                  )}
                </span>
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        )}
        <button type="button" className="btn btn--primary btn--big" onClick={onClose}>
          {t('enclosure.wardrobe.done')}
        </button>
      </div>
    </div>
  );
}

/** 100 % reached: big bonus, trophy, the dino retires to the background. */
export function MasteryModal({ dino, mysteryEgg, onClaim }: { dino: DinoState; mysteryEgg: boolean; onClaim: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="mastery-title">
      <div className="modal potential">
        <div className="confetti" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.15}s` }} />
          ))}
        </div>
        <span className="pill pill--gold">{t('enclosure.mastery.pill')}</span>
        <div className="evolution__sprite">
          <DinoSprite species={dino.species} stage="adult" mood="happy" activity="celebrate" equipped={dino.equipped} />
        </div>
        <h2 id="mastery-title">{t('enclosure.mastery.title', { name: dino.name })}</h2>
        <p className="muted">{t('enclosure.mastery.text', { name: dino.name })}</p>
        <div className="mastery__bonus">
          <span>🪙 +{fmt(MASTER_BONUS.coins)}</span>
          <span>💎 +{fmt(MASTER_BONUS.gems)}</span>
          {mysteryEgg && <span>{t('enclosure.mastery.egg')}</span>}
        </div>
        <button type="button" className="btn btn--primary btn--big" onClick={onClaim} autoFocus>
          {t('enclosure.mastery.claim')}
        </button>
      </div>
    </div>
  );
}
