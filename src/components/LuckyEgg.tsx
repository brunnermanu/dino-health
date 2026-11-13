import type { LuckyLoot } from '../domain/game';
import { shopItemById, isAccessory } from '../domain/catalog/shop';
import { AccessoryPreview } from './dino/Accessories';

/** The 5,000-steps lucky egg sitting in the scene – tap to open. */
export function LuckyEggButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="lucky-egg" onClick={onOpen} aria-label="Glücks-Ei öffnen">
      <svg viewBox="0 0 60 70" aria-hidden>
        <g stroke="#2b2836" strokeWidth={2.5} strokeLinejoin="round">
          <path d="M 30 4 C 46 4 56 28 56 44 C 56 58 44 66 30 66 C 16 66 4 58 4 44 C 4 28 14 4 30 4 Z" fill="#ffe27a" />
          <path d="M 8 38 L 16 32 L 24 40 L 32 32 L 40 40 L 48 32 L 54 38" fill="none" stroke="#ff8f5a" strokeWidth={4} />
          <g fill="#ef5b6e" stroke="none">
            <circle cx={20} cy={52} r={3.5} />
            <circle cx={38} cy={54} r={3} />
            <circle cx={30} cy={20} r={3.5} />
          </g>
        </g>
      </svg>
      <span className="lucky-egg__label">5.000 🎁</span>
    </button>
  );
}

export function lootText(loot: LuckyLoot): { title: string; text: string } {
  switch (loot.kind) {
    case 'coins':
      return { title: `+${loot.coins} Dino-Münzen!`, text: 'Ein glitzernder Münzregen für deine 5.000 Schritte.' };
    case 'relax':
      return { title: 'Eine Ruhetag-Marke!', text: 'Damit darf dein Dino einen Tag in der Hängematte verbringen.' };
    case 'accessory':
      return { title: `${shopItemById(loot.itemId)?.name ?? 'Accessoire'}!`, text: 'Ein neues Accessoire – zu finden unter Shop → Accessoires.' };
    case 'minigame':
      return { title: 'Minigame freigeschaltet!', text: '„Dino-Sprint“ – das Retro-Jump-’n’-Run. Starte es auf dem Hauptscreen.' };
  }
}

/** Result card after opening the lucky egg. */
export function LuckyEggModal({ loot, onClose, onPlay }: { loot: LuckyLoot; onClose: () => void; onPlay?: () => void }) {
  const { title, text } = lootText(loot);
  const item = loot.kind === 'accessory' ? shopItemById(loot.itemId) : undefined;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lucky-title">
      <div className="modal lucky">
        <div className="confetti" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${(i % 5) * 0.2}s` }} />
          ))}
        </div>
        <span className="pill">🥚 Glücks-Ei geknackt</span>
        <div className="lucky__prize" aria-hidden>
          {loot.kind === 'coins' && '🪙'}
          {loot.kind === 'relax' && '🌴'}
          {loot.kind === 'minigame' && '🕹️'}
          {isAccessory(item) && <AccessoryPreview item={item} />}
        </div>
        <h2 id="lucky-title">{title}</h2>
        <p className="muted">{text}</p>
        <div className="potential__actions">
          {loot.kind === 'minigame' && onPlay && (
            <button type="button" className="btn btn--primary btn--big" onClick={onPlay}>
              🕹️ Jetzt spielen
            </button>
          )}
          <button type="button" className={`btn btn--big ${loot.kind === 'minigame' ? '' : 'btn--primary'}`} onClick={onClose} autoFocus>
            Super!
          </button>
        </div>
      </div>
    </div>
  );
}
