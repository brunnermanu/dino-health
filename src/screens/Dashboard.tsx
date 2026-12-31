import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { treasureById } from '../domain/catalog/expeditions';
import type { BehaviorTrigger } from '../behavior/useDinoBehavior';
import { DinoScene } from '../components/DinoScene';
import type { Buff } from '../components/dino/Effects';
import { PALETTES } from '../components/dino/palette';
import { LuckyEggButton, LuckyEggModal } from '../components/LuckyEgg';
import { GameHub } from '../components/minigame/GameHub';
import { RelaxButton } from '../components/RelaxButton';
import { DevTools } from '../components/ui/DevTools';
import { usePaywall } from '../components/ui/Paywall';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatDayShort } from '../domain/date';
import * as Dino from '../domain/dino';
import * as Game from '../domain/game';
import { isSkin, shopItemById } from '../domain/catalog/shop';
import { FRUIT_GOAL, LUCKY_EGG, MINIGAME, WORKOUT } from '../domain/rules';
import { fmt, formatTime, t } from '../i18n';
import { growthLevel, progressDays } from '../domain/season';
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
      onToast(t('dashboard.toast.goal', { name: dino.name }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalDone, dino.today.goalCelebrated]);

  // Rest-day token earned by a step milestone.
  const earned = dino.today.restTokenEarned;
  const earnedRef = useRef(earned);
  useEffect(() => {
    if (earned && !earnedRef.current) onToast(t('dashboard.toast.restToken'));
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
        ? t('dashboard.toast.fruitGoal', { goal: FRUIT_GOAL })
        : portion > FRUIT_GOAL
          ? t('dashboard.toast.fruitExtra', { name: dino.name })
          : t('dashboard.toast.fruit', { name: dino.name, portion, goal: FRUIT_GOAL }),
      t('dashboard.toast.fruitLimit'),
    );
  };
  const onStretch = () => reward('workout', actions.logStretch(), t('dashboard.toast.stretch', { name: dino.name }), t('dashboard.toast.stretchLimit'));
  /** One workout per day: once anything is recorded (manual or Health Connect) the buttons are locked. */
  const workoutLocked = Dino.workoutLogged(dino.today);
  const onWorkout = (tier: WorkoutTier) => {
    if (workoutLocked) return;
    actions.setWorkout(tier);
    setBuff({ type: 'workout', key: Date.now() });
    fire('celebrate');
    onToast(
      tier >= WORKOUT.goalMinutes
        ? t('dashboard.toast.workoutFull', { minutes: tier, name: dino.name })
        : t('dashboard.toast.workout', { minutes: tier, percent: Math.round((tier / WORKOUT.goalMinutes) * 100) }),
    );
  };

  const openLuckyEgg = () => {
    const result = actions.openLuckyEgg();
    if (result) {
      fire('celebrate');
      setLoot(result);
    }
  };

  const openArcade = () => setPlaying(true);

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
            onToast(t('dashboard.toast.walk', { name: dino.name }));
          }
        },
        onLater: () => {
          setForcedReminder(null);
          actions.snoozeReminder(reminder);
        },
      }
    : null;

  const stepGoal = dino.today.stepGoal;
  const goalRatio = Dino.goalProgress(dino.today);
  const share = Dino.workoutShare(dino.today);
  const missing = Dino.stepsToGoal(dino.today);
  const stageHint =
    progress.next === null
      ? t('dashboard.stage.adult')
      : t('dashboard.stage.remaining', { steps: progress.remaining, next: NEXT_STAGE_TEXT[progress.next] });

  const moodText = night
    ? egg
      ? t('dashboard.mood.eggNight')
      : t('dashboard.mood.sleeping', { name: dino.name })
    : egg
      ? stage === 'egg'
        ? t('dashboard.mood.egg')
        : t('dashboard.mood.cracked')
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
          <span className="badge" title={t('dashboard.badge.level')}>⚡ {t('dashboard.badge.lvl', { level: Dino.level(dino) })}</span>
          {dino.streak > 0 && <span className="badge badge--streak" title={t('dashboard.badge.streak')}>🔥 {dino.streak}</span>}
          <button type="button" className="badge badge--coins" title={t('dashboard.badge.coins')} onClick={() => onNavigate('shop')}>
            🪙 {fmt(Game.coinBalance(data))}
          </button>
          {profile.gems > 0 && <span className="badge badge--gems" title={t('dashboard.badge.gems')}>💎 {profile.gems}</span>}
        </div>
      </header>

      {resting && <p className="banner banner--relax">{t('dashboard.resting', { name: dino.name })}</p>}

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
          season={(devTools && settings.devSeason) || undefined}
          growth={devTools && settings.devGrowth != null ? settings.devGrowth : growthLevel(progressDays(data))}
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
            {t('dashboard.expeditionCta')}
          </button>
        )}
        {!adult && !egg && <p className="bar__note">{t('dashboard.lockedUntilAdult', { name: dino.name })}</p>}
        {/* Daily goal: steps + workout share (60 min = 100 %, 45 = 75 %, 30 = 50 %). */}
        <ProgressBar
          tone="steps"
          icon="👣"
          label={t('dashboard.stepsToday')}
          value={Math.round(goalRatio * 1000)}
          max={1000}
          valueLabel={`${fmt(steps)} / ${fmt(stepGoal)}`}
        />
        {share > 0 && (
          <p className="bar__note">
            {goalDone
              ? t('dashboard.workoutShareDone', { percent: Math.round(share * 100) })
              : t('dashboard.workoutShare', { percent: Math.round(share * 100), steps: missing })}
          </p>
        )}
        {!dino.today.luckyEggOpened && steps < LUCKY_EGG.steps && (
          <p className="bar__note">{t('dashboard.luckyEggIn', { steps: LUCKY_EGG.steps - steps })}</p>
        )}
        <div>
          <ProgressBar tone="energy" icon="⚡" label={t('dashboard.energy')} value={energy} max={100} valueLabel={`${energy}%`} />
          <p className="bar__note">
            {sleep === null
              ? t('dashboard.sleep.none', { energy: Dino.morningEnergy(dino) })
              : t(Dino.isGroggy(dino) ? 'dashboard.sleep.lastNightGroggy' : 'dashboard.sleep.lastNight', { sleep: formatSleep(sleep) })}
          </p>
        </div>
        <ProgressBar tone="health" icon="❤️" label={t('dashboard.health')} value={health} max={100} valueLabel={`${health}%`} />
        {progress.next ? (
          <div>
            <ProgressBar
              tone="xp"
              icon="🌱"
              label={t('dashboard.growth', { from: STAGE_LABELS[stage], to: STAGE_LABELS[progress.next] })}
              value={progress.current}
              max={progress.target}
              valueLabel={`${fmt(progress.current)} / ${fmt(progress.target)}`}
            />
            <p className="bar__note">
              {t('dashboard.growthNote', { steps: progress.remaining, next: NEXT_STAGE_TEXT[progress.next], total: Dino.lifetimeSteps(dino) })}
            </p>
          </div>
        ) : (
          <p className="bar__note">{t('dashboard.grownUp', { name: dino.name, total: Dino.lifetimeSteps(dino) })}</p>
        )}
      </section>

      <section className="card goals">
        <h2>{t('dashboard.goals.title')}</h2>
        <div className="goal-row">
          <button type="button" className="quick quick--fruit" onClick={onFruit}>
            <span className="quick__icon" aria-hidden>🍎</span>
            <span className="quick__label">{t('dashboard.goals.fruit')}</span>
            <span className="quick__count">
              {dino.today.fruit}/{FRUIT_GOAL} {dino.today.fruit >= FRUIT_GOAL ? '✓' : ''}
              {dino.today.fruit > FRUIT_GOAL ? ` · ${t('dashboard.goals.fruitExtra', { count: dino.today.fruit - FRUIT_GOAL })}` : ''}
            </span>
          </button>
          <button type="button" className="quick quick--workout" onClick={onStretch}>
            <span className="quick__icon" aria-hidden>🧘</span>
            <span className="quick__label">{t('dashboard.goals.stretch')}</span>
            <span className="quick__count">{t('dashboard.goals.stretchCount', { count: Dino.stretchCount(dino.today) })}</span>
          </button>
        </div>
        {dino.today.fruit > 0 && (
          <button type="button" className="link goals__undo" onClick={actions.undoFruit}>
            {t('dashboard.goals.undoFruit')}
          </button>
        )}

        <div className="workout">
          <span className="workout__label">
            {t('dashboard.workout.today')} <strong>{workout ? `${Math.round(workout)} min` : '–'}</strong>
            {Dino.syncedMinutes(dino.today) > 0 && (
              <span className="pill pill--small pill--synced">{syncedTier > 0 ? t('dashboard.workout.syncedBonus') : t('dashboard.workout.synced')}</span>
            )}
          </span>
          <div className="workout__tiers" role="group" aria-label={t('dashboard.workout.aria')}>
            {WORKOUT.tiers.map((tier) => {
              const active = dino.today.workoutMinutes === tier || (dino.today.workoutMinutes === 0 && Dino.workoutTier(dino.today) === tier);
              return (
                <button
                  key={tier}
                  type="button"
                  className={`chip ${active ? 'chip--active' : ''}`}
                  disabled={workoutLocked}
                  aria-pressed={active}
                  onClick={() => onWorkout(tier)}
                >
                  {tier} min{tier === 45 ? ' ⭐' : tier === 60 ? ' 🏆' : ''}
                </button>
              );
            })}
          </div>
          {dino.today.workoutMinutes > 0 && Dino.syncedMinutes(dino.today) === 0 && (
            <button type="button" className="link goals__undo" onClick={() => actions.setWorkout(0)}>
              {t('dashboard.workout.undo')}
            </button>
          )}
          <p className="bar__note">{workoutLocked ? t('dashboard.workout.lockedNote') : t('dashboard.workout.note')}</p>
        </div>
      </section>

      {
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
                {t('dashboard.feed', { emoji: item.emoji, count })}
              </button>
            );
          })}
          <button type="button" className="chip" onClick={openArcade}>
            {t('dashboard.arcade')}
            {dino.today.minigameCoins > 0 && ` · ${dino.today.minigameCoins}/${MINIGAME.maxCoinsPerDay} 🪙`}
          </button>
        </section>
      }

      {profile.relaxTokens > 0 && !resting && !goalDone && (
        <section className="card relax-card relax-card--inline">
          <span>{t('dashboard.relaxOffer', { count: profile.relaxTokens })}</span>
          <RelaxButton data={data} actions={actions} onToast={onToast} />
        </section>
      )}

      {import.meta.env.DEV && devTools && (
        <section className="card card--dev">
          <h2>🛠 Dev</h2>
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
        <h2>{t('dashboard.history.title')}</h2>
        {week.length === 0 ? (
          <p className="muted">{t('dashboard.history.empty')}</p>
        ) : (
          <div className="history">
            {[...week, null].map((day) => {
              const s = day ? day.steps : steps;
              const done = day ? day.goalReached : goalDone;
              // Every day is drawn against the goal that was valid on that day.
              const goal = day ? (day.stepGoal ?? stepGoal) : stepGoal;
              return (
                <div key={day?.date ?? 'today'} className="history__day">
                  <div className="history__bar">
                    <div
                      className={`history__fill ${done ? 'history__fill--done' : ''}`}
                      style={{ height: `${done ? 100 : Math.min(100, (s / goal) * 100)}%` }}
                    />
                  </div>
                  <span>{day ? formatDayShort(day.date) : t('common.today')}</span>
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
            openArcade();
          }}
        />
      )}
      {playing && (
        <GameHub
          data={data}
          color={palette.body}
          accent={palette.accent}
          onRecord={(gameId, score, coins) => actions.recordMinigameRun(score, coins, gameId)}
          onLevel={(gameId, level) => actions.reachMinigameLevel(gameId, level)}
          // The hub shows its own toast above the game overlay (the app toast would sit behind it).
          onToast={() => undefined}
          onPremium={() => paywall('minigame')}
          onClose={() => setPlaying(false)}
        />
      )}
    </main>
  );
}

/** Secondary progress bar for the running expedition (steps of all days add up). */
function ExpeditionBar({ view, onAbandon }: { view: Game.ExpeditionView; onAbandon: () => void }) {
  const { expedition, steps, status, treasureIds, startDate } = view;
  const [dark, light] = expedition.theme;
  const remaining = Math.max(0, expedition.steps - steps);
  const abandon = () => {
    if (window.confirm(t('dashboard.exp.confirmAbandon', { name: expedition.name }))) onAbandon();
  };
  return (
    <div className="expedition-bar" style={{ '--exp-a': dark, '--exp-b': light } as CSSProperties}>
      <ProgressBar
        tone="expedition"
        icon={expedition.emoji}
        label={t('dashboard.exp.label', { name: expedition.name })}
        value={Math.min(steps, expedition.steps)}
        max={expedition.steps}
        valueLabel={status === 'active' ? (remaining ? t('dashboard.exp.remaining', { steps: remaining }) : t('dashboard.exp.done')) : '✓'}
      />
      {status === 'active' && (
        <p className="bar__note">
          {startDate === view.today ? t('dashboard.exp.startedToday', { steps }) : t('dashboard.exp.since', { day: formatDayShort(startDate), steps })}{' '}
          <button type="button" className="link" onClick={abandon}>
            {t('common.cancel')}
          </button>
        </p>
      )}
      {status === 'claimed' && treasureIds.length > 0 && (
        <p className="bar__note">
          {t('dashboard.exp.brought', {
            treasure: treasureIds
              .map((id) => treasureById(id)?.name)
              .filter(Boolean)
              .join(' & '),
          })}
        </p>
      )}
    </div>
  );
}

function SyncLine({ settings, status, onRefresh }: { settings: Settings; status: SyncStatus; onRefresh: () => void }) {
  if (!settings.healthConnected) {
    return <p className="sync muted">{t('dashboard.sync.disconnected')}</p>;
  }
  const text =
    status.state === 'syncing'
      ? t('dashboard.sync.syncing')
      : status.state === 'ok'
        ? `Health Connect · ${formatTime(status.at)}`
        : status.state === 'error'
          ? status.message
          : t('dashboard.sync.connected');
  return (
    <p className="sync muted">
      {text}
      <button type="button" className="link" onClick={onRefresh} disabled={status.state === 'syncing'}>
        {t('dashboard.sync.refresh')}
      </button>
    </p>
  );
}
