import type { DinoState } from '../../domain/types';
import { DinoSprite } from '../dino/DinoSprite';

interface PotentialModalProps {
  dino: DinoState;
  onNewGeneration: () => void;
  onKeep: () => void;
}

/** Asked once when the dino has done everything – the user decides, nothing is forced. */
export function PotentialModal({ dino, onNewGeneration, onKeep }: PotentialModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="potential-title">
      <div className="modal potential">
        <span className="pill">🌟 Volles Potenzial erreicht</span>
        <div className="evolution__sprite">
          <DinoSprite species={dino.species} stage="adult" mood="happy" activity="celebrate" equipped={dino.equipped} />
        </div>
        <h2 id="potential-title">{dino.name} hat alles erlebt!</h2>
        <p className="muted">
          Alle Sidequests sind erledigt und die Schatz-Sammlung ist komplett – {dino.name} hat sein volles Potenzial
          ausgeschöpft. Du kannst eine neue Generation mit einem neuen Ei beginnen: Museum, Münzen und Accessoires bleiben,
          und {dino.name} streift weiter in der Ferne umher.
        </p>
        <p className="muted">Oder {dino.name} lebt einfach weiter wie bisher – ohne neue Sidequests. Du kannst später im Museum neu starten.</p>
        <div className="potential__actions">
          <button type="button" className="btn btn--primary btn--big" onClick={onNewGeneration}>
            🥚 Neues Ei wählen
          </button>
          <button type="button" className="btn btn--big" onClick={onKeep}>
            💚 {dino.name} weiterleben lassen
          </button>
        </div>
      </div>
    </div>
  );
}
