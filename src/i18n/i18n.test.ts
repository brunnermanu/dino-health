import { describe, expect, it } from 'vitest';
import { DICTS, setLang, t } from './index';

/** All source files as text – to find the literal keys passed to t(). */
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.ts', '!/src/i18n/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('i18n', () => {
  it('German and English have exactly the same keys', () => {
    const de = Object.keys(DICTS.de).sort();
    const en = Object.keys(DICTS.en).sort();
    expect(de.filter((k) => !(k in DICTS.en)), 'missing in en').toEqual([]);
    expect(en.filter((k) => !(k in DICTS.de)), 'missing in de').toEqual([]);
  });

  it('every literal t("…") key used in the code exists', () => {
    const missing: string[] = [];
    for (const [file, code] of Object.entries(sources)) {
      for (const m of code.matchAll(/\bt\(\s*'([\w.-]+)'/g)) {
        if (!(m[1] in DICTS.de) && !(`${m[1]}_one` in DICTS.de)) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('placeholders match between the languages', () => {
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const broken = Object.keys(DICTS.de).filter((k) => k in DICTS.en && vars(DICTS.de[k]) !== vars(DICTS.en[k]));
    expect(broken).toEqual([]);
  });

  it('switches language and fills parameters', () => {
    setLang('en');
    expect(t('common.tabs.settings')).toBe('More');
    setLang('de');
    expect(t('common.tabs.settings')).toBe('Mehr');
  });

  it('never uses the word "Biom" in German texts', () => {
    expect(Object.entries(DICTS.de).filter(([, v]) => /biom/i.test(v))).toEqual([]);
  });
});
