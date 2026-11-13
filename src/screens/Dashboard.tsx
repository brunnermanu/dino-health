import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TreasureReveal } from '../components/TreasureReveal';
import { treasureById, type Treasure } from '../domain/catalog/expeditions';
import type { BehaviorTrigger } from '../behavior/useDinoBehavior';
import { DinoScene } from '../components/DinoScene';
import type { Buff } from '../components/dino/Effects';
import { DevTools } from '../components/ui/DevTools';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatDayShort } from '../domain/date';
import * as Dino from '../domain/dino';
import { DAILY_LIMITS, DAILY_STEP_GOAL } from '../domain/rules';
import { MOOD_LABELS, STAGE_LABELS, speciesInfo } from '../domain/species';
import type { AppData, DinoState, ReminderKind, Settings } from '../domain/types';
import * as Game from '../domain/game';
import { RelaxButton } from '../components/RelaxButton';
import { activeReminder, reminderText } from '../reminders/reminderService';
import { useNow } from '../state/useNow';
import type { BubbleContent } from '../components/SpeechBubble';
import type { AppActions, SyncStatus } from '../state/useAppStore';
import { useIsNight } from '../state/useIsNight';

interface DashboardProps {
  dino: DinoState;
  settings: Settings;
  syncStatus: SyncStatus;
  actions: AppActions;
  onToast: (message: string) => void;
  /** Whole app state (profile: coins, relax tokens, expedition, ancestors) */
  data: AppData;
  onNavigate: (tab: 'museum' | 'shop') => void;
}

const fmt = (n: number) => n.toLocaleString('de-CH');

const formatSleep = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, '0')} min`;

export function Dashboard({ dino, settings, syncStatus, actions, onToast, data, onNavigate }: DashboardProps) {
  const [buff, setBuff] = useState<{ type: Buff; key: number } | null>(null);
  const [trigger, setTrigger] = useState<BehaviorTrigger | null>(null);
  const night = useIsNight(settings.devMode ? settings.devTimeOfDay : 'auto');
  const now = useNow();
  /** Dev mode: show a specific bubble regardless of the conditions. */
  const [forcedReminder, setForcedReminder] = useState<ReminderKind | null>(null);

  const stage = Dino.stageOf(dino);
  const mood = Dino.moodOf(dino);
  const progress = Dino.stageProgress(dino);
  const steps = Dino.daySteps(dino.today);
  const energy = Dino.displayEnergy(dino);
  const sleep = Dino.daySleep(dino.today);
  const egg = stage === 'egg' || stage === 'cracked';

  const fire = (kind: BehaviorTrigger['kind']) => setTrigger((t) => ({ kind, key: (t?.key ?? 0) + 1 }));

  // ---- Expedition (lives right here on the home screen) ----
  const expedition = Game.todaysExpedition(data);
  const [reveal, setReveal] = useState<{ treasure: Treasure; coins: number; duplicate: boolean; name: string } | null>(null);
  const claimedRef = useRef<string | null>(null);
  const expeditionKey = expedition ? `${expedition.expedition.id}@${data.profile.expedition?.date}` : null;
  const readyToClaim = !!expedition && expedition.done && expedition.status === 'active';

  // Goal reached → the dino finds a treasure chest right here.
  useEffect(() => {
    if (!readyToClaim || !expedition || claimedRef.current === expeditionKey) return;
    claimedRef.current = expeditionKey;
    const result = actions.claimExpedition();
    if (result.treasure) {
      setReveal({ treasure: result.treasure, coins: result.coins, duplicate: result.duplicate, name: expedition.expedition.name });
      fire('celebrate');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyToClaim, expeditionKey]);

  // The landscape stays while exploring and during the reveal.
  const landscape = expedition && (expedition.status === 'active' || reveal) ? expedition.expedition : null;
  const canStartExpedition = stage === 'adult' && !expedition && Game.canStartExpedition(data, now, settings.devMode).ok;

  // New steps → the egg wobbles / the dino notices.
  const prevSteps = useRef(steps);
  useEffect(() => {
    if (steps > prevSteps.current) fire('nudge');
    prevSteps.current = steps;
  }, [steps]);

  // Daily goal reached → jump for joy (once per day, survives reloads).
  const goalDone = Dino.goalReached(dino.today);
  useEffect(() => {
    if (goalDone && !dino.today.goalCelebrated) {
      actions.markGoalCelebrated();
      fire('celebrate');
      onToast(`🎉 Tagesziel erreicht! ${dino.name} ist ausser sich vor Freude!`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalDone, dino.today.goalCelebrated]);

  const reward = (type: Buff, rewarded: boolean, yes: string, no: string) => {
    setBuff({ type, key: Date.now() });
    if (rewarded) fire('celebrate');
    onToast(rewarded ? yes : no);
  };

  const onFruit = () =>
    reward('fruit', actions.logFruit(), `🍎 ${dino.name} freut sich über die Vitamine!`, 'Tagesbonus für Obst erreicht – trotzdem super! 🥦');
  const onWorkout = () =>
    reward('workout', actions.logWorkout(), `💪 ${dino.name} fühlt sich stärker!`, 'Tagesbonus für Workouts erreicht – stark! 💪');

  // ---- Reminder speech bubble ----
  const reminder = night ? null : (forcedReminder ?? activeReminder({ dino, now, office: settings.officeReminders }));
  const bubble: BubbleContent | null = reminder
    ? {
        kind: reminder,
        text: reminderText(reminder, dino.name).bubble,
        actionLabel: reminderText(reminder, dino.name).action,
        onAction: () => {
          setForcedReminder(null);
          if (reminder === 'fruit') onFruit();
          else if (reminder === 'desk') onWorkout();
          else {
            actions.snoozeReminder('walk');
            onToast(`👟 Viel Spass! ${dino.name} freut sich auf jeden Schritt.`);
          }
        },
        onLater: () => {
          setForcedReminder(null);
          actions.snoozeReminder(reminder);
        },
      }
    : null;

  const stageHint =
    progress.next === null
      ? 'Voll ausgewachsen – ein echtes Kraftpaket!'
      : progress.unit === 'steps'
        ? `Noch ${fmt(progress.target - progress.current)} Schritte bis: ${STAGE_LABELS[progress.next]}`
        : `Noch ${fmt(progress.target - progress.current)} XP bis: ${STAGE_LABELS[progress.next]}`;

  const moodText = night
    ? egg
      ? 'Das Ei ruht im Mondschein …'
      : `${dino.name} schläft tief und fest 💤`
    : egg
      ? stage === 'egg'
        ? 'Das Ei wartet auf deine Schritte …'
        : 'Es knackt und bewegt sich im Ei!'
      : MOOD_LABELS[mood];

  const week = dino.history.slice(-6);

  return (
    <main className="screen dashboard">
      <header className="dash-header">
        <div>
          <h1>{dino.name}</h1>
          <span className="muted">
            {speciesInfo(dino.species).label} · {STAGE_LABELS[stage]}
          </span>
        </div>
        <div className="dash-header__badges">
          <span className="badge" title="Stärke-Level">⚡ Lvl {Dino.level(dino)}</span>
          {dino.streak > 0 && <span className="badge badge--streak" title="Tage in Folge">🔥 {dino.streak}</span>}
          <button type="button" className="badge badge--coins" title="Dino-Münzen" onClick={() => onNavigate('shop')}>
            🪙 {fmt(Game.coinBalance(data))}
          </button>
        </div>
      </header>

      {dino.today.relaxDay && (
        <p className="banner banner--relax">🌴 Relax-Day: Heute zählt kein Schrittziel – {dino.name} bleibt trotzdem fit.</p>
      )}

      <section className="dino-stage">
        <DinoScene
          species={dino.species}
          stage={stage}
          mood={mood}
          night={night}
          hatchProgress={progress.unit === 'steps' ? progress.ratio : 1}
          trigger={trigger}
          buff={buff}
          title={`${dino.name}: ${moodText}`}
          bubble={bubble}
          equipped={dino.equipped}
          ancestors={data.profile.ancestors}
          expedition={landscape}
          overlay={
            reveal && (
              <TreasureReveal
                treasure={reveal.treasure}
                coins={reveal.coins}
                duplicate={reveal.duplicate}
                expeditionName={reveal.name}
                onClose={() => setReveal(null)}
                onMuseum={() => {
                  setReveal(null);
                  onNavigate('museum');
                }}
              />
            )
          }
        />
        <div className="dino-stage__info">
          <p className="dino-stage__mood">{moodText}</p>
          <span className="pill">{stageHint}</span>
        </div>
      </section>

      <section className="card bars">
        {expedition && <ExpeditionBar view={expedition} />}
        {canStartExpedition && (
          <button type="button" className="expedition-cta" onClick={actions.openExpeditionPicker}>
            🧭 Heute doch noch auf Expedition?
          </button>
        )}
        <ProgressBar tone="steps" icon="👣" label="Schritte heute" value={steps} max={DAILY_STEP_GOAL} />
        <div>
          <ProgressBar tone="energy" icon="⚡" label="Energie" value={energy} max={100} valueLabel={`${energy}%`} />
          <p className="bar__note">
            {sleep === null
              ? '😴 Keine Schlafdaten für letzte Nacht'
              : `😴 Letzte Nacht: ${formatSleep(sleep)}${Dino.isGroggy(dino) ? ' – ein Spaziergang macht wach!' : ''}`}
          </p>
        </div>
        <ProgressBar tone="health" icon="❤️" label="Gesundheit" value={dino.health} max={100} valueLabel={`${dino.health}%`} />
        <ProgressBar
          tone="xp"
          icon="⭐"
          label={progress.next ? `Bis ${STAGE_LABELS[progress.next]}` : 'XP gesamt'}
          value={progress.current}
          max={progress.target}
          valueLabel={
            progress.next
              ? `${fmt(progress.current)} / ${fmt(progress.target)} ${progress.unit === 'steps' ? 'Schritte' : 'XP'}`
              : `${fmt(Dino.totalXp(dino))} XP`
          }
        />
      </section>

      <section className="quick-actions">
        <button type="button" className="quick quick--fruit" onClick={onFruit}>
          <span className="quick__icon" aria-hidden>🍎</span>
          <span className="quick__label">Obst/Gemüse +1</span>
          <span className="quick__count">{Math.min(dino.today.fruit, DAILY_LIMITS.fruit)}/{DAILY_LIMITS.fruit} heute</span>
        </button>
        <button type="button" className="quick quick--workout" onClick={onWorkout}>
          <span className="quick__icon" aria-hidden>🧘</span>
          <span className="quick__label">Workout/Stretching</span>
          <span className="quick__count">{Math.min(dino.today.workouts, DAILY_LIMITS.workouts)}/{DAILY_LIMITS.workouts} heute</span>
        </button>
      </section>

      {data.profile.relaxTokens > 0 && !dino.today.relaxDay && !goalDone && (
        <section className="card relax-card relax-card--inline">
          <span>🫐 {data.profile.relaxTokens}× Relax-Day verfügbar – heute ein Ruhetag?</span>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}

      {settings.devMode && (
        <section className="card card--dev">
          <h2>🛠 Dev-Modus</h2>
          <DevTools
            actions={actions}
            settings={settings}
            sleepMinutes={dino.today.simulatedSleepMinutes}
            onCelebrate={() => fire('celebrate')}
            onShowReminder={setForcedReminder}
            dinoName={dino.name}
            compact
          />
        </section>
      )}

      <section className="card">
        <h2>Letzte Tage</h2>
        {week.length === 0 ? (
          <p className="muted">Hier erscheint dein Verlauf, sobald der erste Tag abgeschlossen ist.</p>
        ) : (
          <div className="history">
            {[...week, null].map((day) => {
              const s = day ? day.steps : steps;
              const done = day ? day.goalReached : s >= DAILY_STEP_GOAL;
              return (
                <div key={day?.date ?? 'today'} className="history__day">
                  <div className="history__bar">
                    <div
                      className={`history__fill ${done ? 'history__fill--done' : ''}`}
                      style={{ height: `${Math.min(100, (s / DAILY_STEP_GOAL) * 100)}%` }}
                    />
                  </div>
                  <span>{day ? formatDayShort(day.date) : 'Heute'}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <SyncLine settings={settings} status={syncStatus} onRefresh={actions.refresh} />
    </main>
  );
}

/** Secondary progress bar for today's expedition, in the expedition's colours. */
function ExpeditionBar({ view }: { view: Game.ExpeditionView }) {
  const { expedition, steps, status, treasureId } = view;
  const [dark, light] = expedition.theme;
  const remaining = Math.max(0, expedition.steps - steps);
  return (
    <div className="expedition-bar" style={{ '--exp-a': dark, '--exp-b': light } as CSSProperties}>
      <ProgressBar
        tone="expedition"
        icon={expedition.emoji}
        label={`Expedition: ${expedition.name}`}
        value={Math.min(steps, expedition.steps)}
        max={expedition.steps}
        valueLabel={status === 'active' ? (remaining ? `noch ${fmt(remaining)}` : 'geschafft!') : '✓'}
      />
      {status === 'claimed' && treasureId && (
        <p className="bar__note">🎁 Mitgebracht: {treasureById(treasureId)?.name} – jetzt im Museum ausgestellt.</p>
      )}
    </div>
  );
}

function SyncLine({ settings, status, onRefresh }: { settings: Settings; status: SyncStatus; onRefresh: () => void }) {
  if (!settings.healthConnected) {
    return <p className="sync muted">Health Connect nicht verbunden – siehe Einstellungen.</p>;
  }
  const text =
    status.state === 'syncing'
      ? 'Synchronisiere …'
      : status.state === 'ok'
        ? `Health Connect · ${status.at.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })}`
        : status.state === 'error'
          ? status.message
          : 'Health Connect verbunden';
  return (
    <p className="sync muted">
      {text}
      <button type="button" className="link" onClick={onRefresh} disabled={status.state === 'syncing'}>
        Aktualisieren
      </button>
    </p>
  );
}
