import { useRef, type ReactNode } from 'react';
import type { Expedition } from '../domain/catalog/expeditions';
import { ExpeditionBackdrop } from './ExpeditionBackdrop';
import { useBubblePlacement } from './useBubblePlacement';
import { SPRITE_WIDTH } from '../behavior/planner';
import { useDinoBehavior, type BehaviorTrigger } from '../behavior/useDinoBehavior';
import type { Ancestor, Equipped, Mood, Species, Stage } from '../domain/types';
import { DinoSprite } from './dino/DinoSprite';
import { SpeechBubble, type BubbleContent } from './SpeechBubble';
import type { Buff } from './dino/Effects';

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
  /** Previous generations, strolling around far away in the background */
  ancestors?: Ancestor[];
  /** Active expedition: the landscape changes to its theme. */
  expedition?: Expedition | null;
  /** Full-scene layer on top (e.g. the treasure reveal). Hides the speech bubble. */
  overlay?: ReactNode;
}

/** How many ancestors are shown in the background. */
const MAX_BACKGROUND_DINOS = 2;

/** A retired dino, small and far away near the horizon. */
function BackgroundDino({ ancestor, index, night }: { ancestor: Ancestor; index: number; night: boolean }) {
  return (
    <div className={`scene__ancestor scene__ancestor--${index}`} style={{ animationPlayState: night ? 'paused' : 'running' }}>
      <div className="scene__ancestor-flip" style={{ animationPlayState: night ? 'paused' : 'running' }}>
        <DinoSprite
          species={ancestor.species}
          stage="adult"
          mood="normal"
          activity={night ? 'sleep' : 'walk'}
          equipped={ancestor.equipped}
          showEffects={false}
          title={`${ancestor.name} (Generation ${ancestor.generation})`}
        />
      </div>
    </div>
  );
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
  ancestors = [],
  expedition = null,
  overlay = null,
}: DinoSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const behavior = useDinoBehavior({ stage, mood, night, trigger, spriteRef, paused: !!overlay });
  const walking = behavior.activity === 'walk';
  const transitionDuration = walking ? `${behavior.durationMs}ms` : '500ms';

  const showBubble = !!bubble && !overlay && behavior.activity !== 'sleep';
  const placement = useBubblePlacement(showBubble, sceneRef, spriteRef, bubbleRef);

  return (
    <div
      ref={sceneRef}
      className={`scene ${night ? 'scene--night' : 'scene--day'} scene--${mood} ${expedition ? `scene--exp scene--exp-${expedition.scene}` : ''}`}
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
      {/* The ancestors stay at home while we are on an expedition. */}
      {!expedition &&
        ancestors.slice(-MAX_BACKGROUND_DINOS).map((a, i) => <BackgroundDino key={a.retiredAt} ancestor={a} index={i} night={night} />)}
      {expedition && (
        <span className="scene__chip">
          🎒 {expedition.emoji} {expedition.name}
        </span>
      )}
      <div className="scene__ground" aria-hidden />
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
      {overlay}
    </div>
  );
}
