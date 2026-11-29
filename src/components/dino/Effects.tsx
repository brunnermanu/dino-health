import { t } from '../../i18n';
export type Buff = 'fruit' | 'workout';

export type EffectKind = 'sparkles' | 'zzz' | 'sick' | 'yawn' | 'relax';

const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
};

function Apple({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill="#ef4f4f" />
      <path d={`M ${x} ${y - 7} q 1 -4 3 -5`} fill="none" strokeWidth={1.5} />
      <ellipse cx={x + 4} cy={y - 10} rx={4} ry={2} transform={`rotate(-30 ${x + 4} ${y - 10})`} fill="#5cc25c" />
    </g>
  );
}

const textStyle = {
  stroke: '#fff',
  strokeWidth: 3,
  paintOrder: 'stroke' as const,
  fontWeight: 900,
  fontFamily: 'system-ui, sans-serif',
};

interface MoodEffectsProps {
  kind: EffectKind | null;
  /** Top of the sprite (viewBox y) */
  top: number;
  /** Effects appear on the side the dino is facing. */
  facing: 1 | -1;
}

/** Particles around the sprite (sparkles, Zzz, sickness). Never mirrored, only positioned. */
export function MoodEffects({ kind, top, facing }: MoodEffectsProps) {
  const fx = (x: number) => (facing === 1 ? x : 200 - x);
  switch (kind) {
    case 'sparkles':
      return (
        <g className="fx-sparkles" fill="#ffd34d" stroke="#2b2836" strokeWidth={1.5}>
          <polygon points={star(fx(38), top + 18, 8)} />
          <polygon points={star(fx(168), top + 6, 6)} />
          <polygon points={star(fx(162), top + 60, 7)} />
          <polygon points={star(fx(30), top + 72, 5)} />
        </g>
      );
    case 'zzz':
      return (
        <g className="fx-zzz" fill="#6f74a8" {...textStyle}>
          <text x={fx(148)} y={top + 52} fontSize={13} textAnchor="middle">z</text>
          <text x={fx(158)} y={top + 34} fontSize={17} textAnchor="middle">z</text>
          <text x={fx(170)} y={top + 14} fontSize={22} textAnchor="middle">Z</text>
        </g>
      );
    case 'yawn':
      return (
        <g className="fx-yawn" fill="#9aa0c8" {...textStyle}>
          <text x={fx(172)} y={top + 2} fontSize={14} textAnchor="middle">{t('common.yawn')}</text>
        </g>
      );
    case 'relax':
      return (
        <g className="fx-zzz fx-relax" fill="#e07a5f" {...textStyle}>
          <text x={fx(150)} y={top + 40} fontSize={15} textAnchor="middle">♪</text>
          <text x={fx(162)} y={top + 22} fontSize={18} textAnchor="middle">♫</text>
          <text x={fx(174)} y={top + 6} fontSize={15} textAnchor="middle">♪</text>
        </g>
      );
    case 'sick':
      return (
        <g className="fx-sick" stroke="#2b2836">
          <path d={`M ${fx(150)} ${top + 18} q 6 10 0 14 q -6 -4 0 -14 Z`} fill="#8fd3ff" strokeWidth={1.5} />
          <g fill="#a6d86b" opacity={0.75} stroke="none">
            <circle cx={fx(40)} cy={top + 30} r={5} />
            <circle cx={fx(30)} cy={top + 14} r={3.5} />
            <circle cx={fx(46)} cy={top + 6} r={2.5} />
          </g>
        </g>
      );
    default:
      return null;
  }
}

/** Short visual reward after a quick log. Re-mount with a new key to replay. */
export function BuffEffect({ buff, accent }: { buff: Buff; accent: string }) {
  const xs = [58, 100, 142];
  return (
    <g stroke="#2b2836">
      <ellipse className="fx-aura" cx={100} cy={186} rx={74} ry={12} fill={accent} stroke="none" />
      {xs.map((x, i) => (
        <g key={x} className="fx-rise" style={{ animationDelay: `${i * 0.18}s` }}>
          {buff === 'fruit' ? <Apple x={x} y={160} /> : <polygon points={star(x, 160, 9)} fill="#ffd34d" strokeWidth={1.5} />}
        </g>
      ))}
      <text className="fx-rise" x={100} y={120} textAnchor="middle" fontSize={20} fill="#3fae5a" {...textStyle}>
        {buff === 'fruit' ? '+ Vitamine' : '+ Power'}
      </text>
    </g>
  );
}
