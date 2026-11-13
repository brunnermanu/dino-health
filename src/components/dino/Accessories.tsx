import type { AccessoryItem } from '../../domain/catalog/shop';
import { INK } from './palette';

/**
 * Accessories drawn on top of the species artwork. Every species provides
 * anchor points (head top, eye, back) in its local coordinates; the
 * accessories adapt to the given size.
 */

export interface HeadAnchor {
  /** Middle of the head top */
  cx: number;
  baseY: number;
  /** Head width at that point */
  w: number;
  tilt?: number;
}

export interface EyeAnchor {
  cx: number;
  cy: number;
  r: number;
}

export interface BackAnchor {
  x: number;
  y: number;
  size: number;
  tilt?: number;
}

export interface WornAccessories {
  head?: AccessoryItem;
  face?: AccessoryItem;
  back?: AccessoryItem;
}

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

function Headband({ cx, baseY, w, tilt = -8 }: HeadAnchor, color: string) {
  const h = w * 0.22;
  const left = cx - w * 0.55;
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <path d={`M ${left - w * 0.08} ${baseY + h * 0.4} l ${-w * 0.22} ${-h * 0.6} l ${w * 0.04} ${h * 1.3} Z`} fill={color} />
      <path d={`M ${left - w * 0.08} ${baseY + h * 0.6} l ${-w * 0.2} ${h * 0.9} l ${w * 0.12} ${h * 0.1} Z`} fill={shade(color, -30)} />
      <rect x={left} y={baseY} width={w * 1.1} height={h} rx={h / 2} fill={color} />
      <rect x={left + w * 0.45} y={baseY + h * 0.2} width={w * 0.2} height={h * 0.6} rx={h * 0.3} fill="#fff" stroke="none" />
    </g>
  );
}

function WizardHat({ cx, baseY, w, tilt = -10 }: HeadAnchor, color: string) {
  const tipX = cx + w * 0.22;
  const tipY = baseY - w * 1.25;
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <path
        d={`M ${cx - w * 0.42} ${baseY} Q ${cx - w * 0.1} ${baseY - w * 0.6} ${tipX} ${tipY} Q ${cx + w * 0.2} ${baseY - w * 0.5} ${cx + w * 0.42} ${baseY} Z`}
        fill={color}
      />
      <g fill="#ffd34d" stroke="none">
        <circle cx={cx - w * 0.05} cy={baseY - w * 0.35} r={w * 0.06} />
        <circle cx={cx + w * 0.12} cy={baseY - w * 0.7} r={w * 0.045} />
        <circle cx={cx + w * 0.18} cy={baseY - w * 0.18} r={w * 0.04} />
      </g>
      <ellipse cx={cx} cy={baseY} rx={w * 0.7} ry={w * 0.15} fill={shade(color, -25)} />
    </g>
  );
}

function FlowerCrown({ cx, baseY, w, tilt = -8 }: HeadAnchor, color: string) {
  const flowers = [-0.42, -0.21, 0, 0.21, 0.42];
  const r = w * 0.1;
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <path d={`M ${cx - w * 0.5} ${baseY + r} Q ${cx} ${baseY - r} ${cx + w * 0.5} ${baseY + r}`} fill="none" stroke="#5cb85c" strokeWidth={r * 0.6} />
      {flowers.map((f, i) => {
        const x = cx + f * w;
        const y = baseY + Math.abs(f) * r * 1.5;
        const petal = i % 2 ? '#fff6a8' : color;
        return (
          <g key={f} strokeWidth={1}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.8} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.8} r={r * 0.6} fill={petal} />
            ))}
            <circle cx={x} cy={y} r={r * 0.45} fill="#ffb000" />
          </g>
        );
      })}
    </g>
  );
}

function Beanie({ cx, baseY, w, tilt = -8 }: HeadAnchor, color: string) {
  const r = w * 0.52;
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <path d={`M ${cx - r} ${baseY + w * 0.04} A ${r} ${r * 0.95} 0 0 1 ${cx + r} ${baseY + w * 0.04} Z`} fill={color} />
      <g fill="none" stroke={shade(color, -40)} strokeWidth={w * 0.04} strokeLinecap="round">
        <path d={`M ${cx - r * 0.45} ${baseY - r * 0.1} q ${r * 0.1} ${-r * 0.45} ${r * 0.05} ${-r * 0.75}`} />
        <path d={`M ${cx + r * 0.4} ${baseY - r * 0.1} q ${-r * 0.05} ${-r * 0.45} ${-r * 0.12} ${-r * 0.72}`} />
      </g>
      <rect x={cx - r * 1.08} y={baseY - w * 0.06} width={r * 2.16} height={w * 0.22} rx={w * 0.1} fill={shade(color, 35)} />
      <circle cx={cx} cy={baseY - r * 0.98} r={w * 0.15} fill="#fff" />
    </g>
  );
}

function Crown({ cx, baseY, w, tilt = -8 }: HeadAnchor, color: string) {
  const half = w * 0.42;
  const h = w * 0.42;
  const pts = [
    [cx - half, baseY],
    [cx - half, baseY - h * 0.75],
    [cx - half * 0.5, baseY - h * 0.35],
    [cx, baseY - h],
    [cx + half * 0.5, baseY - h * 0.35],
    [cx + half, baseY - h * 0.75],
    [cx + half, baseY],
  ].map(([x, y]) => `${x},${y}`);
  return (
    <g transform={`rotate(${tilt} ${cx} ${baseY})`}>
      <polygon points={pts.join(' ')} fill={color} />
      <rect x={cx - half} y={baseY - w * 0.12} width={half * 2} height={w * 0.12} fill={shade(color, -35)} />
      <g stroke="none">
        <circle cx={cx} cy={baseY - h * 0.55} r={w * 0.06} fill="#ef5b6e" />
        <circle cx={cx - half * 0.62} cy={baseY - w * 0.06} r={w * 0.04} fill="#4fb3a9" />
        <circle cx={cx + half * 0.62} cy={baseY - w * 0.06} r={w * 0.04} fill="#4fb3a9" />
      </g>
    </g>
  );
}

function Goggles({ cx, cy, r }: EyeAnchor, color: string) {
  return (
    <g>
      <path d={`M ${cx - r * 1.3} ${cy} L ${cx - r * 3.4} ${cy - r * 0.6}`} fill="none" stroke={shade(color, -60)} strokeWidth={r * 0.55} strokeLinecap="round" />
      <ellipse cx={cx} cy={cy} rx={r * 1.45} ry={r * 1.3} fill={color} />
      <ellipse cx={cx} cy={cy} rx={r * 1.0} ry={r * 0.88} fill="#bfefff" opacity={0.85} />
      <path d={`M ${cx - r * 0.5} ${cy - r * 0.35} q ${r * 0.3} ${-r * 0.3} ${r * 0.6} ${-r * 0.25}`} fill="none" stroke="#fff" strokeWidth={r * 0.22} strokeLinecap="round" />
    </g>
  );
}

function Cape({ x, y, size, tilt = 0 }: BackAnchor, color: string) {
  const s = size;
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`} className="cape-flutter" style={{ transformOrigin: `${x + s * 0.4}px ${y - s * 0.3}px` }}>
      <path
        d={`M ${x + s * 0.5} ${y - s * 0.45} Q ${x - s * 0.2} ${y - s * 0.5} ${x - s * 1.05} ${y + s * 0.15} Q ${x - s * 0.8} ${y + s * 0.5} ${x - s * 0.55} ${y + s * 0.35} Q ${x - s * 0.3} ${y + s * 0.6} ${x - s * 0.05} ${y + s * 0.3} Q ${x + s * 0.3} ${y + s * 0.1} ${x + s * 0.5} ${y - s * 0.45} Z`}
        fill={color}
      />
      <path d={`M ${x + s * 0.3} ${y - s * 0.38} Q ${x - s * 0.3} ${y - s * 0.3} ${x - s * 0.8} ${y + s * 0.12}`} fill="none" stroke={shade(color, 40)} strokeWidth={s * 0.06} strokeLinecap="round" />
      <circle cx={x + s * 0.48} cy={y - s * 0.43} r={s * 0.09} fill="#ffd34d" />
    </g>
  );
}

function Sunglasses({ cx, cy, r }: EyeAnchor, color: string) {
  return (
    <g>
      <path d={`M ${cx - r * 1.2} ${cy - r * 0.3} L ${cx - r * 3.2} ${cy - r * 0.9}`} fill="none" stroke={INK} strokeWidth={r * 0.35} strokeLinecap="round" />
      <rect x={cx - r * 1.35} y={cy - r * 0.95} width={r * 2.8} height={r * 1.8} rx={r * 0.7} fill={color} />
      <path d={`M ${cx - r * 0.7} ${cy - r * 0.45} l ${r * 0.7} ${-r * 0.2}`} fill="none" stroke="#fff" strokeWidth={r * 0.25} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

function Backpack({ x, y, size, tilt = 0 }: BackAnchor, color: string) {
  const w = size;
  const h = size * 1.15;
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <path d={`M ${x + w * 0.4} ${y - h * 0.3} Q ${x + w * 0.9} ${y} ${x + w * 0.45} ${y + h * 0.45}`} fill="none" stroke={shade(color, -50)} strokeWidth={size * 0.12} strokeLinecap="round" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * 0.28} fill={color} />
      <path d={`M ${x - w / 2} ${y - h * 0.1} Q ${x} ${y + h * 0.05} ${x + w / 2} ${y - h * 0.1} L ${x + w / 2} ${y - h * 0.25} Q ${x + w / 2} ${y - h / 2} ${x + w * 0.2} ${y - h / 2} L ${x - w * 0.2} ${y - h / 2} Q ${x - w / 2} ${y - h / 2} ${x - w / 2} ${y - h * 0.25} Z`} fill={shade(color, -30)} />
      <rect x={x - w * 0.12} y={y - h * 0.12} width={w * 0.24} height={h * 0.14} rx={w * 0.05} fill="#ffd34d" strokeWidth={1} />
    </g>
  );
}

export function HeadAccessory({ item, anchor }: { item?: AccessoryItem; anchor: HeadAnchor }) {
  if (!item) return null;
  if (item.kind === 'headband') return Headband(anchor, item.color);
  if (item.kind === 'wizardHat') return WizardHat(anchor, item.color);
  if (item.kind === 'flowerCrown') return FlowerCrown(anchor, item.color);
  if (item.kind === 'beanie') return Beanie(anchor, item.color);
  if (item.kind === 'crown') return Crown(anchor, item.color);
  return null;
}

export function FaceAccessory({ item, anchor }: { item?: AccessoryItem; anchor: EyeAnchor }) {
  if (item?.kind === 'sunglasses') return Sunglasses(anchor, item.color);
  if (item?.kind === 'goggles') return Goggles(anchor, item.color);
  return null;
}

export function BackAccessory({ item, anchor }: { item?: AccessoryItem; anchor: BackAnchor }) {
  if (item?.kind === 'backpack') return Backpack(anchor, item.color);
  if (item?.kind === 'cape') return Cape(anchor, item.color);
  return null;
}

/** Stand-alone preview for the shop. */
export function AccessoryPreview({ item }: { item: AccessoryItem }) {
  return (
    <svg viewBox="0 0 60 60" className="accessory-preview" aria-hidden>
      <g stroke={INK} strokeWidth={2} strokeLinejoin="round">
        {item.slot === 'head' && <HeadAccessory item={item} anchor={{ cx: 30, baseY: item.kind === 'wizardHat' ? 50 : item.kind === 'beanie' || item.kind === 'crown' ? 44 : 34, w: 36, tilt: 0 }} />}
        {item.slot === 'face' && <FaceAccessory item={item} anchor={{ cx: 34, cy: 30, r: 8 }} />}
        {item.slot === 'back' && <BackAccessory item={item} anchor={item.kind === 'cape' ? { x: 36, y: 30, size: 26 } : { x: 28, y: 32, size: 30 }} />}
      </g>
    </svg>
  );
}
