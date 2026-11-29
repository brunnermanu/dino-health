import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { treasureById } from '../domain/catalog/expeditions';
import type { BehaviorTrigger } from '../behavior/useDinoBehavior';
import { DinoScene } from '../components/DinoScene';
import type { Buff } from '../components/dino/Effects';
import { PALETTES } from '../components/dino/palette';
import { LuckyEggButton, LuckyEggModal } from '../components/LuckyEgg';
import { RunnerGame } from '../components/minigame/RunnerGame';
import { RelaxButton } from '../components/RelaxButton';
import { DevTools } from '../components/ui/DevTools';
import { Lock, usePaywall } from '../components/ui/Paywall';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatDayShort } from '../domain/date';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import { isSkin, shopItemById } from '../domain/catalog/shop';
import { FRUIT_GOAL, LUCKY_EGG, MINIGAME, WORKOUT } from '../domain/rules';
import { MOOD_LABELS, NEXT_STAGE_TEXT, STAGE_LABELS, speciesInfo } from '../domain/species';
import type { ReminderKind, Settings, WorkoutTier } from '../domain/types';
import { activeReminder, reminderText } from '../reminders/reminderService';
import type { BubbleContent } from '../components/SpeechBubble';
import type { SyncStatus, useAppStore } from '../state/useAppStore';
import { useIsNight } from '../state/useIsNight';
import type { Tab } from '../App';

interface DashboardProps {
  store: ReturnType<typeof useAppStore>;
  onToast: (message: string) => void;
  onNavigate: (tab: Tab) => void;
  now: Date;
  /** Treasure chest animation (rendered inside the scene). */
  reveal: ReactNode;
}

const fmt = (n: number) => n.toLocaleString('de-CH');

const formatSleep = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, '0')} min`;

export function Dashboard({ store, onToast, onNavigate, now, reveal }: DashboardProps) {
  const { data, actions, devTools, syncStatus } = store;
  const dino = data.dino!;
  const { settings, profile } = data;
  const paywall = usePaywall();
  const [buff, setBuff] = useState<{ type: Buff; key: number } | null>(null);
  const [trigger, setTrigger] = useState<BehaviorTrigger | null>(null);
  const night = useIsNight(devTools ? settings.devTimeOfDay : 'auto');
  /** Dev mode: show a specific bubble regardless of the conditions. */
  const [forcedReminder, setForcedReminder] = useState<ReminderKind | null>(null);
  const [loot, setLoot] = useState<Game.LuckyLoot | null>(null);
  const [playing, setPlaying] = useState(false);

  const stage = Dino.stageOf(dino);
  const mood = Dino.moodOf(dino, now);
  const progress = Dino.stageProgress(dino);
  const steps = Dino.daySteps(dino.today);
  const energy = Dino.displayEnergy(dino);
  const health = Dino.displayHealth(dino);
  const sleep = Dino.daySleep(dino.today);
  const egg = stage === 'egg' || stage === 'cracked';
  const adult = stage === 'adult';
  const resting = Dino.isResting(dino, now);
  const workout = Dino.workoutMinutes(dino.today);
  const syncedTier = Dino.syncedTier(dino.today);

  const fire = (kind: BehaviorTrigger['kind']) => setTrigger((t) => ({ kind, key: (t?.key ?? 0) + 1 }));

  // ---- Expedition (lives right here on the home screen) ----
  const expedition = Game.currentExpedition(data);
  useEffect(() => {
    if (reveal) fire('celebrate');
  }, [reveal]);
  // The landscape stays while exploring and during the reveal.
  const landscape = expedition && (expedition.status === 'active' || reveal) ? expedition.expedition : null;
  const canStartExpedition = adult && !expedition && Game.canStartExpedition(data).ok;

  // New steps → the egg wobbles / the dino notices.
  const prevSteps = useRef(steps);
  useEffect(() => {
    if (steps > prevSteps.current) fire('nudge');
    prevSteps.current = steps;
  }, [steps]);

  // Daily activity goal reached (steps or 60-min workout) → jump for joy (once per day, survives reloads).
  const goalDone = Dino.activityGoalReached(dino.today);
  useEffect(() => {
    if (goalDone && !dino.today.goalCelebrated) {
      actions.markGoalCelebrated();
      fire('celebrate');
      onToast(`🎉 Tagesziel erreicht! ${dino.name} ist ausser sich vor Freude!`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalDone, dino.today.goalCelebrated]);

  // Rest-day token earned by a step milestone.
  const earned = dino.today.restTokenEarned;
  const earnedRef = useRef(earned);
  useEffect(() => {
    if (earned && !earnedRef.current) onToast('🌴 Schritt-Meilenstein! Du hast dir eine Ruhetag-Marke verdient.');
    earnedRef.current = earned;
  }, [earned, onToast]);

  const reward = (type: Buff, rewarded: boolean, yes: string, no: string) => {
    setBuff({ type, key: Date.now() });
    if (rewarded) fire('celebrate');
    onToast(rewarded ? yes : no);
  };

  const onFruit = () => {
    const portion = dino.today.fruit + 1;
    reward(
      'fruit',
      actions.logFruit(),
      portion === FRUIT_GOAL
        ? `🥦 Früchte-Ziel geschafft! ${FRUIT_GOAL} Portionen – Bonuspunkte!`
        : portion > FRUIT_GOAL
          ? `🍎 Extra-Portion! Zusatzpunkte für ${dino.name}.`
          : `🍎 ${dino.name} freut sich über die Vitamine! (${portion}/${FRUIT_GOAL})`,
      'Tageslimit für Obst-Punkte erreicht – trotzdem super! 🥦',
    );
  };
  const onStretch = () =>
    reward('workout', actions.logStretch(), `🧘 ${dino.name} streckt sich mit dir!`, 'Tageslimit für Stretching-Punkte erreicht – stark! 🧘');
  const onWorkout = (tier: WorkoutTier) => {
    const next: WorkoutTier = dino.today.workoutMinutes === tier ? 0 : tier;
    actions.setWorkout(next);
    if (next > 0) {
      setBuff({ type: 'workout', key: Date.now() });
      fire('celebrate');
      onToast(next >= WORKOUT.goalMinutes ? `💪 ${next} Minuten! Das Aktivitätsziel ist erfüllt – ${dino.name} bleibt topfit.` : `💪 ${next} Minuten Workout eingetragen!`);
    }
  };

  const openLuckyEgg = () => {
    const result = actions.openLuckyEgg();
    if (result) {
      fire('celebrate');
      setLoot(result);
    }
  };

  const startMinigame = () => {
    if (!Game.canPlayMinigame(data)) return paywall('minigame');
    setPlaying(true);
  };

  // ---- Reminder speech bubble ----
  const reminder = night || resting ? null : (forcedReminder ?? activeReminder({ dino, now, office: settings.officeReminders }));
  const bubble: BubbleContent | null = reminder
    ? {
        kind: reminder,
        text: reminderText(reminder, dino.name).bubble,
        actionLabel: reminderText(reminder, dino.name).action,
        onAction: () => {
          setForcedReminder(null);
          if (reminder === 'fruit') onFruit();
          else if (reminder === 'desk') onStretch();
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

  const stepGoal = dino.today.stepGoal;
  const stageHint =
    progress.next === null
      ? 'Voll ausgewachsen – ein echtes Kraftpaket!'
      : `Noch ${fmt(progress.remaining)} Schritte ${NEXT_STAGE_TEXT[progress.next]}`;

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
  const skin = dino.equipped.skin ? shopItemById(dino.equipped.skin) : undefined;
  const palette = isSkin(skin) ? skin.palette : PALETTES[dino.species];
  const lucky = Game.luckyEggAvailable(data);
  const snacks = Object.entries(profile.inventory).filter(([, n]) => n > 0);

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
          {profile.gems > 0 && <span className="badge badge--gems" title="Edelsteine">💎 {profile.gems}</span>}
        </div>
      </header>

      {resting && <p className="banner banner--relax">🌴 Ruhetag bis morgen 06:00 Uhr – {dino.name} schlürft einen kühlen Drink in der Hängematte.</p>}

      <section className="dino-stage">
        <DinoScene
          species={dino.species}
          stage={stage}
          mood={mood}
          night={night}
          hatchProgress={progress.ratio}
          trigger={trigger}
          buff={buff}
          title={`${dino.name}: ${moodText}`}
          bubble={bubble}
          equipped={adult ? dino.equipped : {}}
          backgroundDinos={Game.backgroundDinos(data)}
          now={now}
          expedition={landscape}
          overlay={reveal}
          decor={lucky && !night ? <LuckyEggButton onOpen={openLuckyEgg} /> : null}
        />
        <div className="dino-stage__info">
          <p className="dino-stage__mood">{moodText}</p>
          <span className="pill">{stageHint}</span>
        </div>
      </section>

      <section className="card bars">
        {expedition && <ExpeditionBar view={expedition} onAbandon={actions.abandonExpedition} />}
        {canStartExpedition && (
          <button type="button" className="expedition-cta" onClick={actions.openExpeditionPicker}>
            🧭 Auf Expedition gehen?
          </button>
        )}
        {!adult && !egg && <p className="bar__note">🔒 Gadgets & Expeditionen gibt’s, sobald {dino.name} ausgewachsen ist.</p>}
        <ProgressBar tone="steps" icon="👣" label="Schritte heute" value={steps} max={stepGoal} />
        {!dino.today.luckyEggOpened && steps < LUCKY_EGG.steps && (
          <p className="bar__note">🎁 Noch {fmt(LUCKY_EGG.steps - steps)} Schritte bis zum Glücks-Ei</p>
        )}
        <div>
          <ProgressBar tone="energy" icon="⚡" label="Energie" value={energy} max={100} valueLabel={`${energy}%`} />
          <p className="bar__note">
            {sleep === null
              ? `😴 Keine Schlafdaten – Start mit ${Dino.morningEnergy(dino)} %. Früchte, Schritte & Workouts füllen auf.`
              : `😴 Letzte Nacht: ${formatSleep(sleep)}${Dino.isGroggy(dino) ? ' – ein Spaziergang macht wach!' : ''}`}
          </p>
        </div>
        <ProgressBar tone="health" icon="❤️" label="Gesundheit" value={health} max={100} valueLabel={`${health}%`} />
        {progress.next ? (
          <div>
            <ProgressBar
              tone="xp"
              icon="🌱"
              label={`Wachstum: ${STAGE_LABELS[stage]} → ${STAGE_LABELS[progress.next]}`}
              value={progress.current}
              max={progress.target}
              valueLabel={`${fmt(progress.current)} / ${fmt(progress.target)}`}
            />
            <p className="bar__note">
              🐾 Noch <strong>{fmt(progress.remaining)}</strong> Schritte {NEXT_STAGE_TEXT[progress.next]} · {fmt(Dino.lifetimeSteps(dino))} Schritte gesammelt
            </p>
          </div>
        ) : (
          <p className="bar__note">🌳 {dino.name} ist ausgewachsen – {fmt(Dino.lifetimeSteps(dino))} Schritte gesammelt.</p>
        )}
      </section>

      <section className="card goals">
        <h2>Tagesziele</h2>
        <div className="goal-row">
          <button type="button" className="quick quick--fruit" onClick={onFruit}>
            <span className="quick__icon" aria-hidden>🍎</span>
            <span className="quick__label">Obst/Gemüse +1</span>
            <span className="quick__count">
              {dino.today.fruit}/{FRUIT_GOAL} {dino.today.fruit >= FRUIT_GOAL ? '✓' : ''}
              {dino.today.fruit > FRUIT_GOAL ? ` · +${dino.today.fruit - FRUIT_GOAL} extra` : ''}
            </span>
          </button>
          <button type="button" className="quick quick--workout" onClick={onStretch}>
            <span className="quick__icon" aria-hidden>🧘</span>
            <span className="quick__label">Stretching</span>
            <span className="quick__count">{Dino.stretchCount(dino.today)} heute</span>
          </button>
        </div>
        {dino.today.fruit > 0 && (
          <button type="button" className="link goals__undo" onClick={actions.undoFruit}>
            Portion zurücknehmen
          </button>
        )}

        <div className="workout">
          <span className="workout__label">
            💪 Workout heute: <strong>{workout ? `${Math.round(workout)} min` : '–'}</strong>
            {syncedTier > 0 && <span className="pill pill--small pill--synced">✓ Health Connect · +Bonus</span>}
          </span>
          <div className="workout__tiers" role="group" aria-label="Workout eintragen">
            {WORKOUT.tiers.map((tier) => {
              const verified = syncedTier >= tier;
              const active = dino.today.workoutMinutes === tier || verified;
              return (
                <button
                  key={tier}
                  type="button"
                  className={`chip ${active ? 'chip--active' : ''}`}
                  disabled={verified}
                  aria-pressed={active}
                  onClick={() => onWorkout(tier)}
                >
                  {tier} min{tier === 45 ? ' ⭐' : tier === 60 ? ' 🏆' : ''}
                </button>
              );
            })}
          </div>
          <p className="bar__note">
            Ein 60-Minuten-Workout erfüllt das Aktivitätsziel – auch bei wenig Schritten. Expeditionen zählen nur Schritte.
          </p>
        </div>
      </section>

      {(snacks.length > 0 || profile.minigameUnlocked) && (
        <section className="card extras">
          {snacks.map(([id, count]) => {
            const item = shopItemById(id);
            if (!item || item.category !== 'food') return null;
            return (
              <button
                key={id}
                type="button"
                className="chip"
                onClick={() => {
                  const result = actions.feed(id);
                  if (result.ok) setBuff({ type: 'fruit', key: Date.now() });
                  onToast(result.ok ? `${item.emoji} ${dino.name} futtert ${item.name}!` : result.reason);
                }}
              >
                {item.emoji} Füttern ×{count}
              </button>
            );
          })}
          {profile.minigameUnlocked && (
            <button type="button" className="chip" onClick={startMinigame}>
              🕹️ Dino-Sprint {!Game.canPlayMinigame(data) && <Lock />}
              {dino.today.minigameCoins > 0 && ` · ${dino.today.minigameCoins}/${MINIGAME.maxCoinsPerDay} 🪙`}
            </button>
          )}
        </section>
      )}

      {profile.relaxTokens > 0 && !resting && !goalDone && (
        <section className="card relax-card relax-card--inline">
          <span>🌴 {profile.relaxTokens}× Ruhetag-Marke – heute ein Ruhetag?</span>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}

      {import.meta.env.DEV && devTools && (
        <section className="card card--dev">
          <h2>🛠 Dev-Profil</h2>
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
              const done = day ? day.goalReached : goalDone;
              return (
                <div key={day?.date ?? 'today'} className="history__day">
                  <div className="history__bar">
                    <div
                      className={`history__fill ${done ? 'history__fill--done' : ''}`}
                      style={{ height: `${Math.min(100, (s / stepGoal) * 100)}%` }}
                    />
                  </div>
                  <span>{day ? formatDayShort(day.date) : 'Heute'}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <SyncLine settings={settings} status={syncStatus} onRefresh={() => void actions.refresh()} />

      {loot && (
        <LuckyEggModal
          loot={loot}
          onClose={() => setLoot(null)}
          onPlay={() => {
            setLoot(null);
            startMinigame();
          }}
        />
      )}
      {playing && (
        <RunnerGame
          color={palette.body}
          accent={palette.accent}
          highScore={profile.minigameHighScore}
          onGameOver={(score, coins) => {
            const granted = actions.recordMinigameRun(score, coins);
            if (granted > 0) onToast(`🪙 +${granted} Münzen aus dem Dino-Sprint!`);
          }}
          onClose={() => setPlaying(false)}
        />
      )}
    </main>
  );
}

/** Secondary progress bar for the running expedition (steps of all days add up). */
function ExpeditionBar({ view, onAbandon }: { view: Game.ExpeditionView; onAbandon: () => void }) {
  const { expedition, steps, status, treasureId, startDate } = view;
  const [dark, light] = expedition.theme;
  const remaining = Math.max(0, expedition.steps - steps);
  const abandon = () => {
    if (window.confirm(`Expedition „${expedition.name}“ wirklich abbrechen? Die gesammelten Schritte gehen verloren.`)) onAbandon();
  };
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
      {status === 'active' && (
        <p className="bar__note">
          {startDate === view.today ? 'Heute gestartet' : `Seit ${formatDayShort(startDate)} unterwegs`} – die Schritte zählen über mehrere Tage.{' '}
          <button type="button" className="link" onClick={abandon}>
            Abbrechen
          </button>
        </p>
      )}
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
