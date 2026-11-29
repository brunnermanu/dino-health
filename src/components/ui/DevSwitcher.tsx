import { useState } from 'react';
import type { useAppStore } from '../../state/useAppStore';
import { DevTools } from './DevTools';

/**
 * Dev mode entry point, reachable from EVERY screen (also onboarding and the
 * "choose your next dino" enclosure). Only rendered when `import.meta.env.DEV`
 * is true – the caller wraps it, so the production bundle doesn't contain it.
 *
 * - Profile switch: Main (real dino, real Health Connect data) ↔ Dev (test dino).
 * - In the dev profile: time travel, step cheats, isPremium toggle, …
 */
export function DevSwitcher({ store }: { store: ReturnType<typeof useAppStore> }) {
  const { data, actions, storageProfile, devTools } = store;
  const [open, setOpen] = useState(false);
  const dev = storageProfile === 'dev';

  return (
    <>
      <button
        type="button"
        className={`dev-fab ${dev ? 'dev-fab--dev' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={`Dev-Mode öffnen (aktives Profil: ${dev ? 'Dev' : 'Main'})`}
      >
        🛠 {dev ? 'DEV' : 'MAIN'}
      </button>

      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dev-title" onClick={() => setOpen(false)}>
          <div className="modal dev-sheet" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal__close" aria-label="Schliessen" onClick={() => setOpen(false)}>
              ✕
            </button>
            <h2 id="dev-title">🛠 Dev-Mode</h2>
            <p className="muted">Nur im Dev-Build sichtbar. Beide Profile speichern getrennt – nichts im Dev-Profil verändert deinen echten Dino.</p>
            <ProfileSwitch store={store} />
            {devTools && data.dino ? (
              <DevTools actions={actions} settings={data.settings} sleepMinutes={data.dino.today.simulatedSleepMinutes} />
            ) : devTools ? (
              <p className="muted">Brüte im Dev-Profil zuerst einen Test-Dino aus – danach erscheinen hier die Cheats.</p>
            ) : (
              <p className="muted">Cheats, Zeitreisen und der Premium-Schalter gibt es nur im Dev-Profil.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** Main ↔ Dev profile chips (shared with the settings screen). */
export function ProfileSwitch({ store }: { store: ReturnType<typeof useAppStore> }) {
  const { actions, storageProfile } = store;
  return (
    <div className="profile-switch" role="group" aria-label="Speicher-Profil">
      <button
        type="button"
        className={`profile-switch__option ${storageProfile === 'main' ? 'profile-switch__option--active' : ''}`}
        aria-pressed={storageProfile === 'main'}
        onClick={() => actions.switchStorageProfile('main')}
      >
        <strong>🔒 Main-Profil</strong>
        <span>Echter Dino · echte Health-Connect-Daten</span>
      </button>
      <button
        type="button"
        className={`profile-switch__option ${storageProfile === 'dev' ? 'profile-switch__option--active profile-switch__option--dev' : ''}`}
        aria-pressed={storageProfile === 'dev'}
        onClick={() => actions.switchStorageProfile('dev')}
      >
        <strong>🧪 Dev-Profil</strong>
        <span>Test-Dino · Cheats & Zeitreisen</span>
      </button>
    </div>
  );
}
