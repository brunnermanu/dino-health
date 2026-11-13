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

interface MuseumProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
}

const fmt = (n: number) => n.toLocaleString('de-CH');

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
    onToast(`🌴 ${BERRY_COST_DUPLICATES} doppelte Schätze zu einer Ruhetag-Marke kombiniert!`);
  };

  return (
    <main className="screen museum">
      <header className="museum__header">
        <h1>🏛️ Schatz-Museum</h1>
        <p className="muted">
          {found} von {shown.length} Urzeit-Schätzen ausgestellt · {Game.masteredDinos(data).length} 🏆 Meister-Dinos
        </p>
      </header>

      <section className="card">
        <h2>🧭 Sidequests von {dino.name}</h2>
        <ul className="quests">
          {quests.map(({ quest, progress, done, claimed }) => (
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
                    valueLabel={`${fmt(progress)} / ${fmt(quest.target)}`}
                  />
                )}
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
                    onToast(`🪙 +${quest.coins} Dino-Münzen für „${quest.title}“!`);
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
        <h2>♻️ Schätze kombinieren</h2>
        <p className="muted">
          Kombiniere {BERRY_COST_DUPLICATES} doppelte Schätze zu einer Ruhetag-Marke. Deine Ausstellungsstücke bleiben im Museum. Doppelte
          Schätze kannst du auch im Shop gegen Futter und Gadgets eintauschen.
        </p>
        <div className="relax-card__row">
          <span className="pill">🌴 {profile.relaxTokens} Marken</span>
          <span className="pill">♻️ {duplicates} doppelt</span>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={duplicates < BERRY_COST_DUPLICATES} onClick={exchange}>
            Kombinieren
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
              {speciesInfo(species).label}-Sammlung{' '}
              <span className="muted">
                {progress.found}/{progress.total} {progress.complete && '✓'}
              </span>
            </h2>
            {!current && <p className="muted">🏆 Welt deines Meister-Dinos.</p>}
            {expeditionsFor(species).map((exp) => (
              <div key={exp.id} className="collection__group">
                <span className="collection__label">
                  {exp.emoji} {exp.name} {!premium && !isFreeExpedition(exp) && <Lock />}
                </span>
                <div className="vitrines">
                  {exp.treasures.map((t) => {
                    const count = profile.treasures[t.id] ?? 0;
                    return (
                      <figure key={t.id} className={`vitrine vitrine--${t.rarity} ${count ? '' : 'vitrine--locked'}`}>
                        <div className="vitrine__glass">
                          <TreasureIcon treasure={t} locked={!count} />
                          {count > 1 && <span className="vitrine__count">×{count}</span>}
                        </div>
                        <figcaption>
                          <strong>{count ? t.name : '???'}</strong>
                          <span className={`rarity rarity--${t.rarity}`}>{RARITY_LABEL[t.rarity]}</span>
                          {count > 0 && <span className="vitrine__desc">{t.description}</span>}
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
