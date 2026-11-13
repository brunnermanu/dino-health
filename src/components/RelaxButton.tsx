import { isResting } from '../domain/dino';
import * as Game from '../domain/game';
import { RELAX } from '../domain/rules';
import type { AppData } from '../domain/types';
import type { AppActions } from '../state/useAppStore';
import { useNow } from '../state/useNow';
import { Lock, usePaywall } from './ui/Paywall';

/** Activates a rest day (shared by museum, shop and dashboard). */
export function RelaxButton({ data, actions, onToast }: { data: AppData; actions: AppActions; onToast: (m: string) => void }) {
  const now = useNow();
  const paywall = usePaywall();
  const { dino } = data;
  if (!dino) return null;
  if (isResting(dino, now)) return <span className="pill pill--relax">🌴 Ruhetag bis 06:00 Uhr</span>;
  const premium = Game.canUseRestDays(data);
  const check = Game.canActivateRestDay(data, now);
  const activate = () => {
    if (!premium) return paywall('rest');
    if (!check.ok) return onToast(check.reason);
    if (!window.confirm(`Ruhetag bis morgen 06:00 Uhr einlegen? ${dino.name} bleibt fit, auch wenn du unter dem Schrittziel bleibst (max. ${RELAX.maxUsedPerWeek} pro Woche).`)) return;
    actions.activateRelaxDay();
    onToast(`🌴 Ruhetag aktiviert – ${dino.name} legt sich mit einem kühlen Drink in die Hängematte.`);
  };
  return (
    <button type="button" className="btn btn--relax" disabled={premium && data.profile.relaxTokens < 1} onClick={activate}>
      🌴 Ruhetag aktivieren {!premium && <Lock />}
    </button>
  );
}
