import type { CSSProperties } from 'react';
import { RARITY_LABEL, type Treasure } from '../domain/catalog/expeditions';
import { fmt, t } from '../i18n';
import { TreasureIcon } from './TreasureIcon';

interface TreasureRevealProps {
  /** One or more treasures (grand expeditions bring several). */
  treasures: Treasure[];
  coins: number;
  duplicate: boolean;
  expeditionName: string;
  onClose: () => void;
  onMuseum: () => void;
}

/** Burst directions of the coins (px) – they fly up and fall back down. */
const COINS: [number, number][] = [
  [-90, -110], [-60, -150], [-25, -170], [20, -165], [55, -145], [90, -115], [-110, -70], [115, -75], [-40, -120], [40, -125],
];

const INK = '#2b2836';

function Chest() {
  return (
    <svg viewBox="0 0 120 100" className="chest" aria-hidden>
      <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
        {/* Light from inside */}
        <path className="chest__light" d="M 30 48 L 6 -40 L 114 -40 L 90 48 Z" fill="#fff3b0" stroke="none" />
        {/* Base */}
        <rect x={14} y={46} width={92} height={46} rx={7} fill="#b5713b" />
        <rect x={14} y={46} width={92} height={10} fill="#8f5527" />
        <rect x={26} y={46} width={10} height={46} fill="#e0b04a" />
        <rect x={84} y={46} width={10} height={46} fill="#e0b04a" />
        <rect x={52} y={56} width={16} height={18} rx={3} fill="#ffd34d" />
        <circle cx={60} cy={64} r={3} fill={INK} stroke="none" />
        {/* Lid (opens backwards around the hinge) */}
        <g className="chest__lid">
          <path d="M 12 48 Q 12 20 60 18 Q 108 20 108 48 Z" fill="#c98446" />
          <path d="M 24 46 Q 26 26 31 22 L 39 21 Q 34 28 34 46 Z" fill="#e0b04a" />
          <path d="M 86 46 Q 86 28 81 21 L 89 22 Q 94 26 96 46 Z" fill="#e0b04a" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Full-scene reward sequence when the expedition goal is reached:
 * chest drops in → shakes → lid opens → coins burst out → treasure rises → card.
 */
export function TreasureReveal({ treasures, coins, duplicate, expeditionName, onClose, onMuseum }: TreasureRevealProps) {
  return (
    <div className="reveal" role="dialog" aria-modal="false" aria-label={t('modals.reveal.aria')}>
      <div className="reveal__banner">{t('modals.reveal.banner', { expedition: expeditionName })}</div>

      <div className="reveal__stage">
        <div className="reveal__rays" aria-hidden />
        {treasures.map((tr, i) => (
          <div
            key={tr.id}
            className={`reveal__treasure ${treasures.length > 1 ? `reveal__treasure--multi reveal__treasure--${i}` : ''}`}
            style={treasures.length > 1 ? ({ '--slot': i - (treasures.length - 1) / 2 } as CSSProperties) : undefined}
          >
            <TreasureIcon treasure={tr} />
          </div>
        ))}
        <div className="reveal__chest">
          <Chest />
          {COINS.map(([dx, dy], i) => (
            <span
              key={i}
              className="reveal__coin"
              style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${1.55 + i * 0.05}s` } as CSSProperties}
              aria-hidden
            />
          ))}
          <span className="reveal__plus" aria-hidden>
            +{fmt(coins)} 🪙
          </span>
        </div>
      </div>

      <div className="reveal__card">
        <span className="reveal__kicker">
          {treasures.length > 1 && `${t('modals.reveal.multi', { count: treasures.length })} · `}
          {duplicate ? t('modals.reveal.duplicate') : t('modals.reveal.new')}
        </span>
        {treasures.map((tr) => (
          <strong key={tr.id} className="reveal__name">
            {tr.name} <span className={`rarity rarity--${tr.rarity}`}>{RARITY_LABEL[tr.rarity]}</span>
          </strong>
        ))}
        <div className="reveal__actions">
          <button type="button" className="btn btn--small btn--primary" onClick={onMuseum}>
            {t('modals.reveal.museum')}
          </button>
          <button type="button" className="btn btn--small" onClick={onClose}>
            {t('common.continue')}
          </button>
        </div>
      </div>
    </div>
  );
}
