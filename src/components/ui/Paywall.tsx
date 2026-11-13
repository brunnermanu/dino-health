import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { billingService } from '../../billing/billingService';
import type { AppActions } from '../../state/useAppStore';
import { DinoSprite } from '../dino/DinoSprite';

/** Why the paywall was opened – shown as the highlighted line. */
export type PremiumFeature = 'species' | 'mystery' | 'rest' | 'minigame' | 'expedition' | 'wardrobe' | 'general';

const FEATURE_TEXT: Record<PremiumFeature, string> = {
  species: 'Weitere Dino-Arten ausbrüten',
  mystery: 'Geheimnisvolle Eier mit 3 Überraschungs-Dinos',
  rest: 'Ruhetage in der Hängematte',
  minigame: 'Das Retro-Minigame „Dino-Sprint“',
  expedition: 'Alle Expeditions-Biome',
  wardrobe: 'Die komplette Garderobe inkl. Styling deiner Hintergrund-Dinos',
  general: 'Alle Inhalte von Health Dino',
};

const BENEFITS: { icon: string; text: string }[] = [
  { icon: '🦕', text: 'Alle Dino-Arten – inklusive der 3 geheimen Überraschungs-Dinos' },
  { icon: '🌴', text: 'Ruhetage-System mit Hängematte & kühlem Drink' },
  { icon: '🕹️', text: 'Retro-Minigame „Dino-Sprint“' },
  { icon: '🌋', text: 'Alle Expeditions-Biome: Vulkan, Gletscher, Lagune, Canyon …' },
  { icon: '🎩', text: 'Komplette Garderobe & Styling der Hintergrund-Dinos' },
];

const PaywallContext = createContext<(feature?: PremiumFeature) => void>(() => undefined);

/** Opens the "Vollversion freischalten" screen from anywhere. */
export const usePaywall = () => useContext(PaywallContext);

export function PaywallProvider({ actions, children, onToast }: { actions: AppActions; children: ReactNode; onToast: (m: string) => void }) {
  const [feature, setFeature] = useState<PremiumFeature | null>(null);
  return (
    <PaywallContext.Provider value={(f = 'general') => setFeature(f)}>
      {children}
      {feature && <PaywallModal feature={feature} actions={actions} onToast={onToast} onClose={() => setFeature(null)} />}
    </PaywallContext.Provider>
  );
}

/** Small lock badge for locked features. */
export function Lock({ label = 'Vollversion' }: { label?: string }) {
  return (
    <span className="lock" title={label} aria-label={label}>
      🔒
    </span>
  );
}

function PaywallModal({ feature, actions, onToast, onClose }: { feature: PremiumFeature; actions: AppActions; onToast: (m: string) => void; onClose: () => void }) {
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const supported = billingService.isSupported();

  useEffect(() => {
    void billingService.price().then(setPrice);
  }, []);

  const buy = async () => {
    setBusy(true);
    try {
      const outcome = await actions.purchasePremium();
      if (outcome === 'purchased') {
        onToast('🎉 Vollversion freigeschaltet – danke für deine Unterstützung!');
        onClose();
      } else if (outcome === 'pending') onToast('⏳ Zahlung ausstehend – die Vollversion wird freigeschaltet, sobald Google Play sie bestätigt.');
      else if (outcome === 'unavailable') onToast('Google Play Billing ist auf diesem Gerät nicht verfügbar.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const owned = await actions.restorePurchases();
      onToast(owned ? '✅ Kauf wiederhergestellt!' : 'Kein Kauf für dieses Google-Konto gefunden.');
      if (owned) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="paywall-title" onClick={onClose}>
      <div className="modal paywall" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" aria-label="Schliessen" onClick={onClose}>
          ✕
        </button>
        <div className="paywall__art" aria-hidden>
          {/* Starter dinos only – the secret species stay a surprise. */}
          <div><DinoSprite species="triceratops" stage="adult" mood="happy" equipped={{ head: 'acc-flowers' }} showEffects={false} /></div>
          <div><DinoSprite species="trex" stage="adult" mood="happy" activity="celebrate" equipped={{ head: 'acc-wizard' }} showEffects={false} /></div>
          <div><DinoSprite species="brachio" stage="adult" mood="happy" equipped={{ face: 'acc-sunglasses', skin: 'skin-brachio-aurora' }} showEffects={false} /></div>
        </div>
        <span className="pill pill--gold">⭐ Einmalzahlung · kein Abo</span>
        <h2 id="paywall-title">Vollversion freischalten</h2>
        <p className="paywall__feature">🔒 {FEATURE_TEXT[feature]}</p>
        <ul className="paywall__list">
          {BENEFITS.map((b) => (
            <li key={b.text}>
              <span aria-hidden>{b.icon}</span> {b.text}
            </li>
          ))}
        </ul>
        <p className="muted paywall__note">
          Schritt-, Workout- und Ernährungstracking, dein erster Dino, die ersten 2 Biome und die Basis-Artikel bleiben immer kostenlos.
        </p>
        {supported ? (
          <>
            <button type="button" className="btn btn--primary btn--big" disabled={busy} onClick={() => void buy()}>
              {price ? `Für ${price} freischalten` : 'Jetzt freischalten'}
            </button>
            <button type="button" className="link paywall__restore" disabled={busy} onClick={() => void restore()}>
              Käufe wiederherstellen
            </button>
          </>
        ) : (
          <p className="muted">Der Kauf ist nur in der Android-App über Google Play möglich.</p>
        )}
        <p className="paywall__legal">Abgerechnet über dein Google-Play-Konto. Einmaliger Kauf, dauerhaft gültig auf allen deinen Geräten mit diesem Konto.</p>
      </div>
    </div>
  );
}
