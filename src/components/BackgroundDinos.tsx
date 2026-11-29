import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Activity } from '../behavior/planner';
import { bgModeAt, hash01, type BgMode } from '../behavior/backgroundPlanner';
import type { ExpeditionScene } from '../domain/catalog/expeditions';
import { stageOf } from '../domain/dino';
import type { DinoState } from '../domain/types';
import { DinoSprite } from './dino/DinoSprite';
import { PEEK_SPOT } from './ExpeditionBackdrop';
import { MEADOW_ROWS, rowZ } from './meadowDepth';
import './background-dinos.css';

/**
 * Rows on the meadow (home scene, meadow = lower 44 %) – see meadowDepth.ts.
 * The sprite's feet are ~7 % of its box above the box bottom, hence the offset.
 */
const ROWS = MEADOW_ROWS;
const FEET_IN_BOX = 0.07;
const SCENE_RATIO = 0.82; // height / width

/** Walking range (CSS `left` in %, sprite ≈ 14–20 % wide): edge to edge, the tail may peek over the border. */
const VISIBLE_MIN = -6;
const VISIBLE_MAX = 88;
/** Positions just outside the picture. */
const OUTSIDE_LEFT = -32;
const OUTSIDE_RIGHT = 112;
/** Chance per walk to leave the picture, and how long the dino stays away (ms). */
const LEAVE_CHANCE = 0.18;
const OUTSIDE_MS: [number, number] = [15_000, 75_000];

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
      return walkTo(prev, prev.x < 40 ? OUTSIDE_LEFT : OUTSIDE_RIGHT, true);
    }
    case 'play': {
      const target = rand(VISIBLE_MIN, VISIBLE_MAX);
      return { x: target, facing: target >= prev.x ? 1 : -1, activity: 'walk', durationMs: Math.max(700, (Math.abs(target - prev.x) / 16) * 1000), hidden: false };
    }
    case 'roam': {
      if (prev.hidden) {
        // Just walked out of the picture → stay outside for a while …
        if (prev.activity === 'walk') return { ...prev, activity: 'idle', durationMs: rand(OUTSIDE_MS[0], OUTSIDE_MS[1]) };
        // … then come back in from the same side.
        return walkTo(prev, rand(VISIBLE_MIN, VISIBLE_MAX), false);
      }
      if (prev.activity === 'walk' && Math.random() < 0.55) {
        return { ...prev, activity: Math.random() < 0.3 ? 'sniff' : 'idle', durationMs: rand(2500, 7000) };
      }
      // Now and then a stroll out of the picture (mostly on the nearer side).
      if (Math.random() < LEAVE_CHANCE) {
        const nearLeft = prev.x < 40;
        const left = Math.random() < 0.7 ? nearLeft : !nearLeft;
        return walkTo(prev, left ? OUTSIDE_LEFT : OUTSIDE_RIGHT, true);
      }
      // Use the whole width – also right up to (and a bit over) the edges.
      let target = rand(VISIBLE_MIN, VISIBLE_MAX);
      if (Math.abs(target - prev.x) < 20) target = prev.x < 40 ? rand(prev.x + 25, VISIBLE_MAX) : rand(VISIBLE_MIN, prev.x - 25);
      return walkTo(prev, target, false);
    }
  }
}

/** Walk at a leisurely, slightly varying pace. */
function walkTo(prev: Walker, target: number, hidden: boolean): Walker {
  return { x: target, facing: target >= prev.x ? 1 : -1, activity: 'walk', durationMs: (Math.abs(target - prev.x) / rand(2.5, 4)) * 1000, hidden };
}

function useWalker(mode: BgMode, startX: number): Walker {
  const [walker, setWalker] = useState<Walker>(() => ({
    x: mode === 'away' ? OUTSIDE_LEFT : startX,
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
  const startX = VISIBLE_MIN + hash01(dino.id) * (VISIBLE_MAX - VISIBLE_MIN);
  const walker = useWalker(mode, startX);
  const depth = index % ROWS.length; // 0 = near, 2 = far
  const row = ROWS[depth];
  const style = {
    left: `${walker.x}%`,
    // Feet exactly on the meadow row.
    bottom: `${row.feet - (row.width / SCENE_RATIO) * FEET_IN_BOX}%`,
    width: `${row.width}%`,
    transitionDuration: walker.activity === 'walk' ? `${walker.durationMs}ms` : '400ms',
    // Between the decoration layers: behind trees that stand nearer, in front of farther ones.
    zIndex: rowZ(depth),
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
      {/* Far rows first, so nearer dinos overlap them. */}
      {dinos
        .slice(0, MAX_HOME)
        .map((d, i) => ({ d, i }))
        .sort((a, b) => (b.i % ROWS.length) - (a.i % ROWS.length))
        .map(({ d, i }) => (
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
