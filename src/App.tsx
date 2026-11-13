import { useCallback, useEffect, useRef, useState } from 'react';
import { EvolutionModal } from './components/ui/EvolutionModal';
import { PotentialModal } from './components/ui/PotentialModal';
import { stageOf } from './domain/dino';
import { collectionProgress, potentialReached, shouldPromptExpedition } from './domain/game';
import { ExpeditionPicker } from './components/ui/ExpeditionPicker';
import { useNow } from './state/useNow';
import { SPECIES } from './domain/species';
import { STAGE_ORDER, type Species } from './domain/types';
import { Dashboard } from './screens/Dashboard';
import { Museum } from './screens/Museum';
import { Onboarding } from './screens/Onboarding';
import { Settings } from './screens/Settings';
import { Shop } from './screens/Shop';
import { useAppStore } from './state/useAppStore';

type Tab = 'dino' | 'museum' | 'shop' | 'settings';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'dino', icon: '🦖', label: 'Dino' },
  { id: 'museum', icon: '🏛️', label: 'Museum' },
  { id: 'shop', icon: '🛍️', label: 'Shop' },
  { id: 'settings', icon: '⚙️', label: 'Mehr' },
];

export default function App() {
  const { data, syncStatus, actions } = useAppStore();
  // `#museum`, `#shop` … opens a tab directly (deep links, testing).
  const [tab, setTab] = useState<Tab>(() => {
    const hash = window.location.hash.slice(1) as Tab;
    return TABS.some((t) => t.id === hash) ? hash : 'dino';
  });
  const [choosingNextEgg, setChoosingNextEgg] = useState(false);
  const now = useNow();
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const { dino, settings, profile } = data;
  const stage = dino ? stageOf(dino) : null;
  const lastSeen = dino?.lastSeenStage;

  // A stage can also drop (e.g. dev-mode experiments) – just sync it silently.
  useEffect(() => {
    if (stage && lastSeen && STAGE_ORDER.indexOf(stage) < STAGE_ORDER.indexOf(lastSeen)) {
      actions.acknowledgeStage();
    }
  }, [stage, lastSeen, actions]);

  if (!dino || !stage) {
    return <Onboarding onHatch={actions.hatchDino} />;
  }

  if (choosingNextEgg) {
    const badges = Object.fromEntries(
      SPECIES.map((s) => {
        const c = collectionProgress(profile, s.id);
        return [s.id, c.complete ? 'Sammlung komplett ✓' : c.found ? `Sammlung ${c.found}/${c.total}` : '✨ Neue Welten & Schätze'];
      }),
    ) as Record<Species, string>;
    return (
      <Onboarding
        rebirth={{ previousName: dino.name, previousSpecies: dino.species, badges, onCancel: () => setChoosingNextEgg(false) }}
        onHatch={(species, name) => {
          actions.rebirth(species, name);
          setChoosingNextEgg(false);
          setTab('dino');
          showToast(`🥚 Willkommen, ${name}! ${dino.name} schaut aus der Ferne zu.`);
        }}
      />
    );
  }

  const evolved = STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(dino.lastSeenStage);
  const askPotential = !evolved && !dino.potentialAnswered && potentialReached(data);
  // Morning question – on the home screen, once per day, never on top of another dialog.
  const askExpedition = tab === 'dino' && !evolved && !askPotential && shouldPromptExpedition(data, now, settings.devMode);

  return (
    <div className="app">
      {tab === 'dino' && (
        <Dashboard
          dino={dino}
          settings={settings}
          syncStatus={syncStatus}
          actions={actions}
          onToast={showToast}
          data={data}
          onNavigate={setTab}
        />
      )}
      {tab === 'museum' && <Museum data={data} actions={actions} onToast={showToast} onRebirth={() => setChoosingNextEgg(true)} />}
      {tab === 'shop' && <Shop data={data} actions={actions} onToast={showToast} />}
      {tab === 'settings' && <Settings dino={dino} settings={settings} actions={actions} onToast={showToast} />}

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {askExpedition && (
        <ExpeditionPicker
          dino={dino}
          profile={profile}
          onStart={(id) => {
            actions.startExpedition(id);
            showToast(`🎒 ${dino.name} bricht auf – viel Glück!`);
          }}
          onSkip={actions.skipExpedition}
        />
      )}
      {evolved && <EvolutionModal dino={dino} stage={stage} onClose={actions.acknowledgeStage} />}
      {askPotential && (
        <PotentialModal
          dino={dino}
          onNewGeneration={() => {
            actions.keepDino();
            setChoosingNextEgg(true);
          }}
          onKeep={() => {
            actions.keepDino();
            showToast(`💚 ${dino.name} geniesst das Dino-Leben weiter.`);
          }}
        />
      )}
    </div>
  );
}
