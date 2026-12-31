import { useId, type ComponentType, type CSSProperties } from 'react';
import { isSlow, type Activity } from '../../behavior/planner';
import { isAccessory, isSkin, shopItemById } from '../../domain/catalog/shop';
import type { Equipped, Mood, Species, Stage } from '../../domain/types';
import { Ankylo } from './Ankylo';
import { Brachio } from './Brachio';
import { BuffEffect, MoodEffects, type Buff, type EffectKind } from './Effects';
import { Egg, ShellBack, ShellFront } from './Egg';
import { Pachy } from './Pachy';
import { Para } from './Para';
import { Raptor } from './Raptor';
import { artPalette, SkinGradients, SkinSparkles } from './SkinFx';
import { INK, PALETTES, SPECIES_OFFSET_X, SPRITE_TOP, STAGE_SCALE } from './palette';
import { Spino } from './Spino';
import { Stego } from './Stego';
import { Triceratops } from './Triceratops';
import { TRex } from './TRex';
import type { Expression, GrownStage, Pose, SpeciesArtProps } from './types';
import './dino.css';

/** Register new species artwork here. */
const ART: Record<Species, ComponentType<SpeciesArtProps>> = {
  trex: TRex,
  triceratops: Triceratops,
  brachio: Brachio,
  stego: Stego,
  para: Para,
  ankylo: Ankylo,
  spino: Spino,
  pachy: Pachy,
  raptor: Raptor,
};

const GROUND_Y = 186;
/** The hatchling sits inside its shell, a bit above the ground. */
const HATCHLING_GROUND_Y = 166;
const OUTLINE = 3;

const POSE_OF: Record<Activity, Pose> = {
  idle: 'stand',
  walk: 'walk',
  sit: 'sit',
  sniff: 'sniff',
  lie: 'lie',
  sleep: 'lie',
  rub: 'sit',
  celebrate: 'stand',
  cheer: 'stand',
  tremble: 'stand',
  wobble: 'stand',
  relax: 'lie',
};

const MOOD_EXPRESSION: Record<Mood, Expression> = {
  happy: 'happy',
  normal: 'normal',
  sleepy: 'sleepy',
  tired: 'tired',
  sick: 'sick',
  relaxed: 'relax',
};

function expressionFor(activity: Activity, mood: Mood): Expression {
  if (activity === 'sleep') return 'sleep';
  if (activity === 'rub') return 'rub';
  if (activity === 'relax') return 'relax';
  if (activity === 'celebrate' || activity === 'cheer') return 'joy';
  return MOOD_EXPRESSION[mood];
}

function effectFor(activity: Activity, mood: Mood): EffectKind | null {
  if (activity === 'sleep') return 'zzz';
  if (activity === 'celebrate' || activity === 'cheer') return 'sparkles';
  if (activity === 'rub') return 'yawn';
  if (activity === 'relax' || mood === 'relaxed') return 'relax';
  if (mood === 'sick') return 'sick';
  if (mood === 'tired' && activity === 'lie') return 'zzz';
  return null;
}

/** Leg cycle duration – small dinos trip along, unwell dinos drag themselves. */
const gaitSeconds = (stage: Stage, mood: Mood) => {
  if (isSlow(mood)) return 1.2;
  return stage === 'adult' ? 0.7 : stage === 'teen' ? 0.6 : 0.48;
};

export interface DinoSpriteProps {
  species: Species;
  stage: Stage;
  mood: Mood;
  activity?: Activity;
  facing?: 1 | -1;
  /** 0..1 progress inside the current egg stage */
  hatchProgress?: number;
  /** Plays a reward animation; change `buffKey` to replay it. */
  buff?: Buff | null;
  buffKey?: number;
  showEffects?: boolean;
  /** Skin + accessories */
  equipped?: Equipped;
  className?: string;
  title?: string;
}

/** Resolves shop item ids to the skin palette (+ gradient extras) and accessory items. */
function resolveLook(species: Species, equipped: Equipped | undefined) {
  const item = equipped?.skin ? shopItemById(equipped.skin) : undefined;
  const skin = isSkin(item) && item.species === species ? item : undefined;
  const accessory = (id?: string) => {
    const item = id ? shopItemById(id) : undefined;
    return isAccessory(item) ? item : undefined;
  };
  return {
    palette: skin ? skin.palette : PALETTES[species],
    fx: skin?.fx,
    accessories: { head: accessory(equipped?.head), face: accessory(equipped?.face), back: accessory(equipped?.back) },
  };
}

/** Flat species need to sit higher in the hammock (viewBox units: x shift, y lift). */
const HAMMOCK_FIT: Record<Species, { x: number; y: number }> = {
  trex: { x: 0, y: 0 },
  para: { x: 0, y: 0 },
  brachio: { x: -6, y: 0 },
  triceratops: { x: -12, y: -12 },
  stego: { x: -12, y: -14 },
  ankylo: { x: -14, y: -22 },
  spino: { x: 0, y: 0 },
  pachy: { x: 0, y: 0 },
  raptor: { x: 0, y: 0 },
};

/** How far the dino leans back in the hammock (degrees, negative = head up). */
const HAMMOCK_RECLINE = -32;

/** Lowest point of the hammock net (viewBox y) – the dino lies in it. */
const HAMMOCK_Y = 168;

/** Two palm posts with a hammock in between. Back part is drawn behind the dino. */
function HammockBack() {
  return (
    <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
      {[24, 176].map((x) => (
        <g key={x}>
          <path d={`M ${x - 4} 188 Q ${x - 2} 140 ${x + (x < 100 ? 4 : -4)} 96 L ${x + (x < 100 ? 10 : 2)} 96 Q ${x + 4} 140 ${x + 6} 188 Z`} fill="#b07a4a" />
          <g fill="#5cb85c">
            <path d={`M ${x + 3} 96 q -22 -10 -34 4 q 16 -2 34 -4 Z`} />
            <path d={`M ${x + 3} 96 q 22 -10 34 4 q -16 -2 -34 -4 Z`} />
            <path d={`M ${x + 3} 96 q -6 -22 -24 -24 q 12 10 24 24 Z`} />
            <path d={`M ${x + 3} 96 q 8 -22 26 -22 q -14 8 -26 22 Z`} />
          </g>
        </g>
      ))}
      <path d={`M 32 118 Q 100 ${HAMMOCK_Y + 26} 168 118 Q 100 ${HAMMOCK_Y + 4} 32 118 Z`} fill="#f4d9a6" />
    </g>
  );
}

/** Front cloth of the hammock: wraps around the dino's lower body, so it lies *in* it. */
function HammockFront() {
  const bottom = HAMMOCK_Y + 26;
  const rim = HAMMOCK_Y - 22;
  return (
    <g stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M 32 118 Q 100 ${bottom} 168 118 Q 100 ${rim} 32 118 Z`} fill="#f4d9a6" />
      <g fill="none" strokeWidth={4} opacity={0.9}>
        <path d={`M 40 124 Q 100 ${rim + 12} 160 124`} stroke="#e07a5f" />
        <path d={`M 46 132 Q 100 ${rim + 24} 154 132`} stroke="#4fb3a9" />
      </g>
      <path d={`M 32 118 Q 100 ${bottom} 168 118`} fill="none" stroke="#e07a5f" strokeWidth={5} />
      <path d={`M 32 118 Q 100 ${bottom} 168 118 Q 100 ${rim} 32 118 Z`} fill="none" />
      <path d="M 32 118 L 26 112 M 168 118 L 174 112" fill="none" />
    </g>
  );
}

/** A cool drink with straw and umbrella – the dino sips it in the hammock. */
function CoolDrink() {
  return (
    <g className="cool-drink" stroke={INK} strokeWidth={2} strokeLinejoin="round">
      <path d="M 150 132 L 170 132 L 166 156 L 154 156 Z" fill="#bff3ff" />
      <path d="M 151.5 138 L 168.5 138 L 166 156 L 154 156 Z" fill="#ff9f5a" stroke="none" />
      <path d="M 150 132 L 170 132 L 166 156 L 154 156 Z" fill="none" />
      <path d="M 162 132 L 160 112 L 150 106" fill="none" stroke="#ef5b6e" strokeWidth={2.5} strokeLinecap="round" />
      <path d="M 166 132 L 172 116" fill="none" strokeWidth={1.5} />
      <path d="M 164 118 Q 172 106 182 116 Z" fill="#ffd34d" />
      <circle cx={155} cy={130} r={4} fill="#7bd36b" />
      <g className="cool-drink__bubbles" fill="#fff" strokeWidth={1}>
        <circle cx={158} cy={146} r={1.6} />
        <circle cx={162} cy={150} r={1.2} />
      </g>
    </g>
  );
}

export function DinoSprite({
  species,
  stage,
  mood,
  activity = 'idle',
  facing = 1,
  hatchProgress = 0,
  buff = null,
  buffKey = 0,
  showEffects = true,
  equipped,
  className = '',
  title,
}: DinoSpriteProps) {
  const { palette, fx, accessories } = resolveLook(species, equipped);
  const uid = useId().replace(/:/g, '');
  const clipId = `hammock-${uid}`;
  const skinId = `skin-${uid}`;
  const egg = stage === 'egg' || stage === 'cracked';
  const hatchling = stage === 'hatchling';
  const hammock = activity === 'relax' && !egg && !hatchling;
  const scale = egg ? 0.82 : STAGE_SCALE[stage as GrownStage];
  const fit = hammock ? HAMMOCK_FIT[species] : { x: 0, y: 0 };
  const groundY = (hatchling ? HATCHLING_GROUND_Y : hammock ? HAMMOCK_Y + 14 : GROUND_Y) + fit.y;
  const offsetX = (egg ? 0 : SPECIES_OFFSET_X[species] * scale) + fit.x;
  const Art = ART[species];
  // The hatchling is stuck in its shell and can only sit.
  // In the hammock the dino leans back with legs tucked in (face up, not lying on its belly).
  const pose: Pose = hatchling || hammock ? 'sit' : POSE_OF[activity];
  const flip = facing === -1 && !egg && !hatchling;
  const glow = !egg ? fx?.glow : undefined;
  const style = { '--gait': `${gaitSeconds(stage, mood)}s`, ...(glow ? { '--skin-glow': glow } : {}) } as CSSProperties;

  return (
    <svg
      viewBox="0 0 200 200"
      className={`dino-svg mood-${mood} stage-${stage} act-${activity} pose-${pose} ${glow ? 'skin-glow' : ''} ${glow && fx?.intense ? 'skin-glow--intense' : ''} ${className}`}
      style={style}
      role="img"
      aria-label={title}
    >
      {title && <title>{title}</title>}
      {!egg && <SkinGradients fx={fx} species={species} idPrefix={skinId} />}
      <ellipse className="dino-shadow" cx={100} cy={GROUND_Y + 2} rx={egg ? 40 : hatchling ? 50 : 60 * scale + 20} ry={7} />

      <g className={hammock ? 'hammock-swing' : undefined} transform={flip ? 'translate(200 0) scale(-1 1)' : undefined}>
        {hammock && <HammockBack />}
        {/* The drink stands behind the dino, so its head is always in front. */}
        {hammock && <CoolDrink />}
        {hatchling && <ShellBack />}
        {hammock && (
          <clipPath id={clipId}>
            {/* Everything above the hammock + the inside of its bowl – tail and feet stay inside the cloth. */}
            <path d={`M -50 -50 H 250 V 118 H 168 Q 100 ${HAMMOCK_Y + 26} 32 118 H -50 Z`} />
          </clipPath>
        )}
        <g clipPath={hammock ? `url(#${clipId})` : undefined}>
        <g transform={`translate(${100 + offsetX} ${groundY}) scale(${scale})${hammock ? ` rotate(${HAMMOCK_RECLINE} 0 -45)` : ''}`}>
          <g className={egg ? `egg ${stage === 'cracked' ? 'egg--cracked' : ''}` : 'dino-jump'} stroke={INK} strokeWidth={OUTLINE / scale} strokeLinejoin="round">
            {egg ? (
              <Egg palette={palette} cracked={stage === 'cracked'} progress={hatchProgress} />
            ) : (
              <Art
                stage={stage as GrownStage}
                pose={pose}
                expression={expressionFor(activity, mood)}
                palette={artPalette(palette, fx, skinId)}
                hat={hatchling}
                accessories={accessories}
              />
            )}
          </g>
        </g>
        </g>
        {hatchling && (
          <g stroke={INK} strokeWidth={OUTLINE}>
            <ShellFront palette={palette} />
          </g>
        )}
        {hammock && <HammockFront />}
      </g>

      {fx?.sparkle && !egg && <SkinSparkles top={SPRITE_TOP[stage]} bottom={groundY} color={palette.accent} />}
      {showEffects && <MoodEffects kind={effectFor(activity, mood)} top={SPRITE_TOP[stage]} facing={flip ? -1 : 1} />}
      {buff && <BuffEffect key={buffKey} buff={buff} accent={palette.accent} />}
    </svg>
  );
}
