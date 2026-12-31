import { useEffect, useRef, useState } from 'react';
import { DevTools } from '../components/ui/DevTools';
import { ProfileSwitch } from '../components/ui/DevSwitcher';
import { usePaywall } from '../components/ui/Paywall';
import * as Game from '../domain/game';
import { restMilestone } from '../domain/dino';
import { clampStepGoal, ENERGY, FRUIT_GOAL, LUCKY_EGG, RELAX, REMINDERS, SLEEP, STAGE_STEPS, STEP_GOAL, WORKOUT } from '../domain/rules';
import { healthService, type HealthAvailability } from '../health/healthService';
import { fmt, LANGUAGES, t } from '../i18n';
import { notificationService } from '../reminders/notificationService';
import { NIGHT_LABEL } from '../state/useIsNight';
import type { useAppStore } from '../state/useAppStore';

const pad = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;

interface SettingsProps {
  store: ReturnType<typeof useAppStore>;
  onToast: (message: string) => void;
}

export function Settings({ store, onToast }: SettingsProps) {
  const { data, actions, devTools } = store;
  const dino = data.dino!;
  const { settings } = data;
  const paywall = usePaywall();
  const [availability, setAvailability] = useState<HealthAvailability | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(dino.name);
  const fileInput = useRef<HTMLInputElement>(null);
  const premium = Game.isPremium(settings);
  /** Goal for the coming days (settings) vs. the goal that applies today. */
  const stepGoal = clampStepGoal(settings.stepGoal);
  const todayGoal = dino.today.stepGoal;

  useEffect(() => {
    void healthService.availability().then(setAvailability);
  }, []);

  const connect = async () => {
    setBusy(true);
    try {
      const granted = await actions.connectHealth();
      const parts = [t('settings.health.steps'), granted.sleep && t('settings.health.sleep'), granted.workouts && t('settings.health.workouts')].filter(Boolean);
      onToast(!granted.steps ? t('settings.health.denied') : t('settings.health.connected', { parts: parts.join(', ') }));
    } catch (error) {
      console.error(error);
      onToast(t('settings.health.openFailed'));
    } finally {
      setBusy(false);
    }
  };

  const toggleReminders = async (enabled: boolean) => {
    setBusy(true);
    try {
      const on = await actions.setRemindersEnabled(enabled);
      if (enabled && !on) onToast(t('settings.reminders.blocked'));
      else if (on) onToast(t('settings.reminders.on', { name: dino.name }));
    } catch (error) {
      console.error(error);
      onToast(t('settings.reminders.failed'));
    } finally {
      setBusy(false);
    }
  };

  const exportSave = async () => {
    try {
      await actions.exportBackup();
      onToast(t('settings.save.exported'));
    } catch (error) {
      console.error(error);
      onToast(t('settings.save.exportFailed'));
    }
  };

  const importSave = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      if (!window.confirm(t('settings.save.confirmImport'))) return;
      const imported = actions.importBackup(text);
      onToast(imported.dino ? t('settings.save.importedHello', { name: imported.dino.name }) : t('settings.save.imported'));
    } catch (error) {
      onToast(error instanceof Error ? error.message : t('settings.save.readFailed'));
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const reset = () => {
    if (window.confirm(t('settings.save.confirmReset'))) {
      void actions.resetApp();
    }
  };

  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const redeem = async () => {
    if (!code.trim()) return;
    setBusy(true);
    try {
      const ok = await actions.redeemCode(code);
      onToast(ok ? t('settings.premium.codeOk') : t('settings.premium.codeInvalid'));
      if (ok) { setCode(''); setCodeOpen(false); }
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const owned = await actions.restorePurchases();
      onToast(owned ? t('settings.premium.restored') : t('settings.premium.notFound'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen settings">
      <h1>{t('settings.title')}</h1>

      <section className="card premium-card">
        <h2>{t('settings.premium.title')}</h2>
        {premium ? (
          <p>{t('settings.premium.unlocked')}</p>
        ) : (
          <>
            <p className="muted">{t('settings.premium.free')}</p>
            <button type="button" className="btn btn--primary" onClick={() => paywall('general')}>
              {t('settings.premium.show')}
            </button>
          </>
        )}
        <button type="button" className="link premium-card__restore" disabled={busy} onClick={() => void restore()}>
          {t('settings.premium.restore')}
        </button>
        {!premium && !codeOpen && (
          <button type="button" className="link premium-card__restore" onClick={() => setCodeOpen(true)}>
            {t('settings.premium.redeem')}
          </button>
        )}
        {!premium && codeOpen && (
          <form className="row" onSubmit={(e) => { e.preventDefault(); void redeem(); }}>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t('settings.premium.codePlaceholder')}
              aria-label={t('settings.premium.redeem')}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn" disabled={busy || !code.trim()}>{t('settings.premium.codeButton')}</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2>{t('settings.language.title')}</h2>
        <div className="row language-switch" role="radiogroup" aria-label={t('settings.language.title')}>
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={settings.language === l.id}
              className={`chip ${settings.language === l.id ? 'chip--active' : ''}`}
              onClick={() => actions.setLanguage(l.id)}
            >
              {l.flag} {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card step-goal">
        <h2>{t('settings.goal.title')}</h2>
        <p className="muted">{t('settings.goal.intro', { min: STEP_GOAL.min, max: STEP_GOAL.max, lucky: LUCKY_EGG.steps })}</p>
        <div className="step-goal__row">
          <button
            type="button"
            className="btn step-goal__btn"
            aria-label={t('settings.goal.decrease')}
            disabled={stepGoal <= STEP_GOAL.min}
            onClick={() => actions.setStepGoal(stepGoal - STEP_GOAL.step)}
          >
            −
          </button>
          <strong className="step-goal__value">{fmt(stepGoal)}</strong>
          <button
            type="button"
            className="btn step-goal__btn"
            aria-label={t('settings.goal.increase')}
            disabled={stepGoal >= STEP_GOAL.max}
            onClick={() => actions.setStepGoal(stepGoal + STEP_GOAL.step)}
          >
            +
          </button>
        </div>
        <input
          type="range"
          className="step-goal__slider"
          min={STEP_GOAL.min}
          max={STEP_GOAL.max}
          step={STEP_GOAL.step}
          value={stepGoal}
          aria-label={t('settings.goal.title')}
          onChange={(e) => actions.setStepGoal(Number(e.target.value))}
        />
        <p className="bar__note">
          {stepGoal === todayGoal ? t('settings.goal.appliesToday', { goal: todayGoal }) : t('settings.goal.fromTomorrow', { goal: stepGoal, today: todayGoal })}
        </p>
        <p className="bar__note">
          {t('settings.goal.restToken', { steps: restMilestone({ ...dino.today, stepGoal }) })}
          {stepGoal === STEP_GOAL.default ? ` · ${t('settings.goal.default')}` : ''}
        </p>
      </section>

      <section className="card">
        <h2>❤️ Google Health Connect</h2>
        {availability !== 'web' && <p className="muted">{t('settings.health.source')}</p>}
        {availability === null && <p className="muted">{t('settings.health.checking')}</p>}
        {availability === 'web' && <p className="muted">{t('settings.health.webOnly')}</p>}
        {availability === 'not-installed' && (
          <>
            <p className="muted">{t('settings.health.notInstalled')}</p>
            <button type="button" className="btn" onClick={() => void healthService.installHealthConnect()}>
              {t('settings.health.playStore')}
            </button>
          </>
        )}
        {availability === 'available' && (
          <>
            <ul className="status-list">
              <li>👣 {t('settings.health.steps')}: <strong>{settings.healthConnected ? t('settings.health.on') : t('settings.health.off')}</strong></li>
              <li>😴 {t('settings.health.sleep')}: <strong>{settings.healthSleep ? t('settings.health.on') : t('settings.health.off')}</strong></li>
              <li>💪 {t('settings.health.workouts')}: <strong>{settings.healthWorkouts ? t('settings.health.on') : t('settings.health.off')}</strong></li>
            </ul>
            <p className="muted">{t('settings.health.privacy')}</p>
            <div className="row">
              {settings.healthConnected && settings.healthSleep && settings.healthWorkouts ? (
                <button type="button" className="btn" onClick={actions.disconnectHealth}>
                  {t('settings.health.disconnect')}
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => void connect()} disabled={busy}>
                  {settings.healthConnected ? t('settings.health.more') : t('settings.health.connect')}
                </button>
              )}
              <button type="button" className="btn" onClick={() => void healthService.openHealthConnectSettings()}>
                {t('settings.health.open')}
              </button>
              {settings.healthConnected && (
                <button type="button" className="btn" onClick={() => void actions.refresh()}>
                  {t('settings.health.syncNow')}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>{t('settings.reminders.title')}</h2>
        <p className="muted">{t('settings.reminders.intro', { name: dino.name })}</p>
        <div className="toggle-row toggle-row--compact">
          <div>
            <strong>{t('settings.reminders.enable')}</strong>
            <p className="muted">{notificationService.isSupported() ? t('settings.reminders.enableHint') : t('settings.reminders.androidOnly')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.remindersEnabled}
              disabled={!notificationService.isSupported() || busy}
              onChange={(e) => void toggleReminders(e.target.checked)}
            />
            <span className="switch__slider" />
          </label>
        </div>
        <div className="toggle-row toggle-row--compact">
          <div>
            <strong>{t('settings.reminders.office')}</strong>
            <p className="muted">
              {t('settings.reminders.officeHint', { from: REMINDERS.desk.startHour, to: REMINDERS.desk.endHour, minutes: REMINDERS.desk.inactiveMinutes })}
            </p>
          </div>
          <label className="switch">
            <input type="checkbox" checked={settings.officeReminders} onChange={(e) => actions.setOfficeReminders(e.target.checked)} />
            <span className="switch__slider" />
          </label>
        </div>
        <ul className="rules">
          <li>{t('settings.reminders.fruit', { time: pad(REMINDERS.fruit.hour, REMINDERS.fruit.minute) })}</li>
          <li>{t('settings.reminders.walk', { time: pad(REMINDERS.walk.hour, REMINDERS.walk.minute), steps: REMINDERS.walk.belowSteps })}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('settings.dino.title')}</h2>
        <label className="field">
          <span>{t('settings.dino.name')}</span>
          <div className="row">
            <input type="text" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
            <button type="button" className="btn" disabled={!name.trim() || name.trim() === dino.name} onClick={() => actions.renameDino(name)}>
              {t('common.save')}
            </button>
          </div>
        </label>
      </section>

      <section className="card">
        <h2>{t('settings.save.title')}</h2>
        <p className="muted">{t('settings.save.intro')}</p>
        <div className="row">
          <button type="button" className="btn btn--primary" onClick={() => void exportSave()}>
            {t('settings.save.export')}
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            {t('settings.save.import')}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void importSave(e.target.files?.[0])}
          />
        </div>
        <button type="button" className="btn btn--danger" onClick={reset}>
          {t('settings.save.reset')}
        </button>
      </section>

      {import.meta.env.DEV && (
        <section className="card card--dev">
          <h2>🛠 Dev</h2>
          <p className="muted">Dev build only: main profile = real data, dev profile = test dino with cheats.</p>
          <ProfileSwitch store={store} />
          {devTools && <DevTools actions={actions} settings={settings} sleepMinutes={dino.today.simulatedSleepMinutes} />}
        </section>
      )}

      <section className="card">
        <h2>{t('settings.rules.title')}</h2>
        <ul className="rules">
          <li>
            {t('settings.rules.growth', {
              cracked: STAGE_STEPS.cracked,
              hatchling: STAGE_STEPS.hatchling,
              toddler: STAGE_STEPS.toddler,
              teen: STAGE_STEPS.teen,
              adult: STAGE_STEPS.adult,
            })}
          </li>
          <li>{t('settings.rules.goal', { goal: todayGoal, minutes: WORKOUT.goalMinutes })}</li>
          <li>{t('settings.rules.fruit', { goal: FRUIT_GOAL })}</li>
          <li>{t('settings.rules.workouts')}</li>
          <li>{t('settings.rules.sleep', { hours: SLEEP.goodMinutes / 60, fallback: SLEEP.fallbackEnergy, recovery: ENERGY.fullRecoverySteps })}</li>
          <li>{t('settings.rules.lucky', { steps: LUCKY_EGG.steps })}</li>
          <li>{t('settings.rules.rest', { max: RELAX.maxEarnedPerWeek, steps: restMilestone({ ...dino.today, stepGoal }) })}</li>
          <li>{t('settings.rules.night', { time: NIGHT_LABEL })}</li>
          <li>{t('settings.rules.neglect')}</li>
        </ul>
        <p className="muted">
          <a href="./privacypolicy.html" target="_blank" rel="noreferrer">
            {t('settings.privacy')}
          </a>
        </p>
        {/* Shows which web bundle runs – the dev mode only exists in the dev build (npm run android). */}
        <p className="muted build-info">Health Dino {__APP_VERSION__} · {import.meta.env.DEV ? '🛠 Dev build' : 'Release'}</p>
      </section>
    </main>
  );
}
