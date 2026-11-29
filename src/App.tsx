import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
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
import { t, useLang } from './i18n';
import { useAppStore } from './state/useAppStore';
import { useNow } from './state/useNow';

export type Tab = 'dino' | 'enclosure' | 'museum' | 'shop' | 'settings';

/** Labels come from `common.tabs.<id>` (translated at render time). */
const TABS: { id: Tab; icon: string }[] = [
  { id: 'dino', icon: '🦖' },
  { id: 'enclosure', icon: '🦕' },
  { id: 'museum', icon: '🏛️' },
  { id: 'shop', icon: '🛍️' },
  { id: 'settings', icon: '⚙️' },
];

export default function App() {
  const store = useAppStore();
  // The whole UI re-mounts when the language changes (keyed by `lang`).
  const lang = useLang();
  const { data, actions, devTools } = store;
  // `#museum`, `#shop` … opens a tab directly (deep links, testing).
  const [tab, setTab] = useState<Tab>(() => {
    const hash = window.location.hash.slice(1) as Tab;
    return TABS.some((tb) => tb.id === hash) ? hash : 'dino';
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
        .notifyNow(
          t('app.notify.chestTitle'),
          t('app.notify.chestBody', { name: dino?.name ?? t('common.yourDino'), expedition: expedition?.expedition.name ?? '' }),
        )
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyToClaim]);

  if (!dino && profile.roster.length === 0) {
    return (
      <PaywallProvider actions={actions} onToast={showToast}>
        {/* Keyed fragment: re-mounts on a language switch without an extra DOM wrapper. */}
        <Fragment key={lang}>
          <Onboarding onHatch={(species, name) => actions.hatchDino(species, name)} />
        </Fragment>
        {devSwitch}
      </PaywallProvider>
    );
  }

  // No active dino (or the active one was just mastered) → choose the next one.
  const mustChoose = !dino || dino.mastered;
  const reveal = profile.pendingReveal;
  const revealTreasures = reveal ? Game.foundTreasureIds(reveal).flatMap((id) => treasureById(id) ?? []) : [];
  const revealNode =
    reveal && revealTreasures.length ? (
      <TreasureReveal
        treasures={revealTreasures}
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
        <div key={lang} className="app">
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
      <div key={lang} className="app">
        {tab === 'dino' && <Dashboard store={store} onToast={showToast} onNavigate={setTab} now={now} reveal={revealNode} />}
        {tab === 'enclosure' && <Enclosure data={data} actions={actions} onToast={showToast} onDone={() => setTab('dino')} />}
        {tab === 'museum' && <Museum data={data} actions={actions} onToast={showToast} />}
        {tab === 'shop' && <Shop data={data} actions={actions} onToast={showToast} />}
        {tab === 'settings' && <Settings store={store} onToast={showToast} />}

        <nav className="tabbar">
          {TABS.map((tb) => (
            <button key={tb.id} type="button" className={tab === tb.id ? 'active' : ''} onClick={() => setTab(tb.id)}>
              <span aria-hidden>{tb.icon}</span>
              {t(`common.tabs.${tb.id}`)}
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
              showToast(t('app.toast.expeditionStart', { name: dino.name }));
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
              showToast(t('app.toast.mastered', { name: dino.name }));
            }}
          />
        )}
      </div>
      {devSwitch}
    </PaywallProvider>
  );
}
