import { useEffect, useState } from 'react';
import { DevTools } from '../components/ui/DevTools';
import { DAILY_STEP_GOAL, ENERGY, NIGHT, REMINDERS, SLEEP, STAGE_STEPS, STAGE_XP } from '../domain/rules';
import { notificationService } from '../reminders/notificationService';

const fmt = (n: number) => n.toLocaleString('de-CH');
const pad = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
import type { DinoState, Settings as SettingsData } from '../domain/types';
import { healthService, type HealthAvailability } from '../health/healthService';
import type { AppActions } from '../state/useAppStore';

interface SettingsProps {
  dino: DinoState;
  settings: SettingsData;
  actions: AppActions;
  onToast: (message: string) => void;
}

export function Settings({ dino, settings, actions, onToast }: SettingsProps) {
  const [availability, setAvailability] = useState<HealthAvailability | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(dino.name);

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
          : granted.sleep
            ? '✅ Schritte & Schlaf verbunden'
            : '✅ Schritte verbunden (Schlaf nicht freigegeben)',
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

  const reset = () => {
    if (window.confirm(`${dino.name} wirklich verabschieden? Sein Fortschritt geht verloren – Museum, Münzen und Käufe bleiben erhalten.`)) {
      actions.resetDino();
    }
  };

  return (
    <main className="screen settings">
      <h1>Einstellungen</h1>

      <section className="card">
        <h2>❤️ Google Health Connect</h2>
        {availability === null && <p className="muted">Prüfe Verfügbarkeit …</p>}
        {availability === 'web' && (
          <p className="muted">
            Health Connect ist nur in der Android-App verfügbar. Im Browser kannst du Schritte über den Dev-Modus simulieren.
          </p>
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
            </ul>
            <p className="muted">
              Die App liest nur Schritte und Schlaf. Garmin-Schlafdaten erscheinen, wenn in der Garmin-Connect-App die
              Synchronisation mit Health Connect aktiviert ist. Alle Dino-Daten bleiben auf deinem Handy.
            </p>
            <div className="row">
              {settings.healthConnected && settings.healthSleep ? (
                <button type="button" className="btn" onClick={actions.disconnectHealth}>Trennen</button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => void connect()} disabled={busy}>
                  {settings.healthConnected ? 'Schlaf freigeben' : 'Schritte & Schlaf freigeben'}
                </button>
              )}
              <button type="button" className="btn" onClick={() => void healthService.openHealthConnectSettings()}>
                Health Connect öffnen
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>🔔 Erinnerungen</h2>
        <p className="muted">
          {dino.name} meldet sich mit einer Sprechblase, wenn die App offen ist. Zusätzlich kann dich das Handy erinnern.
        </p>
        <div className="toggle-row toggle-row--compact">
          <div>
            <strong>Erinnerungen aktivieren</strong>
            <p className="muted">
              {notificationService.isSupported()
                ? 'Benachrichtigungen auch, wenn die App geschlossen ist.'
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
              Mo–Fr, {REMINDERS.desk.startHour}–{REMINDERS.desk.endHour} Uhr: nach {REMINDERS.desk.inactiveMinutes} Minuten
              ohne Bewegung. Gilt für Sprechblase und Benachrichtigung.
            </p>
          </div>
          <label className="switch">
            <input type="checkbox" checked={settings.officeReminders} onChange={(e) => actions.setOfficeReminders(e.target.checked)} />
            <span className="switch__slider" />
          </label>
        </div>
        <ul className="rules">
          <li>🍎 {pad(REMINDERS.fruit.hour, REMINDERS.fruit.minute)} Uhr: Snack-Erinnerung, falls noch kein Obst/Gemüse geloggt ist.</li>
          <li>
            👟 {pad(REMINDERS.walk.hour, REMINDERS.walk.minute)} Uhr: Spaziergang-Impuls unter {fmt(REMINDERS.walk.belowSteps)} Schritten.
          </li>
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
        <button type="button" className="btn btn--danger" onClick={reset}>Dino zurücksetzen</button>
      </section>

      <section className="card">
        <div className="toggle-row">
          <div>
            <h2>🛠 Dev-Modus</h2>
            <p className="muted">Schritte, Schlaf, Tage und Nacht simulieren, um alle Stufen & Posen zu testen.</p>
          </div>
          <label className="switch">
            <input type="checkbox" checked={settings.devMode} onChange={(e) => actions.setDevMode(e.target.checked)} />
            <span className="switch__slider" />
          </label>
        </div>
        {settings.devMode && <DevTools actions={actions} settings={settings} sleepMinutes={dino.today.simulatedSleepMinutes} />}
      </section>

      <section className="card">
        <h2>📖 So funktioniert's</h2>
        <ul className="rules">
          <li>
            Ab {fmt(STAGE_STEPS.cracked)} Schritten bekommt das Ei einen Riss, ab {fmt(STAGE_STEPS.hatchling)} schlüpft der
            Dino, ab {fmt(STAGE_STEPS.toddler)} macht er seine ersten Schritte.
          </li>
          <li>Teenager ab {fmt(STAGE_XP.teen)} XP, ausgewachsen ab {fmt(STAGE_XP.adult)} XP.</li>
          <li>Tagesziel: {fmt(DAILY_STEP_GOAL)} Schritte – bringt Bonus-XP und einen Freudensprung.</li>
          <li>Obst/Gemüse und Workouts geben Gesundheit und XP.</li>
          <li>
            Ab {SLEEP.goodMinutes / 60} h Schlaf startet dein Dino mit 100 % Energie. Nach kurzen Nächten ist er verschlafen,
            bis du rund {fmt(ENERGY.fullRecoverySteps)} Schritte gegangen bist.
          </li>
          <li>Von {NIGHT.startHour}:00 bis {NIGHT.endHour}:00 Uhr schläft dein Dino.</li>
          <li>Mehrere Tage unter dem Ziel machen deinen Dino schlapp und schliesslich krank.</li>
        </ul>
      </section>
    </main>
  );
}
