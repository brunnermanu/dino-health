import { Fragment, memo, type ReactNode } from 'react';
import { hasDetail, type Season } from '../domain/season';
import { bandZ, FX_Z, MEADOW_BANDS, meadowBand } from './meadowDepth';
import './seasonal.css';

interface SeasonalBackdropProps {
  season: Season;
  /** Growth level 0..MAX_GROWTH (see growthLevel()). */
  growth: number;
  night: boolean;
}

/*
 * The home meadow: a season-dependent SVG layer drawn on top of the sky/ground
 * and behind the dinos. Coordinates use a 100 × 82 viewBox (= the scene's
 * aspect ratio 10 / 8.2). Everything is at fixed positions – nothing jumps between renders.
 * Depth: every element is sorted by its foot line between the rows of the
 * background dinos (meadowDepth.ts), so dinos further back walk behind trees.
 */

/** Base of flat ground decals (snow patches, fallen leaves, pond) and the sky: always behind every dino. */
const GROUND = -1;

const GRASS: [number, number][] = [
  [9, 72], [31, 78.5], [58, 70], [93, 76], [48, 64], [25, 63.5], [72, 80],
];
const FLOWERS: [number, number][] = [
  [28.5, 69.5], [30.6, 71.2], [53.5, 66], [80, 72.5], [82.4, 74.2], [38, 79.2], [5, 77.5],
];
const SNOW_PATCHES: [number, number, number, number][] = [
  [20, 62.4, 8, 1.1], [61, 67.5, 10, 1.4], [86, 79.5, 9, 1.5], [40, 75, 6, 1], [4, 70, 5, 1],
];
const FALLEN_LEAVES: [number, number, number][] = [
  [35, 68, 20], [62.5, 74, -30], [15, 79.5, 60], [78, 70, -10], [47, 77.5, 40], [90, 66, 15],
];
const FOREST: [number, number, number][] = [
  [30, 58, 5], [33.5, 57.6, 6.5], [37, 57.6, 5.2], [55.5, 57.5, 5.5], [59, 57.6, 7], [62.5, 57.8, 5],
  [66, 58, 6],
];

/** Falling particles: [left %, duration s, delay s, sway px] */
const LEAVES: [number, number, number, number][] = [
  [12, 11, 0, 14], [34, 13, 4.5, -12], [55, 12, 8, 16], [71, 14, 2, -14], [88, 12.5, 6, 10], [23, 15, 10, -10],
];
const FLAKES: [number, number, number, number][] = [
  [5, 9, 0, 6], [15, 11, 3, -5], [26, 10, 6, 7], [37, 12, 1.5, -6], [48, 9.5, 4.5, 5],
  [58, 11.5, 7.5, -7], [67, 10.5, 2.5, 6], [76, 12.5, 5.5, -5], [86, 9, 8.5, 7], [95, 11, 0.8, -6],
];

function Bush({ cx, cy, s, season }: { cx: number; cy: number; s: number; season: Season }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <circle className="sb-bush-dark" cx={-3.4} cy={1.2} r={3.6} />
      <circle className="sb-bush" cx={0.6} cy={-0.4} r={4.4} />
      <circle className="sb-bush-dark" cx={4} cy={1.6} r={3.2} />
      {season === 'spring' && (
        <g className="sb-blossom">
          <circle cx={-3.6} cy={-0.8} r={0.75} />
          <circle cx={-0.6} cy={-3} r={0.75} />
          <circle cx={2.4} cy={-1.2} r={0.75} />
          <circle cx={4.4} cy={0.6} r={0.7} />
          <circle cx={0.2} cy={0.8} r={0.7} />
        </g>
      )}
      {season === 'summer' && (
        <g className="sb-berry">
          <circle cx={-2.4} cy={0} r={0.55} />
          <circle cx={1.8} cy={-1.6} r={0.55} />
          <circle cx={3.6} cy={1.4} r={0.55} />
        </g>
      )}
      {season === 'winter' && (
        <path className="sb-snow" d="M-6.6 0.2 q1.6 -3.6 4.4 -3.4 q1.6 -2.6 4.4 -1.4 q2.2 0.6 2.4 2.6 q2.2 0.2 2.8 2 q-3 -1 -5.4 -0.6 q-3 -1.2 -5.2 0.4 q-1.8 -0.4 -3.4 0.4z" />
      )}
    </g>
  );
}

/** A deciduous tree with its trunk base at (x, base); bare with snow in winter. */
function Tree({ x, base, h, r, season }: { x: number; base: number; h: number; r: number; season: Season }) {
  const top = base - h;
  const w = Math.max(1.2, r * 0.26);
  if (season === 'winter') {
    return (
      <g>
        <path
          className="sb-trunk-line"
          strokeWidth={w * 0.45}
          d={`M${x} ${top + r * 0.6} l${-r * 0.8} ${-r * 0.9} M${x} ${top + r * 0.2} l${r * 0.85} ${-r * 0.85}
              M${x} ${top - r * 0.2} l${-r * 0.35} ${-r * 0.9} M${x - r * 0.45} ${top + r * 0.1} l${-r * 0.35} ${-r * 0.2}
              M${x + r * 0.5} ${top - r * 0.2} l${r * 0.35} ${-r * 0.1}`}
        />
        <rect className="sb-trunk" x={x - w / 2} y={top - r * 0.6} width={w} height={h + r * 0.6} rx={w / 2} />
        <g className="sb-snow">
          <ellipse cx={x - r * 0.8} cy={top - r * 0.32} rx={r * 0.32} ry={r * 0.12} />
          <ellipse cx={x + r * 0.85} cy={top - r * 0.68} rx={r * 0.3} ry={r * 0.11} />
          <ellipse cx={x} cy={top - r * 0.62} rx={w * 0.8} ry={r * 0.1} />
        </g>
      </g>
    );
  }
  return (
    <g>
      <rect className="sb-trunk" x={x - w / 2} y={top} width={w} height={h} rx={w / 2} />
      <circle className="sb-crown-dark" cx={x - r * 0.62} cy={top + r * 0.35} r={r * 0.68} />
      <circle className="sb-crown-dark" cx={x + r * 0.66} cy={top + r * 0.38} r={r * 0.7} />
      <circle className="sb-crown" cx={x} cy={top - r * 0.2} r={r} />
      <circle className="sb-crown-light" cx={x - r * 0.3} cy={top - r * 0.55} r={r * 0.45} />
      {season === 'spring' && (
        <g className="sb-blossom">
          {[
            [-0.6, -0.4], [0.2, -0.85], [0.55, 0.05], [-0.15, 0.25], [0.9, 0.6], [-0.95, 0.5], [0.45, -0.5],
          ].map(([dx, dy], i) => (
            <circle key={i} cx={x + dx * r} cy={top + dy * r} r={r * 0.12} />
          ))}
        </g>
      )}
      {season === 'summer' && (
        <g className="sb-fruit">
          <circle cx={x + r * 0.45} cy={top + r * 0.1} r={r * 0.13} />
          <circle cx={x - r * 0.5} cy={top + r * 0.3} r={r * 0.13} />
          <circle cx={x + r * 0.05} cy={top - r * 0.55} r={r * 0.12} />
        </g>
      )}
    </g>
  );
}

function SeasonalBackdropImpl({ season, growth, night }: SeasonalBackdropProps) {
  const has = (d: Parameters<typeof hasDetail>[1]) => hasDetail(growth, d);
  const winter = season === 'winter';

  let fx: ReactNode = null;
  if (season === 'summer') {
    fx = (
      <>
        <div className="sb-glow" />
        <div className="sb-rays" />
      </>
    );
  } else if (season === 'autumn') {
    fx = (night ? LEAVES.slice(0, 3) : LEAVES).map(([left, dur, delay, sway], i) => (
      <span
        key={i}
        className="sb-drop sb-drop--leaf"
        style={{ left: `${left}%`, animationDuration: `${dur}s`, animationDelay: `-${delay}s` }}
      >
        <i className={`sb-leaf sb-leaf--${i % 3}`} style={{ ['--sway' as string]: `${sway}px` }} />
      </span>
    ));
  } else if (winter) {
    fx = (night ? FLAKES.filter((_, i) => i % 2 === 0) : FLAKES).map(([left, dur, delay, sway], i) => (
      <span
        key={i}
        className="sb-drop sb-drop--flake"
        style={{ left: `${left}%`, animationDuration: `${dur}s`, animationDelay: `-${delay}s` }}
      >
        <i className={`sb-flake ${i % 3 === 0 ? 'sb-flake--big' : ''}`} style={{ ['--sway' as string]: `${sway}px` }} />
      </span>
    ));
  } else if (season === 'spring' && !night) {
    fx = (
      <span className="sb-fly">
        <svg className="sb-butterfly" viewBox="-6 -5 12 10" aria-hidden>
          <g className="sb-wings">
            <ellipse cx={-2.6} cy={-1.2} rx={2.8} ry={2.4} />
            <ellipse cx={2.6} cy={-1.2} rx={2.8} ry={2.4} />
            <ellipse className="sb-wing-low" cx={-2} cy={1.9} rx={1.9} ry={1.6} />
            <ellipse className="sb-wing-low" cx={2} cy={1.9} rx={1.9} ry={1.6} />
          </g>
          <rect x={-0.45} y={-3} width={0.9} height={6} rx={0.45} fill="#4a3426" />
        </svg>
      </span>
    );
  }

  // Every decoration with its base (foot line, viewBox y). Flat ground decals use GROUND
  // and always lie under the dinos; everything else is sorted between the dino rows.
  const items: [number, ReactNode][] = [];
  const add = (baseY: number, node: ReactNode) => items.push([baseY, node]);

  if (has('birds') && !night) {
    add(
      GROUND,
      <g className="sb-birds">
        <path d="M26 21 q1.4 -1.4 2.6 0 q1.2 -1.4 2.6 0" />
        <path d="M31.5 18 q1 -1 2 0 q1 -1 2 0" />
        {season !== 'winter' && <path d="M22.5 17.5 q0.9 -0.9 1.8 0 q0.9 -0.9 1.8 0" />}
      </g>,
    );
  }

  if (has('forest')) {
    FOREST.forEach(([x, base, h], i) =>
      add(
        base,
        <g className="sb-forest">
          <path className={i % 2 ? 'sb-far' : 'sb-far-dark'} d={`M${x} ${base - h} l${h * 0.36} ${h} h${-h * 0.72}z`} />
          {winter && <path className="sb-snow" d={`M${x} ${base - h} l${h * 0.14} ${h * 0.38} h${-h * 0.28}z`} />}
        </g>,
      ),
    );
  }

  if (winter) {
    SNOW_PATCHES.forEach(([cx, cy, rx, ry]) => add(GROUND, <ellipse className="sb-snow sb-snow--patch" cx={cx} cy={cy} rx={rx} ry={ry} />));
  }
  if (season === 'autumn') {
    FALLEN_LEAVES.forEach(([cx, cy, rot], i) =>
      add(
        GROUND,
        <ellipse className={`sb-fallen sb-fallen--${i % 3}`} cx={cx} cy={cy} rx={0.9} ry={0.45} transform={`rotate(${rot} ${cx} ${cy})`} />,
      ),
    );
  }

  if (has('bigTree')) add(61, <Tree x={13} base={61} h={22} r={8.5} season={season} />);
  if (has('bush2')) add(59.2 + 4.6 * 0.6, <Bush cx={45} cy={59.2} s={0.6} season={season} />);
  if (has('tree')) add(63.5, <Tree x={87} base={63.5} h={12} r={5} season={season} />);

  if (has('grass')) {
    GRASS.forEach(([x, y]) =>
      add(
        y,
        <g className="sb-grass">
          <path d={`M${x} ${y} q-0.5 -1.4 -1.2 -2.2 M${x} ${y} q0 -1.8 0.3 -3 M${x} ${y} q0.5 -1.3 1.3 -2`} />
        </g>,
      ),
    );
  }

  if (has('stones')) {
    add(
      77.8,
      <g>
        <ellipse className="sb-stone" cx={17} cy={76} rx={2.2} ry={1.4} />
        <ellipse className="sb-stone-light" cx={16.4} cy={75.4} rx={1.1} ry={0.5} />
        <ellipse className="sb-stone" cx={20} cy={76.9} rx={1.4} ry={0.9} />
        {winter && <path className="sb-snow" d="M15 75.2 q2 -1.6 4.1 0 q-2 -0.5 -4.1 0z" />}
      </g>,
    );
    add(
      65.6,
      <g>
        <ellipse className="sb-stone" cx={76} cy={64.6} rx={1.6} ry={1} />
        {winter && <path className="sb-snow" d="M74.6 64 q1.4 -1.1 2.8 0 q-1.4 -0.4 -2.8 0z" />}
      </g>,
    );
  }

  if (has('pond')) {
    add(
      GROUND,
      <g>
        <ellipse className="sb-pond-edge" cx={66} cy={76.6} rx={9.6} ry={2.8} />
        <ellipse className="sb-pond" cx={66} cy={76.4} rx={8.8} ry={2.3} />
        <path className="sb-pond-shine" d="M60.5 76 q3 -0.8 6 0 M66.5 77.2 q2.5 -0.5 5 0" />
      </g>,
    );
    if (!winter) {
      add(
        77.3,
        <g className="sb-reed">
          <path d="M56.8 77 q-0.2 -2.6 0.4 -4.4 M57.6 77.2 q0.3 -2.2 1.2 -3.4 M56.2 77.3 q-0.6 -1.6 -1.4 -2.4" />
          <ellipse className="sb-reed-head" cx={57.2} cy={73} rx={0.35} ry={1} />
        </g>,
      );
    }
  }

  if (has('bush')) add(65 + 4.6, <Bush cx={7} cy={65} s={1} season={season} />);

  if (has('mushrooms')) {
    add(
      72.8,
      <g>
        <rect className="sb-stem" x={21.5} y={70.2} width={1} height={1.8} rx={0.4} />
        <path className="sb-cap" d="M19.9 70.6 q2.1 -3 4.2 0z" />
        <rect className="sb-stem" x={24} y={71.6} width={0.7} height={1.2} rx={0.3} />
        <path className="sb-cap" d="M23 71.9 q1.35 -2 2.7 0z" />
        {winter ? (
          <g className="sb-snow">
            <path d="M20.3 69.6 q1.7 -1.8 3.4 0 q-1.7 -0.5 -3.4 0z" />
          </g>
        ) : (
          <g className="sb-cap-dots">
            <circle cx={21.3} cy={69.6} r={0.3} />
            <circle cx={22.7} cy={69.2} r={0.3} />
            <circle cx={24.2} cy={71.1} r={0.22} />
          </g>
        )}
      </g>,
    );
  }

  if (has('flowers')) {
    FLOWERS.forEach(([x, y], i) => {
      // Fewer flowers in autumn/winter (winter: snowdrops).
      if ((season === 'autumn' || winter) && i % 2 === 1) return;
      add(
        y,
        <g>
          <path className="sb-flower-stem" d={`M${x} ${y} q0.3 -1.2 0 -2.4`} />
          <circle className={`sb-flower sb-flower--${i % 3}`} cx={x} cy={y - 2.6} r={winter ? 0.55 : 0.85} />
          {!winter && <circle className="sb-flower-eye" cx={x} cy={y - 2.6} r={0.3} />}
        </g>,
      );
    });
  }

  // One SVG per depth layer; the background dinos are placed in between (meadowDepth.ts).
  const bands = Array.from({ length: MEADOW_BANDS }, (_, band) => items.filter(([y]) => (y === GROUND ? 0 : meadowBand(y)) === band));

  return (
    <div className={`sb sb--${season} ${night ? 'sb--night' : ''}`} aria-hidden>
      <div className="sb-fx sb-fx--sky">{season === 'summer' && fx}</div>
      {bands.map((band, b) =>
        band.length ? (
          <svg key={b} className="sb-art" viewBox="0 0 100 82" preserveAspectRatio="none" style={{ zIndex: bandZ(b) }}>
            {band.map(([, node], i) => (
              <Fragment key={i}>{node}</Fragment>
            ))}
          </svg>
        ) : null,
      )}
      {season !== 'summer' && fx && (
        <div className="sb-fx" style={{ zIndex: FX_Z }}>
          {fx}
        </div>
      )}
    </div>
  );
}

/** Season-dependent home meadow that grows with progress (purely decorative). */
export const SeasonalBackdrop = memo(SeasonalBackdropImpl);
