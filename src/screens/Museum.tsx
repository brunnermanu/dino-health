import { DinoSprite } from '../components/dino/DinoSprite';
import { RelaxButton } from '../components/RelaxButton';
import { TreasureIcon } from '../components/TreasureIcon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { ALL_TREASURES, expeditionsFor, RARITY_LABEL } from '../domain/catalog/expeditions';
import { BERRY_COST_DUPLICATES } from '../domain/catalog/shop';
import * as Game from '../domain/game';
import { SPECIES, speciesInfo } from '../domain/species';
import type { AppData, Species } from '../domain/types';
import type { AppActions } from '../state/useAppStore';

interface MuseumProps {
  data: AppData;
  actions: AppActions;
  onToast: (message: string) => void;
  onRebirth: () => void;
}

const fmt = (n: number) => n.toLocaleString('de-CH');

export function Museum({ data, actions, onToast, onRebirth }: MuseumProps) {
  const { dino, profile } = data;
  if (!dino) return null;

  const found = ALL_TREASURES.filter((t) => profile.treasures[t.id]).length;
  const duplicates = Game.duplicateCount(profile);
  const quests = Game.questViews(dino);
  const potential = Game.potentialReached(data);
  // Current species first, then the others.
  const order: Species[] = [dino.species, ...SPECIES.map((s) => s.id).filter((id) => id !== dino.species)];

  const exchange = () => {
    actions.exchangeBerry();
    onToast(`🫐 ${BERRY_COST_DUPLICATES} doppelte Schätze gegen eine Relax-Beere getauscht!`);
  };

  return (
    <main className="screen museum">
      <header className="museum__header">
        <h1>🏛️ Schatz-Museum</h1>
        <p className="muted">
          {found} von {ALL_TREASURES.length} Urzeit-Schätzen ausgestellt · Generation {dino.generation}
        </p>
      </header>

      {potential && (
        <section className="card card--potential">
          <h2>🌟 {dino.name} hat das volle Potenzial erreicht</h2>
          <p className="muted">Alle Sidequests erledigt und die Sammlung komplett. Du kannst jederzeit eine neue Generation beginnen.</p>
          <button type="button" className="btn btn--primary" onClick={onRebirth}>
            🥚 Neue Generation starten
          </button>
        </section>
      )}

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
        <h2>🌴 Relax-Beeren</h2>
        <p className="muted">
          Tausche {BERRY_COST_DUPLICATES} doppelte Schätze gegen eine Relax-Beere. Deine Ausstellungsstücke bleiben im Museum.
        </p>
        <div className="relax-card__row">
          <span className="pill">🫐 {profile.relaxTokens} verfügbar</span>
          <span className="pill">♻️ {duplicates} doppelt</span>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={duplicates < BERRY_COST_DUPLICATES} onClick={exchange}>
            Beere eintauschen
          </button>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </div>
      </section>

      {order.map((species) => {
        const progress = Game.collectionProgress(profile, species);
        const current = species === dino.species;
        return (
          <section key={species} className={`card collection ${current ? 'collection--current' : ''}`}>
            <h2>
              {speciesInfo(species).label}-Sammlung{' '}
              <span className="muted">
                {progress.found}/{progress.total} {progress.complete && '✓'}
              </span>
            </h2>
            {!current && progress.found === 0 && (
              <p className="muted">Diese Welt erkundet nur ein {speciesInfo(species).label} – vielleicht in deiner nächsten Generation?</p>
            )}
            {expeditionsFor(species).map((exp) => (
              <div key={exp.id} className="collection__group">
                <span className="collection__label">
                  {exp.emoji} {exp.name}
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

      {profile.ancestors.length > 0 && (
        <section className="card">
          <h2>👑 Ahnengalerie</h2>
          <div className="ancestors">
            {profile.ancestors.map((a) => (
              <figure key={a.retiredAt} className="ancestor">
                <div className="ancestor__art">
                  <DinoSprite species={a.species} stage="adult" mood="happy" equipped={a.equipped} showEffects={false} />
                </div>
                <figcaption>
                  <strong>{a.name}</strong>
                  <span className="muted">
                    {speciesInfo(a.species).label} · Gen. {a.generation}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
