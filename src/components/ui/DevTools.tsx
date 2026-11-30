import type { ReminderKind, Settings, TimeOfDayOverride } from '../../domain/types';
import { MAX_GROWTH, type Season } from '../../domain/season';
import { notificationService } from '../../reminders/notificationService';
import { reminderText } from '../../reminders/reminderService';
import { fmt, t } from '../../i18n';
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

// Labels are functions so they are translated at render time.
const SLEEP_OPTIONS: { label: () => string; minutes: number | null }[] = [
  { label: () => '4 h', minutes: 240 },
  { label: () => '6 h', minutes: 360 },
  { label: () => '8 h', minutes: 480 },
  { label: () => t('dev.sleepReal'), minutes: null },
];

const TIME_OPTIONS: { label: () => string; value: TimeOfDayOverride }[] = [
  { label: () => t('dev.time.auto'), value: 'auto' },
  { label: () => t('dev.time.day'), value: 'day' },
  { label: () => t('dev.time.night'), value: 'night' },
];

const PREMIUM_OPTIONS: { id: string; label: () => string; value: boolean | null }[] = [
  { id: 'free', label: () => t('dev.premiumOpt.free'), value: false },
  { id: 'premium', label: () => t('dev.premiumOpt.premium'), value: true },
  { id: 'real', label: () => t('dev.premiumOpt.real'), value: null },
];

const SEASON_OPTIONS: { id: string; label: () => string; value: Season | null }[] = [
  { id: 'real', label: () => t('dev.season.real'), value: null },
  { id: 'spring', label: () => t('dev.season.spring'), value: 'spring' },
  { id: 'summer', label: () => t('dev.season.summer'), value: 'summer' },
  { id: 'autumn', label: () => t('dev.season.autumn'), value: 'autumn' },
  { id: 'winter', label: () => t('dev.season.winter'), value: 'winter' },
];

const GROWTH_OPTIONS: (number | null)[] = [null, ...Array.from({ length: MAX_GROWTH + 1 }, (_, i) => i)];

const REMINDER_OPTIONS: { label: () => string; kind: ReminderKind }[] = [
  { label: () => t('dev.reminder.fruit'), kind: 'fruit' },
  { label: () => t('dev.reminder.desk'), kind: 'desk' },
  { label: () => t('dev.reminder.walk'), kind: 'walk' },
];

/** Simulation buttons for testing. Only rendered in dev builds, in the dev profile. */
export function DevTools({ actions, settings, sleepMinutes, onCelebrate, onShowReminder, dinoName, compact = false }: DevToolsProps) {
  const testNotification = () => {
    const text = reminderText('desk', dinoName ?? t('common.yourDino'));
    void notificationService.sendTest(text.title, text.body);
  };

  return (
    <div className={`devtools ${compact ? 'devtools--compact' : ''}`}>
      {!compact && <p className="devtools__hint">{t('dev.hint')}</p>}

      <span className="devtools__label">{t('dev.label.steps')}</span>
      <div className="devtools__buttons">
        <button type="button" className="chip" onClick={() => actions.simulateSteps(2_000)}>{t('dev.addSteps', { steps: 2_000 })}</button>
        <button type="button" className="chip" onClick={() => actions.simulateSteps(10_000)}>{t('dev.addSteps', { steps: 10_000 })}</button>
        <button type="button" className="chip" onClick={() => actions.addBonusXp(100)}>{t('dev.addXp', { xp: 100 })}</button>
        <button type="button" className="chip" onClick={actions.skipDay}>
          {t('dev.nextDay')}{settings.devDayOffset > 0 ? ` (+${fmt(settings.devDayOffset)})` : ''}
        </button>
        {settings.devDayOffset > 0 && (
          <button type="button" className="chip" onClick={actions.resetDayOffset}>
            {t('dev.todayReal')}
          </button>
        )}
        {onCelebrate && <button type="button" className="chip" onClick={onCelebrate}>{t('dev.celebrate')}</button>}
      </div>

      <span className="devtools__label">{t('dev.label.sleep')}</span>
      <div className="devtools__buttons" role="group" aria-label={t('dev.sleepAria')}>
        {SLEEP_OPTIONS.map((o) => (
          <button
            key={String(o.minutes)}
            type="button"
            className={`chip ${sleepMinutes === o.minutes ? 'chip--active' : ''}`}
            onClick={() => actions.simulateSleep(o.minutes)}
          >
            😴 {o.label()}
          </button>
        ))}
      </div>

      <span className="devtools__label">{t('dev.label.reminders')}</span>
      <div className="devtools__buttons">
        {onShowReminder &&
          REMINDER_OPTIONS.map((o) => (
            <button key={o.kind} type="button" className="chip" onClick={() => onShowReminder(o.kind)}>
              💬 {o.label()}
            </button>
          ))}
        <button type="button" className="chip" onClick={() => actions.setInactiveFor(120)}>{t('dev.sat')}</button>
        {notificationService.isSupported() && (
          <button type="button" className="chip" onClick={testNotification}>{t('dev.testPush')}</button>
        )}
      </div>

      <span className="devtools__label">{t('dev.label.endgame')}</span>
      <div className="devtools__buttons">
        <button type="button" className="chip" onClick={actions.devMakeAdult}>{t('dev.makeAdult')}</button>
        <button type="button" className="chip" onClick={() => actions.devAddCoins(100)}>{t('dev.addCoins', { coins: 100 })}</button>
        <button type="button" className="chip" onClick={actions.devFindTreasure}>{t('dev.findTreasure')}</button>
        <button type="button" className="chip" onClick={actions.devCollectAll}>{t('dev.allTreasures')}</button>
        <button type="button" className="chip" onClick={actions.devCompleteQuests}>{t('dev.completeQuests')}</button>
        <button type="button" className="chip" onClick={actions.devResetExpedition}>{t('dev.resetExpedition')}</button>
        <button type="button" className="chip" onClick={actions.devFinishExpedition}>{t('dev.finishExpedition')}</button>
        <button type="button" className="chip" onClick={actions.devAddRelaxToken}>{t('dev.addRelaxToken')}</button>
        <button type="button" className="chip" onClick={actions.devEndRestDay}>{t('dev.endRestDay')}</button>
        <button type="button" className="chip" onClick={() => actions.devAddGems(10)}>{t('dev.addGems', { gems: 10 })}</button>
        <button type="button" className="chip" onClick={actions.devAddMysteryEgg}>{t('dev.mysteryEgg')}</button>
        <button type="button" className="chip" onClick={actions.devResetLuckyEgg}>{t('dev.resetLuckyEgg')}</button>
        <button type="button" className="chip" onClick={actions.devUnlockMinigame}>{t('dev.unlockMinigame')}</button>
      </div>

      <span className="devtools__label">{t('dev.label.premium')}</span>
      <div className="devtools__buttons" role="group" aria-label={t('dev.premiumAria')}>
        {PREMIUM_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`chip ${settings.devPremium === o.value ? 'chip--active' : ''}`}
            onClick={() => actions.setDevPremium(o.value)}
          >
            {o.label()}
          </button>
        ))}
      </div>

      <span className="devtools__label">{t('dev.label.season')}</span>
      <div className="devtools__buttons" role="group" aria-label={t('dev.label.season')}>
        {SEASON_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`chip ${(settings.devSeason ?? null) === o.value ? 'chip--active' : ''}`}
            onClick={() => actions.setDevSeason(o.value)}
          >
            {o.label()}
          </button>
        ))}
      </div>

      <span className="devtools__label">{t('dev.label.growth')}</span>
      <div className="devtools__buttons" role="group" aria-label={t('dev.label.growth')}>
        {GROWTH_OPTIONS.map((g) => (
          <button
            key={String(g)}
            type="button"
            className={`chip ${(settings.devGrowth ?? null) === g ? 'chip--active' : ''}`}
            onClick={() => actions.setDevGrowth(g)}
          >
            {g === null ? t('dev.growthReal') : fmt(g)}
          </button>
        ))}
      </div>

      <span className="devtools__label">{t('dev.label.timeOfDay')}</span>
      <div className="devtools__buttons" role="group" aria-label={t('dev.label.timeOfDay')}>
        {TIME_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`chip ${settings.devTimeOfDay === o.value ? 'chip--active' : ''}`}
            onClick={() => actions.setTimeOfDay(o.value)}
          >
            {o.label()}
          </button>
        ))}
      </div>
    </div>
  );
}
