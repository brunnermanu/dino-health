import { expeditionsFor } from '../../domain/catalog/expeditions';
import * as Game from '../../domain/game';
import type { AppData } from '../../domain/types';
import { DinoSprite } from '../dino/DinoSprite';
import { TreasureIcon } from '../TreasureIcon';
import { Lock, usePaywall } from './Paywall';

interface ExpeditionPickerProps {
  data: AppData;
  onStart: (id: string) => void;
  onSkip: () => void;
}

const fmt = (n: number) => n.toLocaleString('de-CH');

/** Morning pop-up: "Do you want to start an expedition today?" */
export function ExpeditionPicker({ data, onStart, onSkip }: ExpeditionPickerProps) {
  const paywall = usePaywall();
  const dino = data.dino!;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div className="modal picker">
        <div className="picker__head">
          <div className="picker__dino">
            <DinoSprite species={dino.species} stage="adult" mood="happy" equipped={{ ...dino.equipped, back: 'acc-backpack' }} showEffects={false} />
          </div>
          <div>
            <span className="pill">☀️ Guten Morgen!</span>
            <h2 id="picker-title">Möchtest du eine Expedition starten?</h2>
            <p className="muted">Deine Schritte zählen über mehrere Tage, bis das Ziel erreicht ist – dann bringt {dino.name} einen Urzeit-Schatz mit.</p>
          </div>
        </div>

        <div className="picker__list">
          {expeditionsFor(dino.species).map((exp) => {
            const playable = Game.canPlayExpedition(data, exp);
            return (
              <button
                key={exp.id}
                type="button"
                className={`picker__option ${playable ? '' : 'picker__option--locked'}`}
                style={{ background: `linear-gradient(135deg, ${exp.theme[0]}, ${exp.theme[1]})` }}
                onClick={() => (playable ? onStart(exp.id) : paywall('expedition'))}
              >
                <span className="picker__emoji" aria-hidden>{exp.emoji}</span>
                <span className="picker__text">
                  <strong>
                    {exp.name} {!playable && <Lock />}
                  </strong>
                  <span>
                    👣 {fmt(exp.steps)} · 🪙 {exp.coins}
                  </span>
                </span>
                <span className="picker__loot" aria-label="Mögliche Schätze">
                  {exp.treasures.map((t) => (
                    <span key={t.id} className="picker__loot-item">
                      <TreasureIcon treasure={t} locked={!data.profile.treasures[t.id]} />
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <button type="button" className="btn btn--big" onClick={onSkip}>
          Heute ohne Expedition
        </button>
      </div>
    </div>
  );
}
