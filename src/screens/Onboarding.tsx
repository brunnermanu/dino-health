import { useState } from 'react';
import { DinoSprite } from '../components/dino/DinoSprite';
import { SPECIES } from '../domain/species';
import type { Species } from '../domain/types';

interface OnboardingProps {
  onHatch: (species: Species, name: string) => void;
  /** New generation: different texts, cancel button and collection status per species. */
  rebirth?: {
    previousName: string;
    previousSpecies: Species;
    /** Short status per species, e.g. "Sammlung 9/9 ✓" */
    badges: Record<Species, string>;
    onCancel: () => void;
  };
}

export function Onboarding({ onHatch, rebirth }: OnboardingProps) {
  const [species, setSpecies] = useState<Species>(
    // Suggest a species with new adventures.
    () => SPECIES.find((s) => s.id !== rebirth?.previousSpecies)?.id ?? 'trex',
  );
  const [name, setName] = useState('');
  const selected = SPECIES.find((s) => s.id === species)!;
  const finalName = name.trim() || selected.suggestedName;

  return (
    <main className="screen onboarding">
      <header className="onboarding__header">
        {rebirth ? (
          <>
            <h1>Eine neue Generation 🥚</h1>
            <p>
              {rebirth.previousName} zieht sich zurück und streift weiter in der Ferne umher. Dein Museum, deine Münzen und
              Accessoires bleiben. Jede Art erkundet eigene Welten mit neuen Expeditionen, Schätzen und Sidequests.
            </p>
          </>
        ) : (
          <>
            <h1>Wähle deinen Dino</h1>
            <p>Er wächst mit jedem Schritt, den du gehst. Vernachlässigst du ihn, wird er schlapp …</p>
          </>
        )}
      </header>

      <div className="species-list" role="radiogroup" aria-label="Dino-Art">
        {SPECIES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={species === s.id}
            className={`species-card ${species === s.id ? 'species-card--active' : ''}`}
            onClick={() => setSpecies(s.id)}
          >
            <div className="species-card__art">
              <DinoSprite species={s.id} stage="adult" mood={species === s.id ? 'happy' : 'normal'} showEffects={false} />
            </div>
            <div className="species-card__text">
              <strong>{s.label}</strong>
              <span className="species-card__tagline">{s.tagline}</span>
              <span className="species-card__desc">{s.description}</span>
              {rebirth && <span className="pill pill--small">{rebirth.badges[s.id]}</span>}
            </div>
          </button>
        ))}
      </div>

      <label className="field">
        <span>Wie soll dein Dino heissen?</span>
        <input
          type="text"
          value={name}
          maxLength={20}
          placeholder={selected.suggestedName}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <button type="button" className="btn btn--primary btn--big" onClick={() => onHatch(species, finalName)}>
        🥚 {finalName}s Ei ausbrüten
      </button>
      {rebirth && (
        <button type="button" className="btn" onClick={rebirth.onCancel}>
          Doch nicht – {rebirth.previousName} bleibt
        </button>
      )}
    </main>
  );
}
