import type { PaletteSlot, SkinFx } from '../../domain/catalog/shop';
import type { Species } from '../../domain/types';
import type { DinoPalette } from './palette';
import './skins.css';

/**
 * Gradient area in the species' local coordinates (feet on y = 0, centred on x = 0).
 * `userSpaceOnUse` makes one gradient run across the whole dino instead of
 * restarting on every body part.
 */
const AREA = { left: -125, right: 115 };

/** Approximate top (local y) of each adult species, so vertical gradients use the full range. */
const TOP: Record<Species, number> = {
  trex: -165,
  triceratops: -115,
  brachio: -205,
  stego: -120,
  para: -165,
  ankylo: -80,
  spino: -175,
  pachy: -170,
  raptor: -160,
};

function vector(direction: SkinFx['direction'], species: Species) {
  const top = TOP[species];
  if (direction === 'vertical') return { x1: 0, y1: top, x2: 0, y2: 0 };
  if (direction === 'diagonal') return { x1: AREA.left, y1: top, x2: AREA.right, y2: 0 };
  return { x1: AREA.left, y1: 0, x2: AREA.right, y2: 0 };
}

const gradientSlots = (fx: SkinFx | undefined) =>
  Object.entries(fx?.gradient ?? {}).filter((e): e is [PaletteSlot, string[]] => Array.isArray(e[1]) && e[1].length >= 2);

const gradientId = (prefix: string, slot: PaletteSlot) => `${prefix}-${slot}`;

/**
 * Palette for the species artwork: gradient slots become `url(#…)` references,
 * all other slots keep their solid colour. Only use it for SVG fills/strokes.
 */
export function artPalette(palette: DinoPalette, fx: SkinFx | undefined, idPrefix: string): DinoPalette {
  const slots = gradientSlots(fx);
  if (!slots.length) return palette;
  const out = { ...palette };
  for (const [slot] of slots) out[slot] = `url(#${gradientId(idPrefix, slot)})`;
  return out;
}

/** `<defs>` with one linear gradient per gradient slot (ids are unique per sprite). */
export function SkinGradients({ fx, species, idPrefix }: { fx: SkinFx | undefined; species: Species; idPrefix: string }) {
  const slots = gradientSlots(fx);
  if (!slots.length) return null;
  const v = vector(fx?.direction, species);
  return (
    <defs>
      {slots.map(([slot, colors]) => (
        <linearGradient key={slot} id={gradientId(idPrefix, slot)} gradientUnits="userSpaceOnUse" {...v}>
          {colors.map((c, i) => (
            <stop key={i} offset={fx?.stops?.[slot]?.[i] ?? i / (colors.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      ))}
    </defs>
  );
}

/** Sparkle positions around the sprite (relative to its top and ground). */
const SPARKLES = [
  { x: -58, y: 0.15, s: 1, d: 0 },
  { x: 52, y: 0.05, s: 0.8, d: 0.7 },
  { x: 70, y: 0.55, s: 0.65, d: 1.4 },
  { x: -72, y: 0.6, s: 0.75, d: 2.1 },
  { x: -10, y: -0.08, s: 0.6, d: 1.05 },
];

/** Twinkling stars around a flashy skin (transform/opacity animation only). */
export function SkinSparkles({ top, bottom, color }: { top: number; bottom: number; color: string }) {
  const h = bottom - top;
  return (
    <g className="skin-sparkles" fill="#fff" stroke={color} strokeWidth={1.2} strokeLinejoin="round" aria-hidden="true">
      {SPARKLES.map((p, i) => (
        <g key={i} transform={`translate(${100 + p.x} ${top + p.y * h}) scale(${p.s})`}>
          <path className="skin-sparkle" style={{ animationDelay: `${p.d}s` }} d="M 0 -7 Q 1 -1 7 0 Q 1 1 0 7 Q -1 1 -7 0 Q -1 -1 0 -7 Z" />
        </g>
      ))}
    </g>
  );
}
