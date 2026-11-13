import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Activity } from '../behavior/planner';
import { bgModeAt, hash01, type BgMode } from '../behavior/backgroundPlanner';
import type { ExpeditionScene } from '../domain/catalog/expeditions';
import { stageOf } from '../domain/dino';
import type { DinoState } from '../domain/types';
import { DinoSprite } from './dino/DinoSprite';
import { PEEK_SPOT } from './ExpeditionBackdrop';
import './background-dinos.css';

/** At most this many dinos stroll around at home. */
const MAX_HOME = 6;

interface Walker {
  x: number;
  facing: 1 | -1;
  activity: Activity;
  durationMs: number;
  hidden: boolean;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Plans the next step of a background dino for the given mode. */
function nextWalker(mode: BgMode, prev: Walker): Walker {
  switch (mode) {
    case 'sleep':
      return { ...prev, activity: 'sleep', durationMs: 60_000, hidden: false };
    case 'sit':
      return { ...prev, activity: 'sit', durationMs: 30_000, hidden: false };
    case 'lie':
      return { ...prev, activity: 'lie', durationMs: 30_000, hidden: false };
    case 'away': {
      if (prev.hidden) return { ...prev, durationMs: 30_000 };
      const target = prev.x < 40 ? -35 : 115;
      return { x: target, facing: target > prev.x ? 1 : -1, activity: 'walk', durationMs: (Math.abs(target - prev.x) / 3.5) * 1000, hidden: true };
    }
    case 'play': {
      const target = rand(8, 68);
      return { x: target, facing: target >= prev.x ? 1 : -1, activity: 'walk', durationMs: Math.max(700, (Math.abs(target - prev.x) / 16) * 1000), hidden: false };
    }
    case 'roam': {
      // Coming back into the picture after a trip outside.
      const from = prev.hidden ? (prev.x < 0 ? -30 : 110) : prev.x;
      if (prev.activity === 'walk' && !prev.hidden && Math.random() < 0.6) {
        return { ...prev, x: from, activity: Math.random() < 0.3 ? 'sniff' : 'idle', durationMs: rand(2500, 7000), hidden: false };
      }
      const target = rand(0, 76);
      return { x: target, facing: target >= from ? 1 : -1, activity: 'walk', durationMs: (Math.abs(target - from) / rand(2.5, 4)) * 1000, hidden: false };
    }
  }
}

function useWalker(mode: BgMode, startX: number): Walker {
  const [walker, setWalker] = useState<Walker>(() => ({
    x: mode === 'away' ? -35 : startX,
    facing: 1,
    activity: mode === 'sleep' ? 'sleep' : mode === 'sit' ? 'sit' : mode === 'lie' ? 'lie' : 'idle',
    durationMs: 1200,
    hidden: mode === 'away',
  }));
  const modeRef = useRef(mode);

  // Mode changed (e.g. lies down, play time, night) → re-plan right away.
  useEffect(() => {
    modeRef.current = mode;
    const timer = window.setTimeout(() => setWalker((prev) => nextWalker(mode, prev)), 0);
    return () => window.clearTimeout(timer);
  }, [mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setWalker((prev) => nextWalker(modeRef.current, prev)), walker.durationMs);
    return () => window.clearTimeout(timer);
  }, [walker]);

  return walker;
}

function BackgroundDino({ dino, index, now, night }: { dino: DinoState; index: number; now: Date; night: boolean }) {
  const mode = bgModeAt(dino.id, now, night);
  const startX = 5 + hash01(dino.id) * 70;
  const walker = useWalker(mode, startX);
  const depth = index % 3; // 0 = near, 2 = far
  const style = {
    left: `${walker.x}%`,
    bottom: `${23 + depth * 2.2}%`,
    width: `${20 - depth * 3}%`,
    transitionDuration: walker.activity === 'walk' ? `${walker.durationMs}ms` : '400ms',
    zIndex: 0,
  } as CSSProperties;
  return (
    <div className={`bg-dino ${mode === 'play' && walker.activity === 'walk' ? 'bg-dino--hop' : ''}`} style={style}>
      <DinoSprite
        species={dino.species}
        stage={stageOf(dino)}
        mood={dino.mastered ? 'happy' : 'normal'}
        activity={walker.activity}
        facing={walker.facing}
        equipped={dino.equipped}
        showEffects={walker.activity === 'sleep'}
        title={`${dino.name}${dino.mastered ? ' 🏆' : ''}`}
      />
    </div>
  );
}

/** The other dinos living in the dino world: they roam, rest, leave the picture and play together. */
export function HomeBackgroundDinos({ dinos, now, night }: { dinos: DinoState[]; now: Date; night: boolean }) {
  return (
    <div className="bg-dinos" aria-hidden>
      {dinos.slice(0, MAX_HOME).map((d, i) => (
        <BackgroundDino key={d.id} dino={d} index={i} now={now} night={night} />
      ))}
    </div>
  );
}

/**
 * On expeditions old friends show up: one peeks out curiously from behind a
 * rock / palm in the foreground, another one wanders along in the distance.
 */
export function ExpeditionBackgroundDinos({ dinos, scene, night }: { dinos: DinoState[]; scene: ExpeditionScene; night: boolean }) {
  const [peeker, wanderer] = dinos;
  const spot = PEEK_SPOT[scene];
  const facing = spot.left > 50 ? -1 : 1;
  return (
    <div className="bg-dinos" aria-hidden>
      {wanderer && (
        <div className={`bg-dino bg-dino--far ${night ? 'bg-dino--still' : ''}`}>
          <div className="bg-dino__flip">
            <DinoSprite
              species={wanderer.species}
              stage={stageOf(wanderer)}
              mood="happy"
              activity={night ? 'sleep' : 'walk'}
              equipped={wanderer.equipped}
              showEffects={false}
            />
          </div>
        </div>
      )}
      {peeker && !night && (
        <div className="bg-dino bg-dino--peek" style={{ left: `${spot.left}%`, bottom: `${spot.bottom}%` }}>
          <DinoSprite species={peeker.species} stage={stageOf(peeker)} mood="happy" activity="idle" facing={facing} equipped={peeker.equipped} showEffects={false} />
        </div>
      )}
    </div>
  );
}
