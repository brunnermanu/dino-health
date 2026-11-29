import { useMemo, useRef, type ReactNode } from 'react';
import type { Expedition } from '../domain/catalog/expeditions';
import { ExpeditionBackdrop, ExpeditionForeground } from './ExpeditionBackdrop';
import { ExpeditionBackgroundDinos, HomeBackgroundDinos } from './BackgroundDinos';
import { useBubblePlacement } from './useBubblePlacement';
import { SPRITE_WIDTH } from '../behavior/planner';
import { useDinoBehavior, type BehaviorTrigger } from '../behavior/useDinoBehavior';
import type { DinoState, Equipped, Mood, Species, Stage } from '../domain/types';
import { DinoSprite } from './dino/DinoSprite';
import { SpeechBubble, type BubbleContent } from './SpeechBubble';
import type { Buff } from './dino/Effects';
import { SeasonalBackdrop } from './SeasonalBackdrop';
import { MAX_GROWTH, SEASONS, detectHemisphere, seasonOf, type Season } from '../domain/season';

/** Dev-only preview: `?season=winter&growth=8` overrides the home meadow. */
function devSeasonOverride(): { season?: Season; growth?: number } {
  if (!import.meta.env.DEV || typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const season = params.get('season') as Season | null;
  const growth = params.get('growth');
  return {
    season: season && SEASONS.includes(season) ? season : undefined,
    growth: growth !== null && growth !== '' && !Number.isNaN(Number(growth)) ? Number(growth) : undefined,
  };
}

interface DinoSceneProps {
  species: Species;
  stage: Stage;
  mood: Mood;
  night: boolean;
  hatchProgress: number;
  trigger: BehaviorTrigger | null;
  buff: { type: Buff; key: number } | null;
  title: string;
  /** Reminder speech bubble (hidden while the dino sleeps) */
  bubble?: BubbleContent | null;
  equipped?: Equipped;
  /** Paused and master dinos living in the background of the dino world */
  backgroundDinos?: DinoState[];
  now: Date;
  /** Active expedition: the landscape changes to its theme. */
  expedition?: Expedition | null;
  /** Full-scene layer on top (e.g. the treasure reveal). Hides the speech bubble. */
  overlay?: ReactNode;
  /** Extra element in the scene that doesn't interrupt the dino (e.g. the lucky egg). */
  decor?: ReactNode;
  /** Season of the home meadow (default: from `now` + the device's hemisphere). */
  season?: Season;
  /** Growth level of the home meadow, 0..MAX_GROWTH (see `growthLevel(progressDays(data))`). */
  growth?: number;
}

/** The dino's little world: sky, ground and the dino moving around in it. */
export function DinoScene({
  species,
  stage,
  mood,
  night,
  hatchProgress,
  trigger,
  buff,
  title,
  bubble,
  equipped,
  backgroundDinos = [],
  now,
  expedition = null,
  overlay = null,
  decor = null,
  season,
  growth = 0,
}: DinoSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const behavior = useDinoBehavior({ stage, mood, night, trigger, spriteRef, paused: !!overlay });
  const walking = behavior.activity === 'walk';
  const transitionDuration = walking ? `${behavior.durationMs}ms` : '500ms';

  const showBubble = !!bubble && !overlay && behavior.activity !== 'sleep';
  const placement = useBubblePlacement(showBubble, sceneRef, spriteRef, bubbleRef);

  const hemisphere = useMemo(() => detectHemisphere(), []);
  const devOverride = useMemo(devSeasonOverride, []);
  const sceneSeason = devOverride.season ?? season ?? seasonOf(now, hemisphere);
  const sceneGrowth = Math.max(0, Math.min(MAX_GROWTH, Math.floor(devOverride.growth ?? growth)));

  return (
    <div
      ref={sceneRef}
      className={`scene ${night ? 'scene--night' : 'scene--day'} scene--${mood} ${expedition ? `scene--exp scene--exp-${expedition.scene}` : `scene--${sceneSeason}`}`}
    >
      {expedition ? (
        <div className="scene__sky scene__sky--exp" aria-hidden>
          <ExpeditionBackdrop scene={expedition.scene} colors={expedition.theme} />
        </div>
      ) : (
        <div className="scene__sky" aria-hidden>
          <div className="scene__sun" />
          <div className="scene__moon" />
          <div className="scene__stars" />
          <div className="scene__cloud scene__cloud--a" />
          <div className="scene__cloud scene__cloud--b" />
        </div>
      )}
      {expedition && (
        <span className="scene__chip">
          🎒 {expedition.emoji} {expedition.name}
        </span>
      )}
      <div className="scene__ground" aria-hidden />
      {/* Background dinos stand ON the meadow: drawn after the ground, before the active dino. */}
      {expedition ? (
        <ExpeditionBackgroundDinos dinos={backgroundDinos} scene={expedition.scene} night={night} />
      ) : (
        // Home meadow: seasonal details and background dinos sorted by depth inside their own
        // stacking context (meadowDepth.ts) – all behind the active dino and the bubble.
        <div className="scene__meadow">
          <SeasonalBackdrop season={sceneSeason} growth={sceneGrowth} night={night} />
          <HomeBackgroundDinos dinos={backgroundDinos} now={now} night={night} />
        </div>
      )}
      <div
        ref={spriteRef}
        className="scene__sprite"
        style={{
          left: `${behavior.x}%`,
          width: `${SPRITE_WIDTH}%`,
          transitionDuration,
        }}
      >
        <DinoSprite
          species={species}
          stage={stage}
          mood={mood}
          activity={behavior.activity}
          facing={behavior.facing}
          hatchProgress={hatchProgress}
          buff={buff?.type}
          buffKey={buff?.key}
          equipped={equipped}
          title={title}
        />
      </div>
      {expedition && <ExpeditionForeground scene={expedition.scene} colors={expedition.theme} />}
      {showBubble && bubble && (
        <div
          key={bubble.kind}
          ref={bubbleRef}
          className={`scene__bubble ${placement ? 'scene__bubble--placed' : ''}`}
          style={placement ? { left: placement.left, top: placement.top } : undefined}
        >
          <SpeechBubble {...bubble} pointerAt={placement?.pointerAt ?? 50} />
        </div>
      )}
      {!overlay && decor}
      {overlay}
    </div>
  );
}
