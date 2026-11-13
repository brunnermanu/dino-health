import { INK } from './palette';
import type { Expression } from './types';

interface EyeProps {
  cx: number;
  cy: number;
  r: number;
  expression: Expression;
  /** Skin colour used for eyelids. */
  lid: string;
}

const lineProps = (width: number) => ({
  fill: 'none',
  stroke: INK,
  strokeWidth: width,
  strokeLinecap: 'round' as const,
});

export function Eye({ cx, cy, r, expression, lid }: EyeProps) {
  switch (expression) {
    case 'joy':
      // Closed "^" eye
      return <path d={`M ${cx - r} ${cy + r * 0.3} Q ${cx} ${cy - r * 1.3} ${cx + r} ${cy + r * 0.3}`} {...lineProps(r * 0.45)} />;
    case 'sleep':
    case 'relax':
      // Closed, relaxed "‿" eye
      return <path d={`M ${cx - r} ${cy} Q ${cx} ${cy + r * 0.9} ${cx + r} ${cy}`} {...lineProps(r * 0.4)} />;
    case 'rub':
      // Tightly squeezed eye
      return (
        <g>
          <path d={`M ${cx - r} ${cy + r * 0.2} Q ${cx} ${cy - r * 0.5} ${cx + r} ${cy + r * 0.2}`} {...lineProps(r * 0.4)} />
          <path d={`M ${cx + r * 0.9} ${cy + r * 0.2} l ${r * 0.5} ${r * 0.3}`} {...lineProps(r * 0.25)} />
        </g>
      );
    case 'sleepy':
    case 'tired': {
      const lidY = expression === 'sleepy' ? cy - r * 0.1 : cy + r * 0.15;
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill="#fff" />
          <circle cx={cx + r * 0.2} cy={cy + r * 0.35} r={r * 0.5} fill={INK} stroke="none" />
          <path d={`M ${cx - r - 1} ${lidY} A ${r + 1} ${r + 1} 0 0 1 ${cx + r + 1} ${lidY} Z`} fill={lid} />
        </g>
      );
    }
    case 'sick':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill="#fff" />
          <path
            d={`M ${cx} ${cy} m ${-r * 0.15} 0 a ${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.35} ${r * 0.15} a ${r * 0.45} ${r * 0.45} 0 1 1 ${-r * 0.75} ${-r * 0.35} a ${r * 0.62} ${r * 0.62} 0 1 1 ${r * 1.1} ${r * 0.5}`}
            {...lineProps(r * 0.2)}
          />
        </g>
      );
    default: {
      const pupil = expression === 'happy' ? 0.62 : 0.56;
      return (
        <g className="dino-eye">
          <circle cx={cx} cy={cy} r={r} fill="#fff" />
          <circle cx={cx + r * 0.2} cy={cy} r={r * pupil} fill={INK} stroke="none" />
          <circle cx={cx + r * 0.38} cy={cy - r * 0.22} r={r * 0.22} fill="#fff" stroke="none" />
        </g>
      );
    }
  }
}

interface MouthProps {
  x: number;
  y: number;
  w: number;
  expression: Expression;
}

export function Mouth({ x, y, w, expression }: MouthProps) {
  const line = lineProps(Math.max(2, w * 0.12));
  switch (expression) {
    case 'joy':
    case 'happy': {
      const depth = expression === 'joy' ? 0.8 : 0.55;
      return (
        <g>
          <path d={`M ${x} ${y} Q ${x + w / 2} ${y + w * depth} ${x + w} ${y} Z`} fill="#8a2c3b" strokeWidth={2} />
          <path d={`M ${x + w * 0.3} ${y + w * depth * 0.4} Q ${x + w * 0.5} ${y + w * depth * 0.22} ${x + w * 0.72} ${y + w * depth * 0.4}`} fill="#f37f8f" stroke="none" />
        </g>
      );
    }
    case 'normal':
    case 'relax':
      return <path d={`M ${x} ${y} Q ${x + w / 2} ${y + w * 0.3} ${x + w} ${y}`} {...line} />;
    case 'rub':
      // Big yawn
      return <ellipse cx={x + w * 0.55} cy={y + w * 0.15} rx={w * 0.28} ry={w * 0.32} fill="#8a2c3b" strokeWidth={2} />;
    case 'sleep':
      return <path d={`M ${x + w * 0.3} ${y} Q ${x + w * 0.55} ${y + w * 0.15} ${x + w * 0.8} ${y}`} {...line} />;
    case 'sleepy':
    case 'tired':
      return <path d={`M ${x} ${y + 2} L ${x + w} ${y}`} {...line} />;
    case 'sick': {
      const s = w / 4;
      return <path d={`M ${x} ${y} q ${s / 2} ${-s * 0.6} ${s} 0 t ${s} 0 t ${s} 0 t ${s} 0`} {...line} stroke="#5c7a3a" />;
    }
  }
}

export function Cheek({ cx, cy, r, expression }: { cx: number; cy: number; r: number; expression: Expression }) {
  if (expression === 'tired' || expression === 'sleepy') return null;
  const color = expression === 'sick' ? '#9ccf5a' : '#ff8fa3';
  return <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.6} fill={color} opacity={0.55} stroke="none" />;
}

/** Little paw rubbing the eye (only rendered for the "rub" expression). */
export function RubPaw({ cx, cy, r, color }: { cx: number; cy: number; r: number; color: string }) {
  return <ellipse className="rub-paw" cx={cx} cy={cy} rx={r} ry={r * 0.8} fill={color} />;
}

/** Top half of the egg shell, worn as a hat. `cx`/`baseY` = middle of the brim. */
export function EggCap({ cx, baseY, w, tilt = -12 }: { cx: number; baseY: number; w: number; tilt?: number }) {
  const left = cx - w / 2;
  const h = w * 0.62;
  const teeth = 6;
  let d = `M ${left} ${baseY} C ${left} ${baseY - h * 1.2} ${left + w} ${baseY - h * 1.2} ${left + w} ${baseY}`;
  for (let i = 1; i <= teeth; i++) {
    d += ` L ${left + w - (i * w) / teeth} ${i % 2 ? baseY + w * 0.12 : baseY}`;
  }
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <path d={`${d} Z`} fill="#fffaf0" strokeLinejoin="round" />
      <ellipse cx={cx - w * 0.15} cy={baseY - h * 0.55} rx={w * 0.09} ry={w * 0.07} fill="#e8dcc0" stroke="none" />
    </g>
  );
}
