import type { CSSProperties } from 'react';
import type { Stage } from '../../domain/types';
import type { WornAccessories } from './Accessories';
import type { DinoPalette } from './palette';

/** Stages that show the actual dino (not an egg). */
export type GrownStage = Exclude<Stage, 'egg' | 'cracked'>;

/** Body posture. Transitions between poses are animated via CSS. */
export type Pose = 'stand' | 'walk' | 'sit' | 'lie' | 'sniff';

/** Facial expression (eyes + mouth). */
export type Expression = 'joy' | 'happy' | 'normal' | 'sleepy' | 'tired' | 'sick' | 'sleep' | 'rub' | 'relax';

/** CSS transforms per body part for one pose. Missing parts stay untransformed. */
export interface PartPose {
  body?: string;
  head?: string;
  legs?: string;
  neck?: string;
}

export type PoseTable = Record<Pose, PartPose>;

export interface SpeciesArtProps {
  stage: GrownStage;
  pose: Pose;
  expression: Expression;
  palette: DinoPalette;
  /** Wears the top of the egg shell as a hat (freshly hatched). */
  hat: boolean;
  accessories: WornAccessories;
}

/** Inline style for an animated body part: pose transform + rotation pivot (local SVG units). */
export const partStyle = (transform: string | undefined, originX: number, originY: number): CSSProperties => ({
  transform: transform ?? 'none',
  transformOrigin: `${originX}px ${originY}px`,
});

/** Style for a leg: pivot at the hip, used by the walk animation. */
export const hip = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px` });

export const isYoung = (stage: GrownStage) => stage === 'hatchling' || stage === 'toddler';
