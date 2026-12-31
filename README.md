# 🦖 Health Dino

Fitness-Tamagotchi: Ein Dino (T-Rex, Triceratops oder Brachiosaurus) wächst mit deinen Schritten aus Google Health Connect – vom Ei über Riss, Schlüpfen und Kleinkind bis zum ausgewachsenen Kraftpaket. Er spaziert über den Bildschirm, setzt sich, schnuppert, schläft nachts und springt vor Freude, wenn du dein Tagesziel erreichst. Dein Schlaf (z. B. von Garmin) bestimmt, wie fit er morgens ist.

React + TypeScript + Vite, als Android-App verpackt mit Capacitor 8.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Browser-Entwicklung (Dev-Profil unter Mehr → Entwicklung) |
| `npm test` | Unit-Tests der Spiellogik (Vitest) |
| `npm run build` | Typecheck + Production-Build nach `dist/` (ohne Dev-Tools) |
| `npm run build:dev` | Build mit `import.meta.env.DEV = true` (Dev-Tools enthalten) |
| `npm run sync` / `sync:dev` | Build bzw. Dev-Build + `cap sync android` |
| `npm run android` | Dev-Build auf Gerät: Debug-Variante `ch.healthdino.app.dev` („Health Dino DEV“) |
| `npm run android:release` | Release-Bundle (`ch.healthdino.app`), signiert mit dem Upload-Key aus `android/keystore.properties` (Vorlage: `keystore.properties.example`, nicht im Git) |

Gradle braucht ein **JDK 21** (Toolchain der Capacitor-Plugins), z. B. das JBR von Android Studio als `JAVA_HOME`.

`http://localhost:5173/?gallery` zeigt alle Dinos in allen Stufen und Posen (`&species=trex` filtert).

## Struktur

```
src/
  domain/          Reine Spiellogik, kein React
    rules.ts         alle Balancing-Werte (Stufen, XP, Schlaf, Nachtzeiten …)
    dino.ts          Zustand, XP, Stufen, Energie/Schlaf, Stimmung, Tageswechsel
  behavior/        Was der Dino gerade *tut* (rein visuell, nicht gespeichert)
    planner.ts       Zustandsautomat: walk / idle / sit / sniff / lie / sleep / rub / celebrate …
    useDinoBehavior  React-Hook: Timer, Reaktion auf Belohnungen, Laufen stoppen
  persistence/     localStorage-Layer inkl. Migration alter Spielstände
  health/          Adapter für Health Connect (@capgo/capacitor-health): Schritte + Schlaf
  domain/game.ts   Endgame auf App-Ebene: Münzen, Expeditionen, Museum, Shop, Relax-Days, Generationen
  domain/catalog/  Inhalte: expeditions.ts (Expeditionen + Schätze je Art), quests.ts, shop.ts
  reminders/       Erinnerungssystem
    reminderService.ts   reine Logik: welche Sprechblase jetzt, welche Pushes planen
    notificationService  Adapter für @capacitor/local-notifications
    useReminderScheduler plant Pushes neu, sobald sich relevante Daten ändern
  state/           useAppStore (Logik + Speicherung + Sync), useIsNight, useNow
  components/
    DinoScene        Himmel (Tag/Nacht) bzw. Expeditions-Landschaft, Boden, laufender Dino
    ExpeditionBackdrop  SVG-Landschaften: Kristall-Höhle, Urzeit-Dschungel, Nebeltal
    TreasureReveal   Schatztruhen-Animation (Münz- & Item-Drop) auf dem Hauptscreen
    ui/ExpeditionPicker  morgendliches Auswahl-Pop-up
    dino/            SVG-Artwork: ein File pro Art + Egg/Shell, Face, Effects, dino.css
  screens/         Onboarding, Dashboard, Settings, Gallery
```

### Animationssystem

- **Posen** (`stand`, `walk`, `sit`, `lie`, `sniff`) sind pro Art als Tabelle von CSS-Transforms für Körperteile definiert (`POSES` in `TRex.tsx` usw.). Posenwechsel werden per CSS-Transition weich überblendet.
- **Loops** (Gehzyklus, Atmen, Schwanzwedeln, Sprung, Ei-Wackeln) laufen in `dino.css` über die einzelnen Properties `translate`/`rotate`/`scale`. Dadurch addieren sie sich zu den Posen, statt sie zu überschreiben.
- **Verhalten:** `planner.ts` wählt je nach Stimmung gewichtet die nächste Aktivität. Gesunde Dinos laufen viel, schlappe und kranke liegen meist und laufen langsam, verschlafene reiben sich die Augen. Nachts schlafen alle. Gehen = CSS-Transition auf `left`, die Dauer ergibt sich aus Strecke ÷ Tempo.
- **Freudensprung** nur bei Tagesziel (einmal pro Tag) oder einer belohnten Quick-Action. Schlappe und kranke Dinos nicken stattdessen nur.

**Neue Dino-Art hinzufügen:** Komponente nach dem Muster von `TRex.tsx` bauen (bekommt `stage`, `pose`, `expression`, `palette`, `hat`), Beine in `.leg-a`/`.leg-b` und Körperteile in `.dino-part` gruppieren, in `ART` in `DinoSprite.tsx` registrieren.

## Spielregeln (Standardwerte, siehe `rules.ts`)

| Stufe | Bedingung |
|---|---|
| Ei | Start, wackelt bei neuen Schritten |
| Ei mit Riss | ab 2.000 Schritten insgesamt |
| Frisch geschlüpft | ab 7.000 – sitzt in der Schale, Eikappe als Hut |
| Kleinkind | ab 12.000 – läuft herum, setzt sich ab und zu |
| Teenager | ab 600 XP |
| Ausgewachsen | ab 1.800 XP |

- XP: 1 pro 100 Schritte (max. 200/Tag), +50 Bonus fürs Tagesziel, Obst +5 (max. 5×), Workout +15 (max. 2×).
- **Energie** (Tageswert): Nach ≥ 7 h Schlaf startet der Dino mit 100 %. Nach kürzeren Nächten startet er mit 20 % + 8 % pro Stunde Schlaf und ist verschlafen. Mit Schritten erholt er sich, nach 6.000 Schritten ist er wieder voll da. Ohne Schlafdaten zählt die Energie vom Vortag.
- **Gesundheit** (langfristig): Tagesziel +5, Obst +4, Workout +8; ab dem 2. verfehlten Tag in Folge −15 pro Tag.
- **Stimmung:** krank bei Gesundheit < 30; schlapp bei Energie < 35 oder 2+ verpassten Tagen; verschlafen nach kurzer Nacht; glücklich bei erreichtem Tagesziel oder Energie ≥ 85.
- **Nacht:** 22:00–7:00 Uhr schläft der Dino.

## Erinnerungen

| Erinnerung | Zeit | Bedingung |
|---|---|---|
| 🍎 Snack | ab 14:00 | noch kein Obst/Gemüse geloggt |
| 🧘 Büro | Mo–Fr 9–17 Uhr | 90 min ohne Bewegung (< 150 neue Schritte) |
| 👟 Spaziergang | ab 15:30 | unter 5.000 Schritten |

- **Sprechblase** (immer aktiv, Büro-Erinnerung abschaltbar): wird jede halbe Minute und beim Zurückkehren in die App geprüft. Es erscheint immer nur eine, Priorität Büro > Spaziergang > Snack. Die Blase folgt dem Dino. Ihr Hauptknopf loggt direkt Obst bzw. Stretching, „Später“ pausiert sie für 30–60 Minuten. Nachts erscheinen keine Blasen.
- **Android-Benachrichtigungen** (Schalter „Erinnerungen aktivieren“): Sie lassen sich nicht im Hintergrund auswerten, deshalb werden sie *vorausgeplant*. Snack und Spaziergang werden für 7 Tage eingeplant, die heutigen entfallen, sobald Obst geloggt ist bzw. 5.000 Schritte erreicht sind. Die Büro-Erinnerung wird 90 Minuten nach der letzten erkannten Bewegung geplant und bei jeder neuen Aktivität nach hinten verschoben. Neu geplant wird bei jeder relevanten Änderung und beim Öffnen der App.
- **Grenze:** Ist die App geschlossen, kennt sie neue Schritte erst beim nächsten Öffnen. Ein Spaziergang ohne App kann eine Spaziergang- oder Büro-Erinnerung also nicht mehr absagen. Abhilfe wäre ein Hintergrund-Sync, z. B. mit `@capacitor/background-runner`.
- Benachrichtigungen sind bewusst *ungenau* geplant (`isExactNotification: false`), deshalb ist die heikle Berechtigung `SCHEDULE_EXACT_ALARM` entfernt. Das Statusleisten-Icon liegt unter `res/drawable/ic_stat_dino.xml`.

## Endgame & Langzeit-Motivation

Ab der Stufe **Ausgewachsen** gibt es Expeditionen. Shop, Museum und Relax-Days stehen von Anfang an zur Verfügung.

| Bereich | So funktioniert's |
|---|---|
| 🪙 **Dino-Münzen** | 1 pro 500 Schritte (max. 40/Tag), +10 fürs Tagesziel, +1 pro Obst, +2 pro Workout, dazu Expeditionen und Sidequests. Die Münzen des laufenden Tags sind sofort ausgebbar. |
| 🧭 **Expeditionen** | Direkt auf dem Hauptscreen, es gibt keinen eigenen Tab. Morgens (bis 12:00 Uhr, im Dev-Modus jederzeit) fragt einmal pro Tag ein Pop-up: „Möchtest du heute eine Expedition starten?“. Zur Wahl stehen 3 Ziele je Art (8.000 / 10.000 / 12.000 Schritte), dazu eine **Gross-Expedition** (30.000 Schritte, 150 Münzen, die Truhe enthält gleich 2 legendäre Schätze; nur Vollversion) – oder „Heute ohne Expedition“. Während der Expedition wechselt die Szene in die passende Landschaft (Kristall-Höhle, Urzeit-Dschungel mit Vulkan, Nebeltal; die anderen Arten nutzen diese drei Szenen in eigenen Farben). Ein zweiter Fortschrittsbalken zeigt die restlichen Schritte. Bei Erreichen des Ziels spielt die Schatztruhen-Animation direkt in der Szene: Truhe fällt herab, wackelt, öffnet sich, Münzen fliegen, der Schatz steigt auf. Nicht abgeholte Belohnungen gibt es beim Tageswechsel automatisch. |
| 🏛️ **Schatz-Museum** | 99 Schätze (11 je Art, häufig/selten/legendär) in Vitrinen, dazu Sidequests (5 je Art) und die Ahnengalerie. |
| 🌴 **Relax-Day** | Kostet ein Pausentags-Ticket (150 Münzen) oder eine Relax-Beere (3 doppelte Schätze, die Museumsstücke bleiben). `evaluateDinoHealth` (`domain/dino.ts`) ignoriert den inaktiven Tag: keine Energie-/Gesundheitsstrafe, der Vernachlässigungszähler steigt nicht, die Serie bleibt. Der Dino liegt in der Hängematte. Spaziergang- und Büro-Erinnerungen schweigen an diesem Tag. |
| 🛍️ **Shop** | Accessoires für alle Arten (Sonnenbrille, Stirnband, Zauberhut, Blütenkranz, Rucksack), 2 Skins je Art, Pausentags-Tickets. |
| 🥚 **Generationen** | Volles Potenzial = ausgewachsen + alle Sidequests abgeholt + Sammlung der Art komplett. Dann fragt die App einmal nach, ohne Zwang. Bei einer neuen Generation wählt man Art und Namen frei. Museum, Münzen, Käufe und Accessoires bleiben. Der alte Dino läuft klein im Hintergrund der Szene weiter (die letzten 2). Jede Art hat eigene Expeditionen, Schätze und Quests. |

**Konten-Struktur:** `AppData.profile` überdauert Generationen (Münzen, Schätze, Käufe, Relax-Tokens, Ahnen, Expedition). `DinoState` gehört zum aktuellen Dino (Stats für Quests, abgeholte Quests, angelegte Items, Generation). `syncDay()` bringt beides auf den aktuellen Tag und bucht dabei die Münzen.

**Dev-Modus → Endgame:** Sofort ausgewachsen, +100 Münzen, Schatz finden, alle Schätze, Quests erfüllen, **Expedition wählen** (öffnet das Pop-up erneut, auch nach einer schon erledigten Expedition, unabhängig von der Uhrzeit), **Expedition schaffen** (simuliert die fehlenden Schritte und startet damit die Schatz-Animation), +1 Relax-Day.
Tabs lassen sich direkt per URL-Hash öffnen: `#museum`, `#shop`, `#settings`.

## Android / Health Connect

- Plugin: [`@capgo/capacitor-health`](https://www.npmjs.com/package/@capgo/capacitor-health). Es liefert Schritte (`queryAggregated`) und Schlafsessions mit Phasen (`readSamples`). `@capawesome/capacitor-health` ist nicht öffentlich auf npm, und `capacitor-health` kann keinen Schlaf lesen.
- **Garmin:** In der Garmin-Connect-App unter Einstellungen → Health Connect die Synchronisation aktivieren. Schlaf wird dem Tag des Aufwachens zugeordnet, Wachphasen zählen nicht mit. Nickerchen, die nach 14 Uhr enden, werden ignoriert.
- `minSdkVersion` = 26. Im Manifest werden nur `READ_STEPS` und `READ_SLEEP` angefragt, die übrigen ~45 Plugin-Berechtigungen werden per `tools:node="remove"` entfernt.
- Datenschutz-Seite für den Health-Connect-Dialog: `public/privacypolicy.html` (Kontakt: hello@manulabs.ch), Nutzungsbedingungen: `public/terms.html` – beide über GitHub Pages öffentlich (`brunnermanu.github.io/dino-health/public/…`).
- Für eine Veröffentlichung im Play Store verlangt Google zusätzlich eine Health-Connect-Deklaration.

## Version 2 – Überblick

- **Health Connect Sync:** Abfragen laufen immer über das echte Systemdatum (00:00 Uhr bis jetzt), auch wenn im Dev-Profil Tage übersprungen werden; die Werte werden danach auf den Spieltag verschoben. Re-Sync bei App-Start, `appStateChange` (Resume), alle 5 Minuten und über „Aktualisieren“. Gelesen werden Schritte, Schlaf und Workouts (`READ_EXERCISE`).
- **Gehege (Tab 🦕):** Kachelraster aller Dinos. Der aktive Dino des Tages wächst und geht auf Expedition. Pausierte Dinos frieren ein (`Dino.freeze/thaw`), der heutige Tageslog wandert zum neuen aktiven Dino. **Meister-Dinos** (100 %: ausgewachsen, alle Sidequests, spielbare Sammlung komplett) bringen +500 🪙 und +15 💎, erhalten einen Pokal, sind nicht mehr spielbar und öffnen nur ihre Garderobe.
- **6 geheime Arten** (Stegosaurus, Parasaurolophus, Ankylosaurus, Spinosaurus, Pachycephalosaurus, Velociraptor) mit eigenen Expeditionen, Schätzen, Quests, Skins und Gadgets. Sie schlüpfen nur aus **geheimnisvollen Eiern**: alle 120.000 Gesamtschritte und für jeden Meister-Dino.
- **Hintergrund-Dinos:** Alle anderen Dinos leben in der Dino-Welt. Sie laufen herum, verlassen das Bild, sitzen oder liegen (zeitbasiert, auch über Stunden), spielen zusammen und schlafen von 21:30 bis 06:00 Uhr. Auf Expeditionen gucken sie hinter Felsen/Palmen hervor oder wandern in der Ferne mit.
- **Expeditionen:** Steps zählen über mehrere Tage, Workouts zählen nicht. 7 Landschaften (Kristallhöhle, Farn-Dschungel, Nebelwald, Vulkan, Gletscher, Lagune, Canyon) mit Vordergrund-Ebene. Die Schatztruhe öffnet sich auf jedem Screen (`profile.pendingReveal`), beim nächsten Start oder per lokaler Push-Notification.
- **Tagesziele:** 3 Portionen Obst/Gemüse (+Bonus, Extra-Portionen geben Zusatzpunkte). Workouts mit 30/45/60 min, manuell oder synchronisiert (zählt nie doppelt, Sync-Bonus 5/8/10 🪙). Stretching wird separat gezählt. **60 min erfüllen das Aktivitätsziel.** Energie ab 06:00 Uhr: ≥ 7 h Schlaf → 100 %, ohne Schlafdaten 80 %.
- **Glücks-Ei ab 5.000 Schritten:** 30–50 Münzen, eine Ruhetag-Marke, eine Bommelmütze oder die Freischaltung des Minigames „Dino-Sprint“ (max. 20 🪙/Tag).
- **Ruhetage:** bis zu 2 pro Woche verdienen (Tage mit 12.000 Schritten) und nehmen. Sie gelten bis zum nächsten Morgen um 06:00 Uhr. Der Dino liegt in der Hängematte und schlürft einen Drink.
- **Shop:** Preise in Münzen, Edelsteinen oder doppelten Schätzen. Snacks zum Füttern. Sichtbar ist nur, was zum aktiven Dino oder zu Meister-Dinos gehört. Gadgets nur für ausgewachsene Dinos.
- **Freemium:** `isPremium` = Google-Play-Einmalkauf `health_dino_lifetime` (`src/billing/billingService.ts`, @capgo/native-purchases). Er wird bei jedem Start geprüft, „Käufe wiederherstellen“ gibt es in den Einstellungen und auf der Paywall. Kostenlos sind der erste Starter-Dino, alle Trackings, die ersten 2 Landschaften je Art, die Basis-Artikel, die 2 normalen Skins je Art und das erste geheimnisvolle Ei (inkl. Skins/Gadgets dieses Dinos). Regenbogen- und Neon-Skins sowie weitere geheimnisvolle Eier nur in der Vollversion.
- **Backup:** „Spielstand sichern“ (JSON über das Share-Sheet) und „Spielstand laden“ (File-Picker), siehe `persistence/backup.ts`. Die Android-Auto-Backup-Funktion ist deaktiviert. „App zurücksetzen“ löscht die lokalen Daten der jeweiligen App.
- **Dev/Release:** Die Debug-Variante hat `applicationIdSuffix ".dev"` und heisst „Health Dino DEV“. Im Code gibt es zwei Speicher-Profile, `main` (echte Daten) und `dev` (Experimentier-Dino). Dev-Tools inklusive `isPremium`-Toggle gibt es nur bei `import.meta.env.DEV` im Dev-Profil, im Production-Bundle sind sie entfernt.
- **App-Icon:** Dino schlüpft aus dem Ei (Fussspuren führen hin) als Adaptive Icon (Vektor + monochrom) mit PNG-Fallbacks. Quellen liegen in `assets/icon/` (neu erzeugen: `ICON_TMP=/tmp python3 assets/icon/generate-icons.py`, PNGs danach aus den SVGs rendern), dort auch das 512er-Play-Store-Icon.

## Version 3 – Überblick (Update 2026-11)

- **Expeditionen zählen getrennt:** Der Tageszähler läuft unverändert weiter; eine Expedition merkt sich beim Start die Tagesschritte (Baseline) und fragt zusätzlich Health Connect ab dem exakten Start-Zeitstempel ab (`domain/expedition.ts`). Mehrtägig über Mitternacht hinweg.
- **Workouts aufs Tagesziel:** 30 min = ½, 45 min = ¾, 60 min = ganzes Ziel (linear `min(min/60, 1)`), kombiniert mit den Schritten. Ein Workout pro Tag – danach sind die Buttons gesperrt (auch bei Sync über Health Connect).
- **Sidequests:** Tages-Meilensteine (z. B. 15.000 Schritte an *einem* Tag) zeigen 0 % bis zum Erreichen. „Brüllend fit“ zählt nur echte Workouts.
- **Schrittziel** gilt ab dem nächsten Tag, jeder Tag speichert sein eigenes Ziel (Historie bleibt unverändert).
- **Deutsch/Englisch** (Mehr → Sprache), Übersetzungen in `src/i18n/locales`.
- **Minispiele:** Dino-Sprint gratis (ab 15.000 Schritten oder früher übers Glücks-Ei); Vollversion: Meteoritenschauer, Fossilien-Memory, Urzeit-Hürdenlauf, Lava umfüllen (Logik-Sortierspiel mit endlosen, stetig schwereren Levels, `domain/lavaSort.ts`; Level-Fortschritt in `profile.minigameLevels`) – nacheinander über Meilensteine freigeschaltet (`catalog/minigames.ts`).
- **Neue Skins** mit Verläufen/Regenbogen, **jahreszeitlicher Hintergrund**, der mit deinem Fortschritt wächst.
- **Datensicherheit:** Schema-Migrationen mit Kopie vor dem ersten Umbau, unlesbare Spielstände werden nie überschrieben, Datei-Spiegel auf Android.
