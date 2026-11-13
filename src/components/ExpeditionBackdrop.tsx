import { useId } from 'react';
import type { ExpeditionScene } from '../domain/catalog/expeditions';

/**
 * Landscapes for the home screen during an expedition. Drawn in a 400×300
 * box (scaled to cover the scene); the lower part is hidden behind the
 * scene ground (coloured per landscape in index.css: `.scene--exp-cave` …).
 * `colors` = [dark, light] of the expedition theme, so one landscape type can
 * serve several expeditions in different moods.
 */

const INK = 'rgba(28, 22, 40, 0.55)';

function Crystal({ x, y, s, color, light, delay }: { x: number; y: number; s: number; color: string; light: string; delay: number }) {
  return (
    <g className="bd-glow" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}>
      <polygon points={`${x - 10 * s},${y} ${x - 14 * s},${y - 26 * s} ${x - 7 * s},${y - 40 * s} ${x - 1 * s},${y - 26 * s} ${x - 3 * s},${y}`} fill={color} />
      <polygon points={`${x + 2 * s},${y} ${x - 2 * s},${y - 34 * s} ${x + 7 * s},${y - 56 * s} ${x + 15 * s},${y - 34 * s} ${x + 11 * s},${y}`} fill={light} />
      <polygon points={`${x + 7 * s},${y - 56 * s} ${x + 9 * s},${y - 34 * s} ${x + 7 * s},${y} ${x + 4 * s},${y - 34 * s}`} fill="#fff" opacity={0.55} />
      <polygon points={`${x + 12 * s},${y} ${x + 13 * s},${y - 20 * s} ${x + 20 * s},${y - 30 * s} ${x + 25 * s},${y - 18 * s} ${x + 21 * s},${y}`} fill={color} />
    </g>
  );
}

function Cave({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  const stalactites = [10, 42, 70, 105, 140, 178, 215, 250, 290, 322, 356, 390];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b1428" />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={light} stopOpacity={0.55} />
          <stop offset="100%" stopColor={light} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Back wall */}
      <path d="M 0 150 Q 60 110 120 140 T 250 120 T 400 140 L 400 300 L 0 300 Z" fill="rgba(0,0,0,0.25)" />
      <ellipse cx="70" cy="200" rx="90" ry="60" fill={`url(#${id}-glow)`} className="bd-pulse" />
      <ellipse cx="340" cy="190" rx="90" ry="60" fill={`url(#${id}-glow)`} className="bd-pulse" style={{ animationDelay: '1.4s' }} />
      {/* Stalactites */}
      <g fill="rgba(12,8,20,0.75)">
        {stalactites.map((x, i) => (
          <polygon key={x} points={`${x - 14},0 ${x + 14},0 ${x + 2},${30 + ((i * 37) % 55)}`} />
        ))}
      </g>
      <g stroke={INK} strokeWidth={1.5} strokeLinejoin="round">
        <Crystal x={60} y={222} s={1.1} color={dark} light={light} delay={0} />
        <Crystal x={330} y={215} s={1.25} color={dark} light={light} delay={0.8} />
        <Crystal x={205} y={188} s={0.55} color={dark} light={light} delay={1.6} />
        <Crystal x={140} y={196} s={0.45} color={dark} light={light} delay={2.2} />
      </g>
      <g fill="#fff">
        {[
          [90, 120], [160, 80], [250, 100], [310, 70], [360, 130], [40, 90], [220, 150],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.8} className="bd-twinkle" style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
      </g>
    </>
  );
}

function Palm({ x, y, flip = false, scale = 1 }: { x: number; y: number; flip?: boolean; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`} className="bd-sway" style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d="M 0 0 Q 6 -60 22 -118 L 30 -116 Q 14 -60 10 0 Z" fill="#7a5233" />
      <g fill="#2f7d32">
        <path d="M 26 -118 q -40 -16 -66 10 q 30 -10 66 -10 Z" />
        <path d="M 26 -118 q 42 -18 66 8 q -32 -8 -66 -8 Z" />
        <path d="M 26 -118 q -16 -36 -50 -38 q 26 14 50 38 Z" />
        <path d="M 26 -118 q 18 -36 52 -34 q -28 12 -52 34 Z" />
        <path d="M 26 -118 q -4 26 -26 46 q 10 -24 26 -46 Z" />
      </g>
    </g>
  );
}

function Jungle({ colors: [, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffcf8f" />
          <stop offset="70%" stopColor="#d9f0c0" />
        </linearGradient>
        <radialGradient id={`${id}-lava`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffde59" />
          <stop offset="100%" stopColor="#ff6a3d" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Volcano with smoke */}
      <g className="bd-smoke-group">
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={262} cy={74} r={14} fill="#8d8a92" opacity={0.6} className="bd-smoke" style={{ animationDelay: `${i * 1.6}s` }} />
        ))}
      </g>
      <path d="M 170 220 L 240 88 Q 262 78 284 88 L 360 220 Z" fill="#8a6a5c" />
      <path d="M 240 88 Q 262 78 284 88 L 276 104 Q 262 96 248 104 Z" fill="#ff7a3d" />
      <ellipse cx="262" cy="86" rx="30" ry="14" fill={`url(#${id}-lava)`} className="bd-pulse" />
      <path d="M 252 104 q 4 22 -6 40 M 272 104 q -2 18 8 34" stroke="#ff7a3d" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />
      {/* Far forest */}
      <g fill="#5d9b4c" opacity={0.8}>
        {[0, 50, 95, 140, 300, 345, 390].map((x, i) => (
          <circle key={x} cx={x} cy={200 - (i % 3) * 8} r={34 + (i % 2) * 8} />
        ))}
      </g>
      <g fill="#447f39">
        {[20, 80, 330, 380].map((x, i) => (
          <circle key={x} cx={x} cy={215 + (i % 2) * 6} r={30} />
        ))}
      </g>
      <Palm x={34} y={236} scale={0.95} />
      <Palm x={372} y={232} flip scale={1.05} />
      {/* Hanging vines */}
      <g fill="none" stroke="#2f6d2c" strokeWidth={3} strokeLinecap="round">
        <path d="M 8 0 q 8 40 0 80" className="bd-sway" style={{ transformOrigin: '8px 0px' }} />
        <path d="M 40 0 q -6 30 4 56" className="bd-sway" style={{ transformOrigin: '40px 0px', animationDelay: '0.8s' }} />
        <path d="M 360 0 q 10 34 -2 70" className="bd-sway" style={{ transformOrigin: '360px 0px', animationDelay: '0.4s' }} />
        <path d="M 392 0 q -6 44 2 96" className="bd-sway" style={{ transformOrigin: '392px 0px', animationDelay: '1.2s' }} />
      </g>
      <g fill={light}>
        <ellipse cx="10" cy="40" rx="6" ry="3" transform="rotate(30 10 40)" />
        <ellipse cx="42" cy="34" rx="6" ry="3" transform="rotate(-30 42 34)" />
        <ellipse cx="362" cy="40" rx="6" ry="3" transform="rotate(-30 362 40)" />
        <ellipse cx="393" cy="60" rx="6" ry="3" transform="rotate(30 393 60)" />
      </g>
    </>
  );
}

function Mist({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark} />
          <stop offset="75%" stopColor={light} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      <path d="M 0 170 L 60 90 L 110 140 L 170 70 L 240 150 L 300 80 L 400 160 L 400 300 L 0 300 Z" fill="#ffffff" opacity={0.25} />
      <path d="M 0 200 L 50 140 L 120 190 L 190 120 L 260 190 L 330 130 L 400 190 L 400 300 L 0 300 Z" fill="#ffffff" opacity={0.3} />
      {/* Pines */}
      <g fill="#5d7a6a" opacity={0.75}>
        {[30, 62, 88, 300, 330, 366].map((x, i) => {
          const h = 46 + (i % 3) * 12;
          return <polygon key={x} points={`${x},${215 - h} ${x - 14},215 ${x + 14},215`} />;
        })}
      </g>
      {/* Drifting fog bands */}
      {[
        [130, 0, 22],
        [175, 6, 30],
        [205, 3, 26],
      ].map(([y, delay, dur], i) => (
        <g key={i} className="bd-fog" style={{ animationDelay: `-${delay}s`, animationDuration: `${dur}s` }}>
          <ellipse cx="80" cy={y} rx="120" ry="14" fill="#fff" opacity={0.55} />
          <ellipse cx="330" cy={y + 6} rx="130" ry="12" fill="#fff" opacity={0.5} />
          <ellipse cx="580" cy={y} rx="120" ry="14" fill="#fff" opacity={0.55} />
        </g>
      ))}
      <g fill="#fff">
        {[
          [60, 40], [150, 30], [240, 50], [340, 36],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.6} className="bd-twinkle" style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
      </g>
    </>
  );
}

export function ExpeditionBackdrop({ scene, colors }: { scene: ExpeditionScene; colors: [string, string] }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`backdrop backdrop--${scene}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden>
      {scene === 'cave' && <Cave colors={colors} id={id} />}
      {scene === 'jungle' && <Jungle colors={colors} id={id} />}
      {scene === 'mist' && <Mist colors={colors} id={id} />}
    </svg>
  );
}
