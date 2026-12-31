import { useState } from 'react';
import { DinoSprite } from '../components/dino/DinoSprite';
import { STARTER_SPECIES as SPECIES } from '../domain/species';
import { t } from '../i18n';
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
        <h1>{t('onboarding.title')}</h1>
        <p>{t('onboarding.intro')}</p>
      </header>

      <div className="species-list" role="radiogroup" aria-label={t('onboarding.speciesAria')}>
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
        <span>{t('common.nameQuestion')}</span>
        <input
          type="text"
          value={name}
          maxLength={20}
          placeholder={selected.suggestedName}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <button type="button" className="btn btn--primary btn--big" onClick={() => onHatch(species, finalName)}>
        {t('common.hatchEgg', { name: finalName })}
      </button>
      <p className="muted onboarding__note">
        {t('onboarding.note')}
      </p>
      <p className="muted onboarding__note">
        {t('onboarding.stepsSource')}
      </p>
    </main>
  );
}
