import { useId } from 'react';
import type { Treasure, TreasureShape } from '../domain/catalog/expeditions';

const INK = '#2b2836';

function Shape({ shape, main, light, grad }: { shape: TreasureShape; main: string; light: string; grad: string }) {
  const fill = `url(#${grad})`;
  switch (shape) {
    case 'crystal':
      return (
        <g>
          <polygon points="20,50 16,30 22,18 28,30 26,50" fill={fill} />
          <polygon points="38,50 34,24 42,10 50,24 46,50" fill={fill} />
          <polygon points="28,52 26,28 33,14 40,28 38,52" fill={main} />
          <polygon points="33,14 36,28 33,52 30,28" fill={light} opacity={0.6} stroke="none" />
          <path d="M 12 52 Q 32 46 52 52 L 50 56 L 14 56 Z" fill="#8a8196" />
        </g>
      );
    case 'amber':
      return (
        <g>
          <path d="M 18 22 Q 30 8 46 16 Q 56 28 48 44 Q 36 56 22 48 Q 10 36 18 22 Z" fill={fill} />
          <g fill={INK} stroke="none" opacity={0.75}>
            <ellipse cx={32} cy={32} rx={6} ry={3} transform="rotate(-20 32 32)" />
            <ellipse cx={30} cy={27} rx={5} ry={2.2} fill="#ffffff" opacity={0.7} transform="rotate(-50 30 27)" />
            <ellipse cx={35} cy={27} rx={5} ry={2.2} fill="#ffffff" opacity={0.7} transform="rotate(-10 35 27)" />
          </g>
          <path d="M 22 24 Q 26 18 32 17" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
        </g>
      );
    case 'resin':
      return (
        <g>
          <path d="M 32 8 Q 46 28 46 38 A 14 14 0 0 1 18 38 Q 18 28 32 8 Z" fill={fill} />
          <g fill="#fff" stroke="none">
            <circle cx={27} cy={36} r={2} />
            <circle cx={36} cy={42} r={1.4} />
            <circle cx={38} cy={31} r={1.2} />
            <path d="M 24 30 Q 26 24 30 20" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
          </g>
        </g>
      );
    case 'leaf':
      return (
        <g>
          <path d="M 14 50 Q 12 20 44 10 Q 54 40 22 50 Z" fill={fill} />
          <path d="M 14 52 Q 26 34 44 12" fill="none" stroke={INK} strokeWidth={2} />
          <g fill="none" stroke={light} strokeWidth={1.6} strokeLinecap="round">
            <path d="M 22 40 L 18 30" />
            <path d="M 28 33 L 26 21" />
            <path d="M 34 26 L 34 16" />
            <path d="M 24 38 L 36 38" />
            <path d="M 30 30 L 42 28" />
          </g>
        </g>
      );
    case 'star':
      return (
        <g>
          <circle cx={32} cy={32} r={24} fill={light} opacity={0.35} stroke="none" />
          <polygon points="32,8 38,25 56,25 41,36 47,54 32,43 17,54 23,36 8,25 26,25" fill={fill} />
          <polygon points="32,16 35,27 30,27" fill="#fff" opacity={0.7} stroke="none" />
        </g>
      );
    case 'pearl':
      return (
        <g>
          <path d="M 10 46 Q 32 36 54 46 Q 50 56 32 56 Q 14 56 10 46 Z" fill="#e8d9c5" />
          <circle cx={32} cy={34} r={14} fill={fill} />
          <circle cx={27} cy={29} r={4} fill="#fff" opacity={0.85} stroke="none" />
        </g>
      );
    case 'geode':
      return (
        <g>
          <ellipse cx={32} cy={34} rx={22} ry={18} fill="#8f8795" />
          <path d="M 18 34 L 22 26 L 27 30 L 31 22 L 36 29 L 41 23 L 46 32 L 42 42 L 34 46 L 24 44 Z" fill={fill} />
          <polygon points="28,34 31,26 34,34" fill="#fff" opacity={0.7} stroke="none" />
        </g>
      );
    case 'feather':
      return (
        <g>
          <path d="M 46 8 Q 58 30 30 50 L 22 54 Q 18 26 46 8 Z" fill={fill} />
          <path d="M 46 9 Q 32 30 16 58" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
          <g fill="none" stroke={light} strokeWidth={1.4}>
            <path d="M 38 20 L 44 24" />
            <path d="M 32 28 L 40 33" />
            <path d="M 27 36 L 34 41" />
            <path d="M 38 20 L 30 18" />
            <path d="M 32 28 L 25 27" />
          </g>
        </g>
      );
    case 'shell':
      return (
        <g>
          <path d="M 32 54 Q 10 50 12 30 Q 14 12 32 12 Q 50 14 50 30 Q 50 42 38 44 Q 28 44 28 34 Q 28 26 36 28" fill={fill} />
          <path d="M 32 54 Q 10 50 12 30 Q 14 12 32 12 Q 50 14 50 30 Q 50 42 38 44 Q 28 44 28 34 Q 28 26 36 28" fill="none" />
          <path d="M 20 24 Q 24 18 30 17" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
        </g>
      );
    case 'flower':
      return (
        <g>
          <path d="M 32 40 Q 30 50 34 58" fill="none" stroke="#3fae5a" strokeWidth={3} strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx={32} cy={18} rx={6} ry={11} fill={fill} transform={`rotate(${a} 32 30)`} />
          ))}
          <circle cx={32} cy={30} r={6} fill="#ffd34d" />
        </g>
      );
    case 'moonstone':
      return (
        <g>
          <ellipse cx={32} cy={32} rx={20} ry={22} fill={fill} />
          <path d="M 38 18 A 14 14 0 1 0 38 46 A 11 11 0 1 1 38 18 Z" fill="#fff" opacity={0.65} stroke="none" />
        </g>
      );
    case 'meteor':
      return (
        <g>
          <path d="M 6 14 L 30 30" stroke={light} strokeWidth={7} strokeLinecap="round" opacity={0.55} />
          <path d="M 22 26 L 34 18 L 48 22 L 54 36 L 46 50 L 30 52 L 20 42 Z" fill={fill} />
          <g fill={INK} opacity={0.35} stroke="none">
            <circle cx={36} cy={30} r={3.5} />
            <circle cx={44} cy={42} r={2.5} />
            <circle cx={30} cy={43} r={2} />
          </g>
        </g>
      );
  }
}

interface TreasureIconProps {
  treasure: Treasure;
  locked?: boolean;
  className?: string;
}

/** SVG icon of a treasure; locked = grey silhouette with a question mark. */
export function TreasureIcon({ treasure, locked = false, className = '' }: TreasureIconProps) {
  const grad = useId().replace(/:/g, '');
  const [main, light] = locked ? ['#c9cdc2', '#e4e7df'] : treasure.colors;
  return (
    <svg viewBox="0 0 64 64" className={`treasure-icon ${locked ? 'treasure-icon--locked' : ''} ${className}`} aria-hidden>
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={main} />
        </linearGradient>
      </defs>
      <g stroke={locked ? '#a9ae9f' : INK} strokeWidth={2.2} strokeLinejoin="round">
        <Shape shape={treasure.shape} main={main} light={light} grad={grad} />
      </g>
      {locked && (
        <text x={32} y={41} textAnchor="middle" fontSize={24} fontWeight={900} fill="#8d9384" fontFamily="system-ui, sans-serif">
          ?
        </text>
      )}
    </svg>
  );
}
