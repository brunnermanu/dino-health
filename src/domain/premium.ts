/**
 * Full-version check (shared by game.ts and the catalogs, no other imports to avoid cycles).
 *
 * Premium = Google Play purchase OR a redeemed reviewer code (stored separately, so a
 * purchase check never wipes it). Dev builds may override everything with `devPremium`.
 */
import type { Settings } from './types';

/**
 * Reviewer / tester access code. Only its SHA-256 hash is in the app (the code
 * itself is handed to Google's reviewers and testers). New codes can only be
 * redeemed until `validUntil`; already unlocked devices keep the full version.
 */
export const REVIEW_CODE = {
  sha256: 'cadfa33ea5a01db43d2c16e6be26319620e2155f29194108d5e58a11924f9d3f',
  validUntil: '2027-06-30',
} as const;

/** Lifetime unlock active (dev builds may override it for testing). */
export const isPremium = (settings: Settings) => settings.devPremium ?? (settings.premium || !!settings.reviewUnlock);

/** Codes are compared case-insensitively and without spaces. */
export const normalizeCode = (code: string) => code.replace(/\s+/g, '').toUpperCase();

/** Is `hashHex` (SHA-256 of the normalized code) the reviewer code, and may it still be redeemed on `todayKey`? */
export const isValidReviewCode = (hashHex: string, todayKey: string) =>
  hashHex.toLowerCase() === REVIEW_CODE.sha256 && todayKey <= REVIEW_CODE.validUntil;
