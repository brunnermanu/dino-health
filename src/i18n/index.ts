/**
 * Tiny i18n layer (no dependency).
 *
 * Translations live in `locales/<lang>/<namespace>.json` – one file per app area
 * (common, dashboard, settings, catalog …). Nested JSON objects are flattened to
 * dotted keys and prefixed with the namespace:
 *   locales/de/settings.json  { "goal": { "title": "Ziel" } }  →  t('settings.goal.title')
 *
 * `t()` is a plain function (usable in pure domain code). React components
 * re-render on a language switch because <App> is keyed by the language.
 * Missing keys fall back to German, then to the key itself (and warn in dev).
 * `i18n.test.ts` checks that de/en have identical keys and that every literal
 * `t('…')` key used in the source exists.
 */
import { useSyncExternalStore } from 'react';

export type Lang = 'de' | 'en';
export const LANGUAGES: { id: Lang; label: string; flag: string }[] = [
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { id: 'en', label: 'English', flag: '🇬🇧' },
];

type Dict = Record<string, string>;
type Json = { [key: string]: string | Json };

function flatten(obj: Json, prefix: string, out: Dict): Dict {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[full] = value;
    else flatten(value, full, out);
  }
  return out;
}

const modules = import.meta.glob<Json>('./locales/*/*.json', { eager: true, import: 'default' });

export const DICTS: Record<Lang, Dict> = { de: {}, en: {} };
for (const [path, json] of Object.entries(modules)) {
  const match = /\.\/locales\/(\w+)\/([\w-]+)\.json$/.exec(path);
  if (!match) continue;
  const [, lang, ns] = match;
  if (lang === 'de' || lang === 'en') flatten(json, ns, DICTS[lang]);
}

/** Device language → app language (everything that is not German gets English). */
export function detectLang(): Lang {
  const nav = typeof navigator !== 'undefined' ? (navigator.languages?.[0] ?? navigator.language ?? 'de') : 'de';
  return nav.toLowerCase().startsWith('de') ? 'de' : 'en';
}

export const isLang = (value: unknown): value is Lang => value === 'de' || value === 'en';

let current: Lang = detectLang();
const listeners = new Set<() => void>();

export const getLang = () => current;

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Current language as React state (re-renders on change). */
export const useLang = () => useSyncExternalStore(subscribe, getLang, getLang);

export type Params = Record<string, string | number>;

/** Locale for number / date formatting. */
export const locale = () => (current === 'de' ? 'de-CH' : 'en-GB');

/** 12345 → "12’345" (de-CH) / "12,345" (en). */
export const fmt = (n: number) => Math.round(n).toLocaleString(locale());

/**
 * Translates `key` and fills `{placeholders}`. Numbers in params are
 * formatted for the current locale. With `params.count` the key `<key>_one`
 * is used for count === 1 (if it exists).
 */
export function t(key: string, params?: Params): string {
  let k = key;
  if (params && typeof params.count === 'number' && params.count === 1 && (DICTS[current][`${key}_one`] ?? DICTS.de[`${key}_one`])) k = `${key}_one`;
  let text = DICTS[current][k] ?? DICTS.de[k];
  if (text === undefined) {
    if (import.meta.env.DEV) console.warn(`[i18n] missing key "${key}"`);
    return key;
  }
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = params[name];
      if (value === undefined) return match;
      return typeof value === 'number' ? fmt(value) : value;
    });
  }
  return text;
}

/** Like `t`, but returns `fallback` (instead of the key) when the key doesn't exist. */
export function tOr(key: string, fallback: string, params?: Params): string {
  return key in DICTS[current] || key in DICTS.de ? t(key, params) : fallback;
}

/** Short weekday of a YYYY-MM-DD key in the current language. */
export function formatWeekday(date: Date): string {
  return date.toLocaleDateString(locale(), { weekday: 'short' });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
}
