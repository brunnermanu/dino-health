import { STAGE_LABELS } from '../../domain/species';
import type { DinoState, Stage } from '../../domain/types';
import { DinoSprite } from '../dino/DinoSprite';

const MESSAGES: Record<Stage, (name: string) => string> = {
  egg: (name) => `${name} ist wieder ein Ei?!`,
  cracked: () => 'Das Ei hat einen Riss – da bewegt sich was! 🥚',
  hatchling: (name) => `${name} ist geschlüpft! 🎉`,
  toddler: (name) => `${name} macht die ersten eigenen Schritte! 🐾`,
  teen: (name) => `${name} ist jetzt ein Teenager!`,
  adult: (name) => `${name} ist ausgewachsen – ein echtes Kraftpaket! 💪`,
};

interface EvolutionModalProps {
  dino: DinoState;
  stage: Stage;
  onClose: () => void;
}

export function EvolutionModal({ dino, stage, onClose }: EvolutionModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="evolution-title">
      <div className="modal evolution">
        <div className="confetti" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.15}s` }} />
          ))}
        </div>
        <span className="pill">Neue Stufe: {STAGE_LABELS[stage]}</span>
        <div className="evolution__sprite">
          <DinoSprite species={dino.species} stage={stage} mood="happy" activity={stage === 'cracked' ? 'wobble' : 'celebrate'} hatchProgress={0.5} />
        </div>
        <h2 id="evolution-title">{MESSAGES[stage](dino.name)}</h2>
        <button type="button" className="btn btn--primary btn--big" onClick={onClose} autoFocus>
          Weiter
        </button>
      </div>
    </div>
  );
}
