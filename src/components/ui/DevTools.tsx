import type { ReminderKind, Settings, TimeOfDayOverride } from '../../domain/types';
import { notificationService } from '../../reminders/notificationService';
import { reminderText } from '../../reminders/reminderService';
import type { AppActions } from '../../state/useAppStore';

interface DevToolsProps {
  actions: AppActions;
  settings: Settings;
  /** Currently simulated sleep for today (null = real data). */
  sleepMinutes: number | null;
  /** Only available on the dashboard, where the dino is visible. */
  onCelebrate?: () => void;
  /** Dashboard only: force a speech bubble. */
  onShowReminder?: (kind: ReminderKind) => void;
  dinoName?: string;
  compact?: boolean;
}

const SLEEP_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: '4 h', minutes: 240 },
  { label: '6 h', minutes: 360 },
  { label: '8 h', minutes: 480 },
  { label: 'echt', minutes: null },
];

const TIME_OPTIONS: { label: string; value: TimeOfDayOverride }[] = [
  { label: 'Auto', value: 'auto' },
  { label: '☀️ Tag', value: 'day' },
  { label: '🌙 Nacht', value: 'night' },
];

const PREMIUM_OPTIONS: { label: string; value: boolean | null }[] = [
  { label: '🆓 Free', value: false },
  { label: '⭐ Premium', value: true },
  { label: 'Echter Kauf', value: null },
];

const REMINDER_OPTIONS: { label: string; kind: ReminderKind }[] = [
  { label: '🍎 Snack', kind: 'fruit' },
  { label: '🧘 Büro', kind: 'desk' },
  { label: '👟 Spaziergang', kind: 'walk' },
];

/** Simulation buttons for testing. Only rendered in dev builds, in the dev profile. */
export function DevTools({ actions, settings, sleepMinutes, onCelebrate, onShowReminder, dinoName = 'Dein Dino', compact = false }: DevToolsProps) {
  const testNotification = () => {
    const text = reminderText('desk', dinoName);
    void notificationService.sendTest(text.title, text.body);
  };

  return (
    <div className={`devtools ${compact ? 'devtools--compact' : ''}`}>
      {!compact && <p className="devtools__hint">Simulierte Werte ergänzen bzw. überschreiben die echten Health-Connect-Daten.</p>}

      <span className="devtools__label">Schritte & XP</span>
      <div className="devtools__buttons">
        <button type="button" className="chip" onClick={() => actions.simulateSteps(2_000)}>+2.000 Schritte</button>
        <button type="button" className="chip" onClick={() => actions.simulateSteps(10_000)}>+10.000 Schritte</button>
        <button type="button" className="chip" onClick={() => actions.addBonusXp(100)}>+100 XP</button>
        <button type="button" className="chip" onClick={actions.skipDay}>
          ⏭ Nächster Tag{settings.devDayOffset > 0 ? ` (+${settings.devDayOffset})` : ''}
        </button>
        {settings.devDayOffset > 0 && (
          <button type="button" className="chip" onClick={actions.resetDayOffset}>
            ↩︎ Heute (echt)
          </button>
        )}
        {onCelebrate && <button type="button" className="chip" onClick={onCelebrate}>🎉 Jubel testen</button>}
      </div>

      <span className="devtools__label">Schlaf letzte Nacht</span>
      <div className="devtools__buttons" role="group" aria-label="Schlaf simulieren">
        {SLEEP_OPTIONS.map((o) => (
          <button
            key={o.label}
            type="button"
            className={`chip ${sleepMinutes === o.minutes ? 'chip--active' : ''}`}
            onClick={() => actions.simulateSleep(o.minutes)}
          >
            😴 {o.label}
          </button>
        ))}
      </div>

      <span className="devtools__label">Erinnerungen</span>
      <div className="devtools__buttons">
        {onShowReminder &&
          REMINDER_OPTIONS.map((o) => (
            <button key={o.kind} type="button" className="chip" onClick={() => onShowReminder(o.kind)}>
              💬 {o.label}
            </button>
          ))}
        <button type="button" className="chip" onClick={() => actions.setInactiveFor(120)}>🪑 2 h gesessen</button>
        {notificationService.isSupported() && (
          <button type="button" className="chip" onClick={testNotification}>🔔 Test-Push in 5 s</button>
        )}
      </div>

      <span className="devtools__label">Endgame</span>
      <div className="devtools__buttons">
        <button type="button" className="chip" onClick={actions.devMakeAdult}>🦖 Sofort ausgewachsen</button>
        <button type="button" className="chip" onClick={() => actions.devAddCoins(100)}>🪙 +100 Münzen</button>
        <button type="button" className="chip" onClick={actions.devFindTreasure}>💎 Schatz finden</button>
        <button type="button" className="chip" onClick={actions.devCollectAll}>🏛️ Alle Schätze</button>
        <button type="button" className="chip" onClick={actions.devCompleteQuests}>🧭 Quests erfüllen</button>
        <button type="button" className="chip" onClick={actions.devResetExpedition}>🧭 Expedition wählen</button>
        <button type="button" className="chip" onClick={actions.devFinishExpedition}>🎒 Expedition schaffen</button>
        <button type="button" className="chip" onClick={actions.devAddRelaxToken}>🌴 +1 Ruhetag-Marke</button>
        <button type="button" className="chip" onClick={actions.devEndRestDay}>⏹ Ruhetag beenden</button>
        <button type="button" className="chip" onClick={() => actions.devAddGems(10)}>💎 +10 Edelsteine</button>
        <button type="button" className="chip" onClick={actions.devAddMysteryEgg}>🥚 Geheimnisvolles Ei</button>
        <button type="button" className="chip" onClick={actions.devResetLuckyEgg}>🎁 Glücks-Ei zurücksetzen</button>
        <button type="button" className="chip" onClick={actions.devUnlockMinigame}>🕹️ Minigame freischalten</button>
      </div>

      <span className="devtools__label">Vollversion (isPremium)</span>
      <div className="devtools__buttons" role="group" aria-label="Premium simulieren">
        {PREMIUM_OPTIONS.map((o) => (
          <button
            key={o.label}
            type="button"
            className={`chip ${settings.devPremium === o.value ? 'chip--active' : ''}`}
            onClick={() => actions.setDevPremium(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <span className="devtools__label">Tageszeit</span>
      <div className="devtools__buttons" role="group" aria-label="Tageszeit">
        {TIME_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`chip ${settings.devTimeOfDay === o.value ? 'chip--active' : ''}`}
            onClick={() => actions.setTimeOfDay(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
