import type { ReminderKind } from '../domain/types';
import { t } from '../i18n';

export interface BubbleContent {
  kind: ReminderKind;
  text: string;
  actionLabel: string;
  onAction: () => void;
  onLater: () => void;
}

interface SpeechBubbleProps extends BubbleContent {
  /** Horizontal position of the pointer inside the bubble, in % */
  pointerAt: number;
}

/** The dino's speech bubble with a reminder and two quick answers. */
export function SpeechBubble({ kind, text, actionLabel, onAction, onLater, pointerAt }: SpeechBubbleProps) {
  return (
    <div className={`bubble bubble--${kind}`} role="status" aria-live="polite">
      <p className="bubble__text">{text}</p>
      <div className="bubble__actions">
        <button type="button" className="bubble__btn bubble__btn--primary" onClick={onAction}>
          {actionLabel}
        </button>
        <button type="button" className="bubble__btn" onClick={onLater}>
          {t('common.later')}
        </button>
      </div>
      <span className="bubble__pointer" style={{ left: `${pointerAt}%` }} aria-hidden />
    </div>
  );
}
