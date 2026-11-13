import type { AppData } from '../domain/types';
import type { AppActions } from '../state/useAppStore';

/** Activates a relax day (shared by museum, shop and dashboard). */
export function RelaxButton({ data, actions, onToast }: { data: AppData; actions: AppActions; onToast: (m: string) => void }) {
  const { dino, profile } = data;
  if (!dino) return null;
  if (dino.today.relaxDay) return <span className="pill pill--relax">🌴 Heute ist Relax-Day</span>;
  const activate = () => {
    if (!window.confirm(`Heute einen Relax-Day einlegen? ${dino.name} bleibt fit, auch wenn du unter dem Schrittziel bleibst.`)) return;
    actions.activateRelaxDay();
    onToast(`🌴 Relax-Day aktiviert – ${dino.name} legt sich in die Hängematte.`);
  };
  return (
    <button type="button" className="btn btn--relax" disabled={profile.relaxTokens < 1} onClick={activate}>
      🌴 Relax-Day aktivieren
    </button>
  );
}
