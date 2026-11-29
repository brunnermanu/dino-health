import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { billingService } from '../../billing/billingService';
import { t } from '../../i18n';
import type { AppActions } from '../../state/useAppStore';
import { DinoSprite } from '../dino/DinoSprite';

/** Why the paywall was opened – shown as the highlighted line. */
export type PremiumFeature = 'species' | 'mystery' | 'rest' | 'minigame' | 'expedition' | 'wardrobe' | 'general';

/** Benefits of the full version – texts in `paywall.benefit.<id>`. */
const BENEFITS: { icon: string; id: string }[] = [
  { icon: '🦕', id: 'species' },
  { icon: '🌴', id: 'rest' },
  { icon: '🕹️', id: 'minigame' },
  { icon: '🌋', id: 'expedition' },
  { icon: '🎩', id: 'wardrobe' },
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
export function Lock({ label = t('paywall.lock') }: { label?: string }) {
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
        onToast(t('paywall.toast.purchased'));
        onClose();
      } else if (outcome === 'pending') onToast(t('paywall.toast.pending'));
      else if (outcome === 'unavailable') onToast(t('paywall.toast.unavailable'));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const owned = await actions.restorePurchases();
      onToast(owned ? t('paywall.toast.restored') : t('paywall.toast.notFound'));
      if (owned) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="paywall-title" onClick={onClose}>
      <div className="modal paywall" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" aria-label={t('common.close')} onClick={onClose}>
          ✕
        </button>
        <div className="paywall__art" aria-hidden>
          {/* Starter dinos only – the secret species stay a surprise. */}
          <div><DinoSprite species="triceratops" stage="adult" mood="happy" equipped={{ head: 'acc-flowers' }} showEffects={false} /></div>
          <div><DinoSprite species="trex" stage="adult" mood="happy" activity="celebrate" equipped={{ head: 'acc-wizard' }} showEffects={false} /></div>
          <div><DinoSprite species="brachio" stage="adult" mood="happy" equipped={{ face: 'acc-sunglasses', skin: 'skin-brachio-aurora' }} showEffects={false} /></div>
        </div>
        <span className="pill pill--gold">{t('paywall.pill')}</span>
        <h2 id="paywall-title">{t('paywall.title')}</h2>
        <p className="paywall__feature">🔒 {t(`paywall.feature.${feature}`)}</p>
        <ul className="paywall__list">
          {BENEFITS.map((b) => (
            <li key={b.id}>
              <span aria-hidden>{b.icon}</span> {t(`paywall.benefit.${b.id}`)}
            </li>
          ))}
        </ul>
        <p className="muted paywall__note">{t('paywall.freeNote')}</p>
        {supported ? (
          <>
            <button type="button" className="btn btn--primary btn--big" disabled={busy} onClick={() => void buy()}>
              {price ? t('paywall.buyFor', { price }) : t('paywall.buy')}
            </button>
            <button type="button" className="link paywall__restore" disabled={busy} onClick={() => void restore()}>
              {t('paywall.restore')}
            </button>
          </>
        ) : (
          <p className="muted">{t('paywall.unsupported')}</p>
        )}
        <p className="paywall__legal">{t('paywall.legal')}</p>
      </div>
    </div>
  );
}
