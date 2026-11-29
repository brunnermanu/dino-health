import { useCallback, useEffect, useRef, useState } from 'react';
import { TreasureReveal } from './components/TreasureReveal';
import { EvolutionModal } from './components/ui/EvolutionModal';
import { ExpeditionPicker } from './components/ui/ExpeditionPicker';
import { DevSwitcher } from './components/ui/DevSwitcher';
import { PaywallProvider } from './components/ui/Paywall';
import { treasureById } from './domain/catalog/expeditions';
import { stageOf } from './domain/dino';
import * as Game from './domain/game';
import { STAGE_ORDER } from './domain/types';
import { notificationService } from './reminders/notificationService';
import { Dashboard } from './screens/Dashboard';
import { Enclosure, MasteryModal } from './screens/Enclosure';
import { Museum } from './screens/Museum';
import { Onboarding } from './screens/Onboarding';
import { Settings } from './screens/Settings';
import { Shop } from './screens/Shop';
import { useAppStore } from './state/useAppStore';
import { useNow } from './state/useNow';

export type Tab = 'dino' | 'enclosure' | 'museum' | 'shop' | 'settings';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'dino', icon: '🦖', label: 'Dino' },
  { id: 'enclosure', icon: '🦕', label: 'Gehege' },
  { id: 'museum', icon: '🏛️', label: 'Museum' },
  { id: 'shop', icon: '🛍️', label: 'Shop' },
  { id: 'settings', icon: '⚙️', label: 'Mehr' },
];

export default function App() {
  const store = useAppStore();
  const { data, actions, devTools } = store;
  // `#museum`, `#shop` … opens a tab directly (deep links, testing).
  const [tab, setTab] = useState<Tab>(() => {
    const hash = window.location.hash.slice(1) as Tab;
    return TABS.some((t) => t.id === hash) ? hash : 'dino';
  });
  const now = useNow();
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /** Dev mode switch on every screen – only in dev builds (stripped from the production bundle). */
  const devSwitch = import.meta.env.DEV ? <DevSwitcher store={store} /> : null;

  const { dino, profile } = data;
  const stage = dino ? stageOf(dino) : null;
  const lastSeen = dino?.lastSeenStage;

  // A stage can also drop (e.g. dev-mode experiments) – just sync it silently.
  useEffect(() => {
    if (stage && lastSeen && STAGE_ORDER.indexOf(stage) < STAGE_ORDER.indexOf(lastSeen)) {
      actions.acknowledgeStage();
    }
  }, [stage, lastSeen, actions]);

  // Expedition goal reached (e.g. by a Health Connect sync in the background) →
  // collect the treasure right away, whatever screen is open. If the app is in
  // the background, a local notification tells the user.
  const expedition = Game.currentExpedition(data);
  const readyToClaim = !!expedition && expedition.done && expedition.status === 'active';
  useEffect(() => {
    if (!readyToClaim) return;
    const result = actions.claimExpedition();
    if (result.treasure && document.visibilityState === 'hidden') {
      void notificationService
        .notifyNow('🎁 Schatztruhe gefunden!', `${dino?.name ?? 'Dein Dino'} hat das Ziel „${expedition?.expedition.name}“ erreicht. Öffne die Truhe!`)
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyToClaim]);

  if (!dino && profile.roster.length === 0) {
    return (
      <PaywallProvider actions={actions} onToast={showToast}>
        <Onboarding onHatch={(species, name) => actions.hatchDino(species, name)} />
        {devSwitch}
      </PaywallProvider>
    );
  }

  // No active dino (or the active one was just mastered) → choose the next one.
  const mustChoose = !dino || dino.mastered;
  const reveal = profile.pendingReveal;
  const revealTreasure = reveal ? treasureById(reveal.treasureId) : undefined;
  const revealNode =
    reveal && revealTreasure ? (
      <TreasureReveal
        treasure={revealTreasure}
        coins={reveal.coins}
        duplicate={reveal.duplicate}
        expeditionName={reveal.expeditionName}
        onClose={actions.dismissReveal}
        onMuseum={() => {
          actions.dismissReveal();
          setTab('museum');
        }}
      />
    ) : null;

  if (mustChoose) {
    return (
      <PaywallProvider actions={actions} onToast={showToast}>
        <div className="app">
          <Enclosure data={data} actions={actions} onToast={showToast} onDone={() => setTab('dino')} />
          {toast && (
            <div className="toast" role="status">
              {toast}
            </div>
          )}
        </div>
        {devSwitch}
      </PaywallProvider>
    );
  }

  const evolved = !!stage && STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(dino.lastSeenStage);
  const mastery = !evolved && Game.potentialReached(data);
  // Morning question – on the home screen, once per day, never on top of another dialog.
  const askExpedition = tab === 'dino' && !evolved && !mastery && !reveal && Game.shouldPromptExpedition(data, now, devTools);

  return (
    <PaywallProvider actions={actions} onToast={showToast}>
      <div className="app">
        {tab === 'dino' && <Dashboard store={store} onToast={showToast} onNavigate={setTab} now={now} reveal={revealNode} />}
        {tab === 'enclosure' && <Enclosure data={data} actions={actions} onToast={showToast} onDone={() => setTab('dino')} />}
        {tab === 'museum' && <Museum data={data} actions={actions} onToast={showToast} />}
        {tab === 'shop' && <Shop data={data} actions={actions} onToast={showToast} />}
        {tab === 'settings' && <Settings store={store} onToast={showToast} />}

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

        {/* Treasure chest on any other screen: same animation in a pop-up scene. */}
        {revealNode && tab !== 'dino' && (
          <div className="modal-backdrop reveal-modal" role="presentation">
            <div className="reveal-modal__scene">{revealNode}</div>
          </div>
        )}

        {askExpedition && (
          <ExpeditionPicker
            data={data}
            onStart={(id) => {
              actions.startExpedition(id);
              showToast(`🎒 ${dino.name} bricht auf – viel Glück!`);
            }}
            onSkip={actions.skipExpedition}
          />
        )}
        {evolved && stage && <EvolutionModal dino={dino} stage={stage} onClose={actions.acknowledgeStage} />}
        {mastery && (
          <MasteryModal
            dino={dino}
            mysteryEgg={Game.mysteryEggPossible(data)}
            onClaim={() => {
              actions.claimMastery();
              showToast(`🏆 ${dino.name} ist jetzt ein Meister-Dino!`);
            }}
          />
        )}
      </div>
      {devSwitch}
    </PaywallProvider>
  );
}
