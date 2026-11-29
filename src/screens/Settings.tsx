import { useEffect, useRef, useState } from 'react';
import { DevTools } from '../components/ui/DevTools';
import { ProfileSwitch } from '../components/ui/DevSwitcher';
import { usePaywall } from '../components/ui/Paywall';
import * as Game from '../domain/game';
import { restMilestone } from '../domain/dino';
import { clampStepGoal, ENERGY, FRUIT_GOAL, LUCKY_EGG, RELAX, REMINDERS, SLEEP, STAGE_STEPS, STEP_GOAL, WORKOUT } from '../domain/rules';
import { healthService, type HealthAvailability } from '../health/healthService';
import { notificationService } from '../reminders/notificationService';
import { NIGHT_LABEL } from '../state/useIsNight';
import type { useAppStore } from '../state/useAppStore';

const fmt = (n: number) => n.toLocaleString('de-CH');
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
  const stepGoal = clampStepGoal(settings.stepGoal);

  useEffect(() => {
    void healthService.availability().then(setAvailability);
  }, []);

  const connect = async () => {
    setBusy(true);
    try {
      const granted = await actions.connectHealth();
      onToast(
        !granted.steps
          ? 'Berechtigung nicht erteilt – du kannst sie in Health Connect freigeben.'
          : `✅ Verbunden: Schritte${granted.sleep ? ', Schlaf' : ''}${granted.workouts ? ', Workouts' : ''}`,
      );
    } catch (error) {
      console.error(error);
      onToast('Health Connect konnte nicht geöffnet werden.');
    } finally {
      setBusy(false);
    }
  };

  const toggleReminders = async (enabled: boolean) => {
    setBusy(true);
    try {
      const on = await actions.setRemindersEnabled(enabled);
      if (enabled && !on) onToast('Benachrichtigungen sind blockiert – erlaube sie in den Android-Einstellungen der App.');
      else if (on) onToast(`🔔 ${dino.name} erinnert dich ab jetzt.`);
    } catch (error) {
      console.error(error);
      onToast('Benachrichtigungen konnten nicht eingerichtet werden.');
    } finally {
      setBusy(false);
    }
  };

  const exportSave = async () => {
    try {
      await actions.exportBackup();
      onToast('💾 Spielstand exportiert.');
    } catch (error) {
      console.error(error);
      onToast('Der Spielstand konnte nicht exportiert werden.');
    }
  };

  const importSave = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      if (!window.confirm('Spielstand laden? Dein aktueller Fortschritt auf diesem Gerät wird dabei ersetzt.')) return;
      const imported = actions.importBackup(text);
      onToast(`✅ Spielstand geladen${imported.dino ? ` – hallo ${imported.dino.name}!` : ''}`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Die Datei konnte nicht gelesen werden.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const reset = () => {
    if (
      window.confirm(
        'App wirklich zurücksetzen? Alle Dinos, Münzen, Schätze und Einstellungen auf diesem Gerät werden gelöscht. Tipp: Sichere vorher deinen Spielstand. Ein Kauf der Vollversion bleibt über Google Play erhalten.',
      )
    ) {
      void actions.resetApp();
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const owned = await actions.restorePurchases();
      onToast(owned ? '✅ Vollversion wiederhergestellt!' : 'Für dieses Google-Konto wurde kein Kauf gefunden.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen settings">
      <h1>Einstellungen</h1>

      <section className="card">
        <h2>⭐ Vollversion</h2>
        {premium ? (
          <p>✅ Die Vollversion ist freigeschaltet – danke! Alle Dinos, Biome, Ruhetage, das Minigame und die komplette Garderobe gehören dir.</p>
        ) : (
          <>
            <p className="muted">
              Kostenlos: dein erster Dino, das komplette Schritt-, Workout- & Ernährungstracking, die ersten 2 Biome und Basis-Artikel. Die Vollversion
              ist eine Einmalzahlung – kein Abo.
            </p>
            <button type="button" className="btn btn--primary" onClick={() => paywall('general')}>
              Vollversion ansehen
            </button>
          </>
        )}
        <button type="button" className="link" disabled={busy} onClick={() => void restore()}>
          Käufe wiederherstellen
        </button>
      </section>

      <section className="card step-goal">
        <h2>🎯 Tages-Schrittziel</h2>
        <p className="muted">
          Dein persönliches Ziel für den Schritte-Balken und die Gesundheit deines Dinos ({fmt(STEP_GOAL.min)}–{fmt(STEP_GOAL.max)} Schritte). Das
          Glücks-Ei gibt es weiterhin ab {fmt(LUCKY_EGG.steps)} Schritten.
        </p>
        <div className="step-goal__row">
          <button
            type="button"
            className="btn step-goal__btn"
            aria-label="Ziel um 500 Schritte senken"
            disabled={stepGoal <= STEP_GOAL.min}
            onClick={() => actions.setStepGoal(stepGoal - STEP_GOAL.step)}
          >
            −
          </button>
          <strong className="step-goal__value">{fmt(stepGoal)}</strong>
          <button
            type="button"
            className="btn step-goal__btn"
            aria-label="Ziel um 500 Schritte erhöhen"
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
          aria-label="Tages-Schrittziel"
          onChange={(e) => actions.setStepGoal(Number(e.target.value))}
        />
        <p className="bar__note">
          🌴 Ruhetag-Marke ab {fmt(restMilestone({ ...dino.today, stepGoal }))} Schritten an einem Tag
          {stepGoal === STEP_GOAL.default ? ' · Standardwert' : ''}
        </p>
      </section>

      <section className="card">
        <h2>❤️ Google Health Connect</h2>
        {availability === null && <p className="muted">Prüfe Verfügbarkeit …</p>}
        {availability === 'web' && (
          <p className="muted">Health Connect ist nur in der Android-App verfügbar.</p>
        )}
        {availability === 'not-installed' && (
          <>
            <p className="muted">Health Connect ist auf diesem Gerät nicht installiert oder nicht aktuell.</p>
            <button type="button" className="btn" onClick={() => void healthService.installHealthConnect()}>
              Im Play Store öffnen
            </button>
          </>
        )}
        {availability === 'available' && (
          <>
            <ul className="status-list">
              <li>👣 Schritte: <strong>{settings.healthConnected ? 'verbunden ✅' : 'nicht verbunden'}</strong></li>
              <li>😴 Schlaf: <strong>{settings.healthSleep ? 'verbunden ✅' : 'nicht verbunden'}</strong></li>
              <li>💪 Workouts: <strong>{settings.healthWorkouts ? 'verbunden ✅' : 'nicht verbunden'}</strong></li>
            </ul>
            <p className="muted">
              Die App liest nur Schritte, Schlaf und Trainingseinheiten (z. B. von Garmin oder Technogym) – sie schreibt nichts und teilt keine Daten.
              Alle Dino-Daten bleiben auf deinem Handy.
            </p>
            <div className="row">
              {settings.healthConnected && settings.healthSleep && settings.healthWorkouts ? (
                <button type="button" className="btn" onClick={actions.disconnectHealth}>Trennen</button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => void connect()} disabled={busy}>
                  {settings.healthConnected ? 'Weitere Daten freigeben' : 'Health Connect verbinden'}
                </button>
              )}
              <button type="button" className="btn" onClick={() => void healthService.openHealthConnectSettings()}>
                Health Connect öffnen
              </button>
              {settings.healthConnected && (
                <button type="button" className="btn" onClick={() => void actions.refresh()}>
                  🔄 Jetzt synchronisieren
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>🔔 Erinnerungen</h2>
        <p className="muted">{dino.name} meldet sich mit einer Sprechblase, wenn die App offen ist. Zusätzlich kann dich das Handy erinnern.</p>
        <div className="toggle-row toggle-row--compact">
          <div>
            <strong>Erinnerungen aktivieren</strong>
            <p className="muted">
              {notificationService.isSupported()
                ? 'Benachrichtigungen auch, wenn die App geschlossen ist (auch für gefundene Schatztruhen).'
                : 'Push-Benachrichtigungen gibt es nur in der Android-App.'}
            </p>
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
            <strong>Büro-Erinnerungen (Stretching & Pausen)</strong>
            <p className="muted">
              Mo–Fr, {REMINDERS.desk.startHour}–{REMINDERS.desk.endHour} Uhr: nach {REMINDERS.desk.inactiveMinutes} Minuten ohne Bewegung. Gilt
              für Sprechblase und Benachrichtigung.
            </p>
          </div>
          <label className="switch">
            <input type="checkbox" checked={settings.officeReminders} onChange={(e) => actions.setOfficeReminders(e.target.checked)} />
            <span className="switch__slider" />
          </label>
        </div>
        <ul className="rules">
          <li>🍎 {pad(REMINDERS.fruit.hour, REMINDERS.fruit.minute)} Uhr: Snack-Erinnerung, falls noch kein Obst/Gemüse geloggt ist.</li>
          <li>👟 {pad(REMINDERS.walk.hour, REMINDERS.walk.minute)} Uhr: Spaziergang-Impuls unter {fmt(REMINDERS.walk.belowSteps)} Schritten.</li>
        </ul>
      </section>

      <section className="card">
        <h2>🦖 Dein Dino</h2>
        <label className="field">
          <span>Name</span>
          <div className="row">
            <input type="text" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
            <button type="button" className="btn" disabled={!name.trim() || name.trim() === dino.name} onClick={() => actions.renameDino(name)}>
              Speichern
            </button>
          </div>
        </label>
      </section>

      <section className="card">
        <h2>💾 Spielstand</h2>
        <p className="muted">
          Alles bleibt offline auf deinem Handy – ohne Konto und ohne Server. Sichere deinen Spielstand als Datei (z. B. in Google Drive), um ihn
          bei einem Handywechsel mitzunehmen.
        </p>
        <div className="row">
          <button type="button" className="btn btn--primary" onClick={() => void exportSave()}>
            📤 Spielstand sichern
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            📥 Spielstand laden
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
          App zurücksetzen
        </button>
      </section>

      {import.meta.env.DEV && (
        <section className="card card--dev">
          <h2>🛠 Entwicklung</h2>
          <p className="muted">Nur im Dev-Build sichtbar. Das Main-Profil enthält echte Daten, das Dev-Profil einen Experimentier-Dino mit Cheats.</p>
          <ProfileSwitch store={store} />
          {devTools && <DevTools actions={actions} settings={settings} sleepMinutes={dino.today.simulatedSleepMinutes} />}
        </section>
      )}

      <section className="card">
        <h2>📖 So funktioniert's</h2>
        <ul className="rules">
          <li>
            Wachstum nur über die Schritte deines Dinos: Risse ab {fmt(STAGE_STEPS.cracked)}, Schlüpfen bei {fmt(STAGE_STEPS.hatchling)}, Kind ab{' '}
            {fmt(STAGE_STEPS.toddler)}, Teenager ab {fmt(STAGE_STEPS.teen)}, ausgewachsen ab {fmt(STAGE_STEPS.adult)} Schritten – dann gibt es
            Gadgets & Expeditionen.
          </li>
          <li>
            Aktivitätsziel: dein Schrittziel ({fmt(stepGoal)}) – oder ein {WORKOUT.goalMinutes}-Minuten-Workout. Expeditionen zählen nur Schritte,
            dafür über mehrere Tage.
          </li>
          <li>Früchte/Gemüse: {FRUIT_GOAL} Portionen am Tag geben die Tagespunkte, jede weitere Portion Zusatzpunkte.</li>
          <li>Workouts: 30 / 45 / 60 Minuten. Synchronisierte Workouts zählen automatisch (nie doppelt) und geben einen Verifizierungs-Bonus.</li>
          <li>
            Ab {SLEEP.goodMinutes / 60} h Schlaf startet dein Dino um 06:00 Uhr mit 100 % Energie, ohne Schlafdaten mit {SLEEP.fallbackEnergy} %. Den
            Rest füllen Schritte (voll nach {fmt(ENERGY.fullRecoverySteps)}), Früchte und Workouts auf.
          </li>
          <li>Ab {fmt(LUCKY_EGG.steps)} Schritten wartet jeden Tag ein Glücks-Ei.</li>
          <li>
            Ruhetage: bis zu {RELAX.maxEarnedPerWeek} pro Woche verdienen (an Tagen mit {fmt(restMilestone({ ...dino.today, stepGoal }))} Schritten = 1,5 × dein Ziel). Sie gelten bis zum nächsten
            Morgen um 06:00 Uhr.
          </li>
          <li>Von {NIGHT_LABEL} Uhr schlafen alle Dinos.</li>
          <li>Mehrere Tage unter dem Ziel machen deinen Dino schlapp und schliesslich krank.</li>
        </ul>
        <p className="muted">
          <a href="./privacypolicy.html" target="_blank" rel="noreferrer">
            Datenschutzerklärung
          </a>
        </p>
        {/* Shows which web bundle runs – the dev mode only exists in the dev build (npm run android). */}
        <p className="muted build-info">Health Dino · {import.meta.env.DEV ? '🛠 Dev-Build (Dev-Mode verfügbar)' : 'Release-Build'}</p>
      </section>
    </main>
  );
}
