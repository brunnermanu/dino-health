# Health Dino – Kontext für KI-Assistenten

Fitness-Tamagotchi: React 19 + TypeScript + Vite, Android via Capacitor 8 (kein Ionic). Package `ch.healthdino.app`
(Debug: `.dev`). Alles offline (localStorage + Datei-Spiegel), kein Backend. README.md = Spielregeln für Menschen.

## Wo liegt was (zuerst hier nachsehen, nicht blind suchen)
| Thema | Datei |
|---|---|
| Balancing-Zahlen (Ziele, XP, Münzen, Workout, Schlaf, Nacht) | `src/domain/rules.ts` |
| Datentypen / Spielstand-Format | `src/domain/types.ts` |
| Dino-Tag: Schritte, Tagesziel (`goalProgress`, `stepsToGoal`, `workoutShare`), Workouts, Stimmung, Rollover, freeze/thaw | `src/domain/dino.ts` |
| Expedition-Schritte (Baseline + Health-Connect-Zeitstempel, unabhängig vom Tageszähler) | `src/domain/expedition.ts` |
| App-Ebene: Münzen, Expeditionen, Quests, Shop, Ruhetage, Glücks-Ei, Roster, `syncDay` | `src/domain/game.ts` |
| Kataloge: Expeditionen/Schätze, Quests, Shop/Skins, Minigames (+Freischaltung) | `src/domain/catalog/*.ts` |
| Jahreszeit/Hemisphäre, Hintergrund-Wachstum | `src/domain/season.ts`, `src/components/SeasonalBackdrop.tsx` |
| Store (alle Actions, Health-Sync, Speichern) | `src/state/useAppStore.ts` |
| Speichern, Migration, Rettungskopien | `src/persistence/storage.ts`, `mirror.ts`, `backup.ts` |
| Health Connect Adapter | `src/health/healthService.ts` |
| Google Play Einmalkauf | `src/billing/billingService.ts`, Paywall `src/components/ui/Paywall.tsx` |
| Erinnerungen | `src/reminders/*` |
| Screens | `src/screens/{Dashboard,Settings,Museum,Shop,Enclosure,Onboarding}.tsx` |
| Minigames + Spielhalle | `src/components/minigame/*` (GameHub = Auswahl) |
| Dino-SVGs, Paletten, Skins | `src/components/dino/*` |
| Übersetzungen | `src/i18n/index.ts`, `src/i18n/locales/{de,en}/<bereich>.json` |

Grosse Dateien nur gezielt lesen (grep/offset): `index.css` (~2k Zeilen), `ExpeditionBackdrop.tsx`, `game.ts`, `dino.ts`.

## Regeln
- **Domain bleibt rein** (`src/domain`: kein React, keine Plugins). Logik dort + Vitest-Test, UI ruft nur auf.
- **Texte nie hartcodieren**: `t('bereich.key', { param })` aus `src/i18n`. Neue Keys immer in `de` UND `en`
  (`locales/<lang>/<bereich>.json`, Dateiname = Prefix). Zahlen mit `fmt()`. Kein „Biom“ in Texten.
  `src/i18n/i18n.test.ts` prüft Parität, fehlende Keys und Platzhalter.
- Katalog-Texte: ids/Zahlen im TS, Texte als Getter (`get name() { return t(...) }`) – siehe `catalog/quests.ts`.
- **Spielstand-Kompatibilität (Play-Store-Updates!)** – siehe Kopf von `persistence/storage.ts`:
  nie Felder umbenennen/löschen, neue Felder optional + Default in `migrate*`, einmalige Umbauten über
  `CURRENT_SCHEMA` (+1) und `schema < n`, Fixture-Test des alten Formats ergänzen. Storage-Key `health-dino:v1` bleibt.
- Tagesziel-Änderungen gelten ab dem nächsten Tag (`DayLog.stepGoal` / `DayRecord.stepGoal` pro Tag).
- Workouts: max. ein Eintrag pro Tag (`workoutLogged`), Anrechnung linear `min(min/60, 1)` aufs Tagesziel.
- Free vs. Vollversion: Gates nur in `game.ts` (`isPremium`, `canPlayExpedition`, `canUseItem` …) und `catalog/minigames.ts`.
- Dev-Tools nur hinter `import.meta.env.DEV` + Dev-Profil.

## Befehle
`npm test` (Vitest) · `npx tsc -b` (Typecheck) · `npm run lint` · `npm run dev` (Browser, `?gallery` = alle Dinos)
`npm run android` (Dev-Build aufs Gerät) · `npm run android:release` (AAB).
Release: in `package.json` `version` UND `androidVersionCode` erhöhen (Gradle liest beide).
