import { isResting } from '../domain/dino';
import * as Game from '../domain/game';
import { RELAX } from '../domain/rules';
import type { AppData } from '../domain/types';
import { formatTime, t } from '../i18n';
import type { AppActions } from '../state/useAppStore';
import { useNow } from '../state/useNow';
import { Lock, usePaywall } from './ui/Paywall';

/** Activates a rest day (shared by museum, shop and dashboard). */
/** Rest days end at 06:00 the next morning – formatted for the current locale. */
const restEnd = () => formatTime(new Date(2000, 0, 1, 6, 0));

export function RelaxButton({ data, actions, onToast }: { data: AppData; actions: AppActions; onToast: (m: string) => void }) {
  const now = useNow();
  const paywall = usePaywall();
  const { dino } = data;
  if (!dino) return null;
  if (isResting(dino, now)) return <span className="pill pill--relax">{t('modals.relax.active', { time: restEnd() })}</span>;
  const premium = Game.canUseRestDays(data);
  const check = Game.canActivateRestDay(data, now);
  const activate = () => {
    if (!premium) return paywall('rest');
    if (!check.ok) return onToast(check.reason);
    if (!window.confirm(t('modals.relax.confirm', { time: restEnd(), name: dino.name, max: RELAX.maxUsedPerWeek }))) return;
    actions.activateRelaxDay();
    onToast(t('modals.relax.toast', { name: dino.name }));
  };
  return (
    <button type="button" className="btn btn--relax" disabled={premium && data.profile.relaxTokens < 1} onClick={activate}>
      {t('modals.relax.button')} {!premium && <Lock />}
    </button>
  );
}
