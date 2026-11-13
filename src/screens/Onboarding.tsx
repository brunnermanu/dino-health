import { useState } from 'react';
import { DinoSprite } from '../components/dino/DinoSprite';
import { STARTER_SPECIES as SPECIES } from '../domain/species';
import type { Species } from '../domain/types';

interface OnboardingProps {
  onHatch: (species: Species, name: string) => void;
}

export function Onboarding({ onHatch }: OnboardingProps) {
  const [species, setSpecies] = useState<Species>('trex');
  const [name, setName] = useState('');
  const selected = SPECIES.find((s) => s.id === species)!;
  const finalName = name.trim() || selected.suggestedName;

  return (
    <main className="screen onboarding">
      <header className="onboarding__header">
        <h1>Wähle deinen Dino</h1>
        <p>Er wächst mit jedem Schritt, den du gehst. Vernachlässigst du ihn, wird er schlapp …</p>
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
      <p className="muted onboarding__note">
        Dein erster Dino ist kostenlos. Weitere Arten – und die eine oder andere Überraschung – warten später im Gehege.
      </p>
    </main>
  );
}
