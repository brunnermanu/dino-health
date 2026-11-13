import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE, type Transaction } from '@capgo/native-purchases';

/**
 * Google Play Billing for the one-time "lifetime unlock" (non-consumable
 * in-app product). Entitlement is derived only from Google Play purchases
 * (`getPurchases` / `restorePurchases`) – nothing is unlocked on the client
 * without a valid, purchased (purchaseState "1") transaction. Pending
 * payments do not unlock anything until Google Play confirms them.
 *
 * Create the product with this id in the Play Console (Monetize → In-app products).
 */
export const PREMIUM_PRODUCT_ID = 'health_dino_lifetime';

const isAndroid = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

const owns = (purchases: Transaction[]) =>
  purchases.some((p) => p.productIdentifier === PREMIUM_PRODUCT_ID && (p.purchaseState === undefined || p.purchaseState === '1'));

export type PurchaseOutcome = 'purchased' | 'pending' | 'cancelled' | 'unavailable';

export const billingService = {
  isSupported: isAndroid,

  async isAvailable(): Promise<boolean> {
    if (!isAndroid()) return false;
    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      return isBillingSupported;
    } catch {
      return false;
    }
  },

  /** Localised price from Google Play (e.g. "CHF 4.90"), null if unknown. */
  async price(): Promise<string | null> {
    if (!isAndroid()) return null;
    try {
      const { product } = await NativePurchases.getProduct({ productIdentifier: PREMIUM_PRODUCT_ID, productType: PURCHASE_TYPE.INAPP });
      return product.priceString ?? null;
    } catch {
      return null;
    }
  },

  /** Is the lifetime unlock owned? Used on every app start (silent restore). */
  async checkEntitlement(): Promise<boolean | null> {
    if (!isAndroid()) return null;
    try {
      const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
      return owns(purchases);
    } catch (error) {
      console.warn('Could not read purchases', error);
      return null;
    }
  },

  async purchase(): Promise<PurchaseOutcome> {
    if (!(await this.isAvailable())) return 'unavailable';
    try {
      const tx = await NativePurchases.purchaseProduct({
        productIdentifier: PREMIUM_PRODUCT_ID,
        productType: PURCHASE_TYPE.INAPP,
        // The plugin acknowledges the purchase – Google refunds unacknowledged purchases after 3 days.
        autoAcknowledgePurchases: true,
      });
      if (tx.purchaseState === '0') return 'pending';
      return tx.productIdentifier === PREMIUM_PRODUCT_ID ? 'purchased' : 'cancelled';
    } catch (error) {
      console.warn('Purchase cancelled or failed', error);
      return 'cancelled';
    }
  },

  /** "Käufe wiederherstellen" (e.g. after a phone change). */
  async restore(): Promise<boolean> {
    if (!isAndroid()) return false;
    try {
      await NativePurchases.restorePurchases();
    } catch (error) {
      console.warn('Restore failed', error);
    }
    return (await this.checkEntitlement()) ?? false;
  },
};
