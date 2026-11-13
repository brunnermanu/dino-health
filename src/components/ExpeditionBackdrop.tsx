import { useId, type ReactNode } from 'react';
import type { ExpeditionScene } from '../domain/catalog/expeditions';
import './backdrop.css';

/**
 * Landscapes for the home screen during an expedition. Drawn in a 400×300
 * box (scaled to cover the scene); the lower part is hidden behind the
 * scene ground (coloured per landscape in index.css / backdrop.css: `.scene--exp-cave` …).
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

/** A fern frond: curved stem with leaflets on both sides, pointing up from (0,0). */
function Frond({ len, bend = 0.3, color, rib }: { len: number; bend?: number; color: string; rib?: string }) {
  const n = 9;
  const leaves: string[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const px = bend * t * t * len;
    const py = -len * t;
    const s = len * 0.3 * (1 - t * 0.8);
    leaves.push(`M ${px} ${py} q ${-s * 0.5} ${-s * 0.55} ${-s} ${-s * 0.35} q ${s * 0.55} ${s * 0.12} ${s} ${s * 0.35} Z`);
    leaves.push(`M ${px} ${py} q ${s * 0.5} ${-s * 0.55} ${s} ${-s * 0.35} q ${-s * 0.55} ${s * 0.12} ${-s} ${s * 0.35} Z`);
  }
  return (
    <>
      <path d={leaves.join(' ')} fill={color} />
      <path d={`M 0 0 Q 0 ${-len * 0.5} ${bend * len} ${-len}`} stroke={rib ?? color} strokeWidth={len * 0.025} fill="none" strokeLinecap="round" />
    </>
  );
}

/** A tuft of fronds, gently swaying around its base. */
function FernTuft({
  x,
  y,
  len,
  color,
  rib,
  delay = 0,
  angles = [-55, -25, 0, 25, 55],
}: {
  x: number;
  y: number;
  len: number;
  color: string;
  rib?: string;
  delay?: number;
  angles?: number[];
}) {
  return (
    <g className="bd-sway" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` }}>
      {angles.map((a) => (
        <g key={a} transform={`translate(${x} ${y}) rotate(${a})`}>
          <Frond len={len * (1 - Math.abs(a) / 220)} bend={a < 0 ? -0.25 : 0.25} color={color} rib={rib} />
        </g>
      ))}
    </g>
  );
}

function Jungle({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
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
        {[0, 50, 95, 140, 190, 300, 345, 390].map((x, i) => (
          <circle key={x} cx={x} cy={200 - (i % 3) * 8} r={34 + (i % 2) * 8} />
        ))}
      </g>
      {/* Tree ferns in the distance */}
      {[
        [130, 205, 0.7],
        [205, 210, 0.55],
        [300, 206, 0.8],
      ].map(([x, y, s], i) => (
        <g key={i}>
          <path d={`M ${x - 2} ${y} L ${x - 1.5} ${y - 70 * s} L ${x + 1.5} ${y - 70 * s} L ${x + 2} ${y} Z`} fill="#6b4a2f" />
          <FernTuft x={x} y={y - 70 * s} len={46 * s} color="#3f8a3a" delay={i * 0.7} angles={[-80, -45, -15, 15, 45, 80]} />
        </g>
      ))}
      <g fill="#447f39">
        {[20, 80, 330, 380].map((x, i) => (
          <circle key={x} cx={x} cy={215 + (i % 2) * 6} r={30} />
        ))}
      </g>
      <Palm x={34} y={236} scale={0.95} />
      <Palm x={372} y={232} flip scale={1.05} />
      {/* Dense ferns along the horizon */}
      <FernTuft x={70} y={222} len={46} color="#2f7d32" rib="#245f27" delay={0.3} />
      <FernTuft x={160} y={220} len={34} color="#3c8f3a" delay={1.1} />
      <FernTuft x={250} y={221} len={38} color="#2f7d32" rib="#245f27" delay={0.6} />
      <FernTuft x={330} y={222} len={48} color={dark} delay={1.6} />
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

function Pine({ x, y, h, fill }: { x: number; y: number; h: number; fill: string }) {
  const w = h * 0.32;
  return (
    <g fill={fill}>
      <rect x={x - 1.5} y={y - h * 0.15} width={3} height={h * 0.15} />
      <polygon points={`${x},${y - h} ${x - w * 0.6},${y - h * 0.55} ${x + w * 0.6},${y - h * 0.55}`} />
      <polygon points={`${x},${y - h * 0.78} ${x - w * 0.8},${y - h * 0.32} ${x + w * 0.8},${y - h * 0.32}`} />
      <polygon points={`${x},${y - h * 0.55} ${x - w},${y - h * 0.12} ${x + w},${y - h * 0.12}`} />
    </g>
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
      {/* Far forest, fading into the fog */}
      <g opacity={0.35}>
        {[10, 34, 58, 120, 146, 172, 228, 254, 280, 340, 366, 392].map((x, i) => (
          <Pine key={x} x={x} y={190} h={40 + ((i * 7) % 18)} fill="#5d7a6a" />
        ))}
      </g>
      <path d="M 0 200 L 50 140 L 120 190 L 190 120 L 260 190 L 330 130 L 400 190 L 400 300 L 0 300 Z" fill="#ffffff" opacity={0.3} />
      {/* Middle forest */}
      <g opacity={0.6}>
        {[18, 46, 96, 200, 312, 350, 384].map((x, i) => (
          <Pine key={x} x={x} y={206} h={52 + ((i * 11) % 20)} fill="#4f6d5e" />
        ))}
      </g>
      {/* Near pines */}
      <g opacity={0.85}>
        {[30, 62, 88, 300, 330, 366].map((x, i) => (
          <Pine key={x} x={x} y={218} h={66 + (i % 3) * 14} fill="#3f5a4d" />
        ))}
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

/** Rising sparks (volcano) — `color` is the glow colour. */
function Embers({ points, color }: { points: [number, number][]; color: string }) {
  return (
    <g fill={color}>
      {points.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={1.4 + (i % 3) * 0.5}
          className="bd-ember"
          style={{ animationDelay: `${-(i * 0.73) % 4}s`, animationDuration: `${3 + (i % 4) * 0.7}s` }}
        />
      ))}
    </g>
  );
}

function Volcano({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e0d1a" />
          <stop offset="45%" stopColor={dark} />
          <stop offset="85%" stopColor="#ff7a3d" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffd25a" stopOpacity={0.9} />
          <stop offset="60%" stopColor="#ff5a1f" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#ff5a1f" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-lava`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe27a" />
          <stop offset="100%" stopColor="#ff4b1f" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Ash clouds */}
      <g fill="#3a2630" opacity={0.6}>
        <ellipse cx="90" cy="40" rx="110" ry="22" />
        <ellipse cx="320" cy="28" rx="120" ry="20" />
      </g>
      {/* Far volcano */}
      <path d="M 20 215 L 92 110 Q 104 102 116 110 L 190 215 Z" fill="#4a3240" />
      <ellipse cx="104" cy="108" rx="22" ry="10" fill={`url(#${id}-glow)`} className="bd-pulse" />
      {/* Smoke */}
      {[0, 1, 2, 3].map((i) => (
        <circle key={`s${i}`} cx={250} cy={66} r={16} fill="#5b4a52" opacity={0.7} className="bd-smoke" style={{ animationDelay: `${i * 1.2}s` }} />
      ))}
      {[0, 1].map((i) => (
        <circle key={`t${i}`} cx={104} cy={104} r={9} fill="#5b4a52" opacity={0.6} className="bd-smoke" style={{ animationDelay: `${0.6 + i * 2.4}s` }} />
      ))}
      {/* Main volcano */}
      <path d="M 130 220 L 222 74 Q 250 62 278 74 L 380 220 Z" fill="#2b1f2a" />
      <path d="M 222 74 L 200 110 L 240 96 Z M 278 74 L 300 112 L 262 98 Z" fill="#3d2b38" />
      <ellipse cx="250" cy="72" rx="40" ry="18" fill={`url(#${id}-glow)`} className="bd-pulse" />
      <path d="M 228 76 Q 250 66 272 76 L 266 84 Q 250 78 234 84 Z" fill={`url(#${id}-lava)`} />
      {/* Lava rivers flowing down */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 240 82 Q 228 120 238 150 T 214 220" stroke="#ff5a1f" strokeWidth={9} opacity={0.45} className="bd-pulse" />
        <path d="M 240 82 Q 228 120 238 150 T 214 220" stroke={`url(#${id}-lava)`} strokeWidth={4.5} />
        <path d="M 240 82 Q 228 120 238 150 T 214 220" stroke="#fff3b0" strokeWidth={1.6} strokeDasharray="6 10" className="bd-flow" />
        <path d="M 262 82 Q 280 116 270 146 T 304 220" stroke="#ff5a1f" strokeWidth={8} opacity={0.45} className="bd-pulse" style={{ animationDelay: '1s' }} />
        <path d="M 262 82 Q 280 116 270 146 T 304 220" stroke={`url(#${id}-lava)`} strokeWidth={4} />
        <path d="M 262 82 Q 280 116 270 146 T 304 220" stroke="#fff3b0" strokeWidth={1.4} strokeDasharray="5 11" className="bd-flow" style={{ animationDelay: '-0.7s' }} />
      </g>
      {/* Basalt columns and rocks */}
      <g fill="#1a1219">
        <path d="M 0 222 L 0 168 L 14 160 L 26 166 L 26 222 Z" />
        <path d="M 26 222 L 26 178 L 40 172 L 52 180 L 52 222 Z" />
        <path d="M 52 222 L 52 192 L 64 188 L 76 194 L 76 222 Z" />
        <path d="M 340 222 L 340 186 L 354 180 L 366 186 L 366 222 Z" />
        <path d="M 366 222 L 366 164 L 380 156 L 394 164 L 394 222 Z" />
        <path d="M 394 222 L 394 176 L 400 174 L 400 222 Z" />
      </g>
      <g stroke="#3b2b37" strokeWidth={1.2}>
        <path d="M 13 160 L 13 222 M 39 172 L 39 222 M 353 180 L 353 222 M 380 156 L 380 222" />
      </g>
      {/* Lava pool glow on the horizon */}
      <ellipse cx="200" cy="216" rx="90" ry="10" fill={`url(#${id}-glow)`} className="bd-pulse" style={{ animationDelay: '0.5s' }} />
      <ellipse cx="200" cy="214" rx="140" ry="16" fill={light} opacity={0.12} />
      <Embers
        color="#ffb04a"
        points={[
          [230, 90], [252, 80], [270, 92], [244, 120], [262, 110], [100, 120], [110, 130], [180, 210], [220, 215],
          [300, 205], [150, 200], [330, 210], [60, 205], [270, 160],
        ]}
      />
    </>
  );
}

function Glacier({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark} />
          <stop offset="55%" stopColor="#8fc3e8" />
          <stop offset="100%" stopColor="#e6f6ff" />
        </linearGradient>
        <linearGradient id={`${id}-aurora`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={light} stopOpacity={0} />
          <stop offset="50%" stopColor="#8ff0c8" stopOpacity={0.55} />
          <stop offset="100%" stopColor={light} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4fcff" />
          <stop offset="100%" stopColor="#8cc6ea" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Aurora */}
      <g className="bd-aurora">
        <path d="M -20 70 Q 60 20 140 60 T 300 40 T 420 60 L 420 100 Q 340 80 300 90 T 140 100 T -20 110 Z" fill={`url(#${id}-aurora)`} />
      </g>
      <g className="bd-aurora" style={{ animationDelay: '-4s', animationDuration: '11s' }}>
        <path d="M -20 40 Q 80 10 160 36 T 330 22 T 420 34 L 420 58 Q 330 46 250 60 T 80 64 T -20 70 Z" fill={`url(#${id}-aurora)`} opacity={0.7} />
      </g>
      {/* Far icy mountains */}
      <path d="M 0 180 L 50 110 L 90 150 L 150 80 L 210 150 L 260 100 L 320 160 L 370 105 L 400 140 L 400 300 L 0 300 Z" fill="#a9cdea" />
      <path d="M 50 110 L 64 130 L 56 128 L 46 136 L 38 127 Z M 150 80 L 170 108 L 158 104 L 148 114 L 136 100 Z M 260 100 L 276 122 L 264 118 L 254 126 L 246 118 Z M 370 105 L 386 128 L 374 124 L 364 132 L 356 124 Z" fill="#f4fbff" />
      {/* Glacier tongue */}
      <path d="M 0 220 L 0 176 Q 60 160 120 172 L 170 150 L 230 166 Q 300 150 360 168 L 400 160 L 400 220 Z" fill={`url(#${id}-ice)`} />
      <g stroke="#7fb6dc" strokeWidth={1.4} fill="none" opacity={0.8}>
        <path d="M 30 182 l 12 18 M 120 174 l -8 22 M 170 152 l 6 30 M 240 168 l -10 26 M 320 162 l 8 24 M 372 166 l -6 20" />
      </g>
      {/* Ice shards */}
      <g stroke="#6aa7d4" strokeWidth={1} strokeLinejoin="round">
        {[
          [70, 220, 1],
          [100, 222, 0.6],
          [300, 222, 0.8],
          [334, 220, 1.2],
          [190, 220, 0.5],
        ].map(([x, y, s], i) => (
          <g key={i} className="bd-glow" style={{ animationDelay: `${i * 0.6}s` }}>
            <polygon points={`${x - 8 * s},${y} ${x - 2 * s},${y - 38 * s} ${x + 6 * s},${y}`} fill="#d8f1ff" />
            <polygon points={`${x + 2 * s},${y} ${x + 10 * s},${y - 24 * s} ${x + 14 * s},${y}`} fill="#a8d8f5" />
            <polygon points={`${x - 2 * s},${y - 38 * s} ${x},${y} ${x - 5 * s},${y}`} fill="#fff" opacity={0.7} stroke="none" />
          </g>
        ))}
      </g>
      {/* Snowfall */}
      <g fill="#fff">
        {Array.from({ length: 22 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 53) % 400}
            cy={-8}
            r={1.2 + (i % 3) * 0.6}
            opacity={0.9}
            className="bd-snow"
            style={{ animationDelay: `${-((i * 1.37) % 9)}s`, animationDuration: `${7 + (i % 5)}s` }}
          />
        ))}
      </g>
    </>
  );
}

function Lagoon({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5ec8f2" />
          <stop offset="70%" stopColor="#fff0cc" />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1fb5c2" />
          <stop offset="100%" stopColor={light} />
        </linearGradient>
        <linearGradient id={`${id}-fall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6fbff" />
          <stop offset="100%" stopColor="#9fe6ef" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Sun */}
      <circle cx="300" cy="60" r="34" fill="#fff3b8" opacity={0.6} className="bd-pulse" />
      <circle cx="300" cy="60" r="22" fill="#ffe27a" />
      {/* Distant islands */}
      <path d="M 150 170 Q 190 140 230 170 Z" fill="#6fae8c" opacity={0.7} />
      <path d="M 250 170 Q 270 156 290 170 Z" fill="#6fae8c" opacity={0.6} />
      {/* Sea + lagoon */}
      <rect x="0" y="168" width="400" height="60" fill={`url(#${id}-water)`} />
      <g stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.8}>
        {[
          [176, 0],
          [186, 1.2],
          [196, 0.5],
          [206, 1.8],
        ].map(([y, d], i) => (
          <path
            key={i}
            d={`M ${-20 + i * 30} ${y} q 8 -4 16 0 M ${80 + i * 25} ${y} q 8 -4 16 0 M ${190 + i * 18} ${y} q 8 -4 16 0 M ${300 - i * 20} ${y} q 8 -4 16 0`}
            className="bd-wave"
            style={{ animationDelay: `${-d}s` }}
          />
        ))}
      </g>
      <g fill="#fff">
        {[
          [120, 182], [220, 192], [330, 186], [260, 204], [160, 210],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.6} className="bd-twinkle" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
      </g>
      {/* Cliff with waterfall */}
      <path d="M 0 60 L 60 56 Q 84 60 92 80 L 100 140 Q 104 180 120 222 L 0 222 Z" fill="#8f7560" />
      <path d="M 0 60 L 60 56 Q 84 60 92 80 L 96 104 Q 70 96 50 100 L 0 96 Z" fill="#a38870" />
      <path d="M 0 62 Q 30 46 62 54 Q 84 52 94 70 Q 70 66 40 70 Q 20 70 0 74 Z" fill="#4f9b55" />
      <path d="M 64 66 L 84 66 L 92 200 L 56 200 Z" fill={`url(#${id}-fall)`} />
      <g stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.85}>
        <path d="M 68 70 L 62 198" strokeDasharray="10 14" className="bd-fall" />
        <path d="M 75 70 L 74 198" strokeDasharray="14 10" className="bd-fall" style={{ animationDelay: '-0.3s' }} />
        <path d="M 82 70 L 86 198" strokeDasharray="8 16" className="bd-fall" style={{ animationDelay: '-0.6s' }} />
      </g>
      <g fill="#fff" opacity={0.85}>
        <ellipse cx="74" cy="202" rx="26" ry="7" className="bd-pulse" />
        <circle cx="56" cy="198" r="6" />
        <circle cx="92" cy="198" r="6" />
      </g>
      {/* Sandy shore */}
      <path d="M 100 228 Q 200 206 300 214 Q 360 218 400 210 L 400 300 L 100 300 Z" fill="#f2d79a" />
      <path d="M 104 224 Q 200 204 300 212 Q 360 216 400 208" stroke="#fff" strokeWidth={2} fill="none" opacity={0.7} className="bd-wave" />
      {/* Palms */}
      <Palm x={310} y={222} scale={0.8} flip />
      <Palm x={356} y={226} scale={1.05} />
      <Palm x={250} y={220} scale={0.55} />
      <g fill={dark} opacity={0.25}>
        <ellipse cx="330" cy="224" rx="40" ry="4" />
      </g>
    </>
  );
}

function Cactus({ x, y, h, fill }: { x: number; y: number; h: number; fill: string }) {
  const w = h * 0.16;
  return (
    <g fill={fill} stroke="rgba(60,30,20,0.35)" strokeWidth={1}>
      <rect x={x - w / 2} y={y - h} width={w} height={h} rx={w / 2} />
      <path d={`M ${x - w / 2} ${y - h * 0.45} h ${-w * 0.9} q ${-w * 0.5} 0 ${-w * 0.5} ${-w * 0.5} v ${-h * 0.25} a ${w * 0.4} ${w * 0.4} 0 0 1 ${w * 0.8} 0 v ${h * 0.2} h ${w * 0.6} Z`} />
      <path d={`M ${x + w / 2} ${y - h * 0.6} h ${w * 0.9} q ${w * 0.5} 0 ${w * 0.5} ${-w * 0.5} v ${-h * 0.18} a ${w * 0.4} ${w * 0.4} 0 0 0 ${-w * 0.8} 0 v ${h * 0.13} h ${-w * 0.6} Z`} />
    </g>
  );
}

function Canyon({ colors: [dark, light], id }: { colors: [string, string]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9e5a" />
          <stop offset="65%" stopColor="#ffe3a3" />
        </linearGradient>
        <pattern id={`${id}-strata`} width="400" height="18" patternUnits="userSpaceOnUse">
          <rect width="400" height="7" fill="#000" opacity={0.08} />
          <rect y="11" width="400" height="3" fill="#fff" opacity={0.1} />
        </pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      {/* Sun */}
      <circle cx="90" cy="64" r="40" fill="#fff5c4" opacity={0.5} className="bd-pulse" />
      <circle cx="90" cy="64" r="24" fill="#fff0a8" />
      {/* Far mesas */}
      <path d="M 0 170 L 0 140 L 40 140 L 48 128 L 110 128 L 118 150 L 160 150 L 170 120 L 230 120 L 236 140 L 270 140 L 270 170 Z" fill={light} opacity={0.75} />
      <path d="M 260 170 L 270 112 L 330 112 L 338 132 L 400 132 L 400 170 Z" fill={light} opacity={0.6} />
      {/* Middle mesas, layered */}
      <g>
        <path d="M 0 200 L 0 110 L 18 104 L 70 104 L 80 120 L 84 150 L 100 168 L 100 200 Z" fill="#c4603a" />
        <path d="M 290 200 L 292 156 L 304 130 L 312 92 L 370 92 L 378 104 L 400 104 L 400 200 Z" fill="#b8532f" />
        <path d="M 0 200 L 0 110 L 18 104 L 70 104 L 80 120 L 84 150 L 100 168 L 100 200 Z M 290 200 L 292 156 L 304 130 L 312 92 L 370 92 L 378 104 L 400 104 L 400 200 Z" fill={`url(#${id}-strata)`} />
        <path d="M 18 104 L 70 104 L 80 120 L 10 120 Z M 312 92 L 370 92 L 378 104 L 308 106 Z" fill="#e88a52" />
      </g>
      {/* Butte in the middle distance */}
      <path d="M 170 200 L 176 160 L 186 150 L 200 150 L 208 164 L 214 200 Z" fill="#d2703f" />
      <path d="M 176 160 L 186 150 L 200 150 L 208 164 Z" fill="#ef9a5c" />
      {/* Near canyon walls */}
      <path d="M 0 222 L 0 168 Q 30 160 54 172 L 70 196 L 130 206 L 160 222 Z" fill="#9c4428" />
      <path d="M 400 222 L 400 162 Q 360 158 340 176 L 320 200 L 260 210 L 240 222 Z" fill="#a34a2c" />
      <path d="M 0 222 L 0 168 Q 30 160 54 172 L 70 196 L 130 206 L 160 222 Z M 400 222 L 400 162 Q 360 158 340 176 L 320 200 L 260 210 L 240 222 Z" fill={`url(#${id}-strata)`} />
      <path d="M 0 180 Q 30 174 56 182 M 400 176 Q 368 172 348 186" stroke={dark} strokeWidth={2} fill="none" opacity={0.3} />
      {/* Heat shimmer */}
      <g stroke="#fff" strokeWidth={1.2} fill="none" opacity={0.5}>
        {[150, 172, 194].map((y, i) => (
          <path key={y} d={`M 110 ${y} q 10 -4 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0`} className="bd-shimmer" style={{ animationDelay: `${-i * 0.8}s` }} />
        ))}
      </g>
      {/* Prehistoric cacti-like plants */}
      <Cactus x={128} y={214} h={34} fill="#5f8f3e" />
      <Cactus x={276} y={216} h={44} fill="#557f38" />
      <Cactus x={226} y={212} h={20} fill="#6c9a46" />
      {/* Tumbling dust */}
      {[0, 1].map((i) => (
        <g key={i} className="bd-tumble" style={{ animationDelay: `${-i * 6}s`, animationDuration: `${11 + i * 3}s` }}>
          <g transform={`translate(0 ${206 + i * 8})`}>
            <g className="bd-roll">
              <circle r={7} fill="none" stroke="#a87a4a" strokeWidth={1.4} strokeDasharray="3 2" />
              <path d="M -6 0 L 6 0 M 0 -6 L 0 6 M -4 -4 L 4 4" stroke="#a87a4a" strokeWidth={1} />
            </g>
          </g>
          <ellipse cx={-10} cy={210 + i * 8} rx={12} ry={3} fill="#e8b47a" opacity={0.5} />
        </g>
      ))}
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
      {scene === 'volcano' && <Volcano colors={colors} id={id} />}
      {scene === 'glacier' && <Glacier colors={colors} id={id} />}
      {scene === 'lagoon' && <Lagoon colors={colors} id={id} />}
      {scene === 'canyon' && <Canyon colors={colors} id={id} />}
    </svg>
  );
}

/* =====================================================================
   Foreground: things in front of the dino, near the left / right edges.
   Drawn in a 400×328 box (= the scene's 10:8.2 aspect ratio), so
   x / 4 = left % and (328 − y) / 3.28 = bottom %.
   Everything is drawn for the LEFT edge; <Right> mirrors it to the right.
   ===================================================================== */

/**
 * Where a small (~22 % wide) dino can hide behind a foreground element:
 * `left` = left edge of the sprite box, `bottom` = its bottom edge, both in %
 * of the scene. The element covers the whole box from there.
 */
export const PEEK_SPOT: Record<ExpeditionScene, { left: number; bottom: number }> = {
  cave: { left: 79, bottom: 2 },
  jungle: { left: -1, bottom: 2 },
  mist: { left: 79, bottom: 2 },
  volcano: { left: 0, bottom: 2 },
  glacier: { left: 79, bottom: 2 },
  lagoon: { left: 0, bottom: 2 },
  canyon: { left: 79, bottom: 2 },
};

/** Mirrors its children from the left edge to the right edge. */
function Right({ children }: { children: ReactNode }) {
  return <g transform="translate(400 0) scale(-1 1)">{children}</g>;
}

/** Big rounded rock that hides a peeking dino (covers x 0…92, y 226…328). */
const HIDE_ROCK = 'M -6 328 L -6 222 Q 6 200 40 204 Q 84 206 100 236 Q 110 270 106 328 Z';

function FgCave({ colors: [dark, light] }: { colors: [string, string] }) {
  return (
    <>
      <g stroke={INK} strokeWidth={1.5} strokeLinejoin="round">
        <Crystal x={16} y={330} s={1.5} color={dark} light={light} delay={0.4} />
        <Crystal x={44} y={334} s={0.8} color={dark} light={light} delay={1.2} />
      </g>
      <Right>
        <path d={HIDE_ROCK} fill="#2c2238" />
        <path d="M 6 214 Q 40 200 80 214 Q 60 210 30 218 Z" fill="#4a3b5e" />
        <g stroke={INK} strokeWidth={1.5} strokeLinejoin="round">
          <Crystal x={70} y={226} s={0.7} color={dark} light={light} delay={2} />
        </g>
      </Right>
    </>
  );
}

function FgJungle({ colors: [dark, light] }: { colors: [string, string] }) {
  return (
    <>
      {/* Dense fern bush hiding spot (left) */}
      <path d="M -6 328 L -6 214 Q 20 196 50 206 Q 92 210 104 246 Q 110 290 104 328 Z" fill="#1f5a25" />
      <FernTuft x={44} y={330} len={130} color="#2f7d32" rib="#1e5222" angles={[-50, -25, 0, 22, 48]} />
      <FernTuft x={-4} y={330} len={110} color={dark} delay={1} angles={[10, 35, 60]} />
      <Right>
        <FernTuft x={10} y={332} len={120} color="#2f7d32" rib="#1e5222" delay={0.6} angles={[-10, 15, 40, 65]} />
        <FernTuft x={40} y={334} len={70} color="#3c8f3a" delay={1.8} angles={[-30, 0, 30, 60]} />
        <g fill={light}>
          <circle cx={26} cy={246} r={4} />
          <circle cx={34} cy={252} r={3} />
        </g>
      </Right>
    </>
  );
}

function FgMist({ colors: [dark] }: { colors: [string, string] }) {
  return (
    <>
      {/* Tree trunk at the left edge */}
      <path d="M -6 328 L -6 0 L 30 0 Q 26 200 38 328 Z" fill="#3a3a34" />
      <path d="M 6 0 Q 4 160 12 328" stroke="#56564c" strokeWidth={3} fill="none" />
      <path d="M 30 300 q 16 10 24 28 L 20 328 Z" fill="#3a3a34" />
      <Right>
        <path d={HIDE_ROCK} fill="#596a5c" />
        <path d="M -6 222 Q 6 200 40 204 Q 84 206 100 236 Q 80 222 40 218 Q 10 216 -6 230 Z" fill="#7d9a6a" />
        <FernTuft x={86} y={332} len={60} color={dark} angles={[-50, -20, 10]} delay={0.9} />
      </Right>
      <g className="bd-fog" style={{ animationDuration: '34s' }} opacity={0.5}>
        <ellipse cx="60" cy="318" rx="110" ry="14" fill="#fff" />
        <ellipse cx="560" cy="318" rx="110" ry="14" fill="#fff" />
      </g>
    </>
  );
}

function FgVolcano() {
  return (
    <>
      <path d={HIDE_ROCK} fill="#1d151c" />
      <path d="M 10 212 Q 40 200 74 212 L 60 222 Q 36 214 16 222 Z" fill="#33262f" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 30 328 L 36 296 L 24 270 L 40 246" stroke="#ff5a1f" strokeWidth={5} opacity={0.5} className="bd-pulse" />
        <path d="M 30 328 L 36 296 L 24 270 L 40 246 M 36 296 L 62 280 L 70 258" stroke="#ffb04a" strokeWidth={2} />
      </g>
      <Right>
        <path d="M -6 328 L -6 264 Q 10 248 34 256 Q 54 262 58 296 L 60 328 Z" fill="#1d151c" />
        <path d="M 6 328 L 14 296 L 4 276" stroke="#ffb04a" strokeWidth={2} fill="none" className="bd-pulse" />
        <path d="M 0 316 Q 60 300 120 320 L 120 328 L 0 328 Z" fill="#ff6a2a" opacity={0.35} className="bd-pulse" />
      </Right>
      <Embers color="#ffcf6a" points={[[20, 240], [60, 250], [90, 280], [330, 290], [360, 270], [380, 300]]} />
    </>
  );
}

function FgGlacier({ colors: [, light] }: { colors: [string, string] }) {
  return (
    <>
      <g stroke="#6aa7d4" strokeWidth={1.2} strokeLinejoin="round">
        <polygon points="-6,328 -6,232 12,196 26,250 40,224 52,328" fill="#d8f1ff" />
        <polygon points="12,196 18,240 26,250" fill="#fff" stroke="none" opacity={0.8} />
        <polygon points="40,224 48,270 56,328 46,328" fill="#a8d8f5" />
      </g>
      <Right>
        <g stroke="#6aa7d4" strokeWidth={1.4} strokeLinejoin="round">
          <path d="M -6 328 L -6 216 L 30 204 L 92 214 L 104 250 L 100 328 Z" fill="#cfeaff" />
          <path d="M -6 216 L 30 204 L 92 214 L 54 226 Z" fill="#f4fcff" />
          <path d="M 54 226 L 92 214 L 104 250 L 100 328 L 66 328 Z" fill="#9fcfee" />
        </g>
        <path d="M 14 236 L 22 280 M 40 240 L 34 300" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
        <path d="M -6 212 Q 30 196 94 212 Q 60 206 30 210 Z" fill="#fff" />
        <circle cx={40} cy={250} r={10} fill={light} opacity={0.2} className="bd-pulse" />
      </Right>
    </>
  );
}

function FgLagoon() {
  return (
    <>
      {/* Beach rock + plants (left) */}
      <path d={HIDE_ROCK} fill="#8f7560" />
      <path d="M -6 222 Q 6 200 40 204 Q 84 206 100 236 Q 70 220 40 220 Q 10 222 -6 234 Z" fill="#a8907a" />
      <FernTuft x={70} y={236} len={46} color="#3f9a4a" angles={[-40, -10, 20, 50]} delay={0.5} />
      <Right>
        {/* Palm trunk + fronds hanging in from the top right */}
        <g className="bd-sway" style={{ transformOrigin: '30px 328px' }}>
          <path d="M 10 328 Q 34 220 70 70 L 84 74 Q 52 220 32 328 Z" fill="#7a5233" />
          <g stroke="#5e3d24" strokeWidth={1.5}>
            {[300, 260, 220, 180, 140, 100].map((y) => (
              <path key={y} d={`M ${20 + (328 - y) * 0.2} ${y} l 16 -4`} />
            ))}
          </g>
          <g fill="#2f8a3a">
            <path d="M 76 72 q -50 -10 -90 30 q 40 -16 90 -30 Z" />
            <path d="M 76 72 q 30 30 30 80 q -10 -46 -30 -80 Z" />
            <path d="M 76 72 q -10 -50 -60 -70 q 40 34 60 70 Z" />
            <path d="M 76 72 q 40 -30 80 -10 q -44 -4 -80 10 Z" />
            <path d="M 76 72 q -40 30 -50 80 q 20 -50 50 -80 Z" />
          </g>
        </g>
        <path d="M -6 328 Q 30 304 80 316 L 90 328 Z" fill="#e8c987" />
      </Right>
    </>
  );
}

function FgCanyon() {
  return (
    <>
      <Cactus x={22} y={334} h={118} fill="#557f38" />
      <path d="M -6 328 Q 30 306 70 318 L 74 328 Z" fill="#b4552f" />
      <Right>
        <path d={HIDE_ROCK} fill="#a34a2c" />
        <path d="M -6 240 Q 40 228 104 250 M -6 270 Q 50 258 108 280 M -6 300 Q 50 290 108 306" stroke="#7d3520" strokeWidth={3} fill="none" opacity={0.6} />
        <path d="M -6 222 Q 6 200 40 204 Q 84 206 100 236 Q 70 222 40 220 Q 10 220 -6 232 Z" fill="#d47a48" />
        <Cactus x={84} y={240} h={40} fill="#6c9a46" />
      </Right>
    </>
  );
}

export function ExpeditionForeground({ scene, colors }: { scene: ExpeditionScene; colors: [string, string] }) {
  return (
    <svg className={`foreground foreground--${scene}`} viewBox="0 0 400 328" preserveAspectRatio="xMidYMax slice" aria-hidden>
      {scene === 'cave' && <FgCave colors={colors} />}
      {scene === 'jungle' && <FgJungle colors={colors} />}
      {scene === 'mist' && <FgMist colors={colors} />}
      {scene === 'volcano' && <FgVolcano />}
      {scene === 'glacier' && <FgGlacier colors={colors} />}
      {scene === 'lagoon' && <FgLagoon />}
      {scene === 'canyon' && <FgCanyon />}
    </svg>
  );
}
