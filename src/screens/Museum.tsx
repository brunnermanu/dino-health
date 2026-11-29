import { RelaxButton } from '../components/RelaxButton';
import { TreasureIcon } from '../components/TreasureIcon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { expeditionsFor, isFreeExpedition, RARITY_LABEL, treasuresFor } from '../domain/catalog/expeditions';
import { Lock } from '../components/ui/Paywall';
import { BERRY_COST_DUPLICATES } from '../domain/catalog/shop';
import * as Game from '../domain/game';
import { SPECIES, speciesInfo } from '../domain/species';
import type { AppData, Species } from '../domain/types';
import type { AppActions } from '../state/useAppStore';
import { fmt, t } from '../i18n';

interface MuseumProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
}


export function Museum({ data, actions, onToast }: MuseumProps) {
  const { dino, profile } = data;
  if (!dino) return null;

  const duplicates = Game.duplicateCount(profile);
  const quests = Game.questViews(dino);
  const premium = Game.isPremium(data.settings);
  // Only the active dino's world and worlds of master dinos are visible.
  const visible = Game.visibleSpecies(data);
  const order: Species[] = [dino.species, ...SPECIES.map((s) => s.id).filter((id) => id !== dino.species && visible.has(id))];
  const shown = order.flatMap((s) => treasuresFor(s));
  const found = shown.filter((t) => profile.treasures[t.id]).length;

  const exchange = () => {
    actions.exchangeBerry();
    onToast(t('museum.combined', { count: BERRY_COST_DUPLICATES }));
  };

  return (
    <main className="screen museum">
      <header className="museum__header">
        <h1>{t('museum.title')}</h1>
        <p className="muted">{t('museum.summary', { found, total: shown.length, masters: Game.masteredDinos(data).length })}</p>
      </header>

      <section className="card">
        <h2>{t('museum.quests', { name: dino.name })}</h2>
        <ul className="quests">
          {quests.map(({ quest, progress, value, done, claimed }) => (
            <li key={quest.id} className={`quest ${claimed ? 'quest--claimed' : ''}`}>
              <span className="quest__emoji" aria-hidden>{quest.emoji}</span>
              <div className="quest__body">
                <strong>{quest.title}</strong>
                <span className="muted">{quest.description}</span>
                {!claimed && (
                  <ProgressBar
                    tone="xp"
                    icon=""
                    label=""
                    value={progress}
                    max={quest.target}
                    valueLabel={quest.milestone ? (done ? t('museum.milestoneDone') : t('museum.milestoneOpen')) : `${fmt(progress)} / ${fmt(quest.target)}`}
                  />
                )}
                {/* Single-day challenge: no partial progress, just the best day as a hint. */}
                {!claimed && quest.milestone && !done && value > 0 && <span className="bar__note">{t('museum.bestDay', { steps: value })}</span>}
              </div>
              {claimed ? (
                <span className="quest__done">✓</span>
              ) : (
                <button
                  type="button"
                  className="btn btn--small btn--primary"
                  disabled={!done}
                  onClick={() => {
                    actions.claimQuest(quest.id);
                    onToast(t('museum.questReward', { coins: quest.coins, title: quest.title }));
                  }}
                >
                  🪙 {quest.coins}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card relax-card">
        <h2>{t('museum.combine.title')}</h2>
        <p className="muted">{t('museum.combine.text', { count: BERRY_COST_DUPLICATES })}</p>
        <div className="relax-card__row">
          <span className="pill">{t('museum.combine.tokens', { count: profile.relaxTokens })}</span>
          <span className="pill">{t('museum.combine.duplicates', { count: duplicates })}</span>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={duplicates < BERRY_COST_DUPLICATES} onClick={exchange}>
            {t('museum.combine.button')}
          </button>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </div>
      </section>

      {order.map((species) => {
        const progress = Game.collectionProgress(data, species);
        const current = species === dino.species;
        return (
          <section key={species} className={`card collection ${current ? 'collection--current' : ''}`}>
            <h2>
              {t('museum.collection', { species: speciesInfo(species).label })}{' '}
              <span className="muted">
                {progress.found}/{progress.total} {progress.complete && '✓'}
              </span>
            </h2>
            {!current && <p className="muted">{t('museum.masterWorld')}</p>}
            {expeditionsFor(species).map((exp) => (
              <div key={exp.id} className="collection__group">
                <span className="collection__label">
                  {exp.emoji} {exp.name} {!premium && !isFreeExpedition(exp) && <Lock />}
                </span>
                <div className="vitrines">
                  {exp.treasures.map((tr) => {
                    const count = profile.treasures[tr.id] ?? 0;
                    return (
                      <figure key={tr.id} className={`vitrine vitrine--${tr.rarity} ${count ? '' : 'vitrine--locked'}`}>
                        <div className="vitrine__glass">
                          <TreasureIcon treasure={tr} locked={!count} />
                          {count > 1 && <span className="vitrine__count">×{count}</span>}
                        </div>
                        <figcaption>
                          <strong>{count ? tr.name : '???'}</strong>
                          <span className={`rarity rarity--${tr.rarity}`}>{RARITY_LABEL[tr.rarity]}</span>
                          {count > 0 && <span className="vitrine__desc">{tr.description}</span>}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        );
      })}

    </main>
  );
}
