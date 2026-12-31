# Google Play – Store-Eintrag & Formulare

Textvorlagen zum Kopieren in die Play Console. Fakten geprüft gegen den Code (Stand 29.11.2026).
Limits: App-Name 30 Zeichen, Kurzbeschreibung 80, lange Beschreibung 4000.

**Basisdaten:** Paketname `ch.healthdino.app` · App (kein Spiel) · Kategorie „Gesundheit & Fitness“ ·
Kostenlos (mit In-App-Kauf `health_dino_lifetime`) · keine Werbung.

> Hinweis: „Tamagotchi“ ist eine geschützte Marke – im Store-Text deshalb „virtuelles Haustier“ verwenden.

---

## Deutsch

**App-Name:** Health Dino

**Kurzbeschreibung (74 Zeichen):**
Dein Dino wächst mit jedem Schritt – dein Fitness-Haustier mit Health Connect

**Lange Beschreibung:**

Lauf los – und schau zu, wie dein Dino wächst! 🦖

Health Dino verwandelt deine Schritte in ein kleines Abenteuer. Aus einem Ei schlüpft dein eigener Dino, der mit deiner Bewegung grösser wird: vom wackelnden Ei über das tapsige Baby bis zum ausgewachsenen Urzeit-Riesen. Er spaziert über den Bildschirm, schnuppert, setzt sich, schläft nachts – und springt vor Freude, wenn du dein Tagesziel erreichst.

✅ WICHTIG: DU BRAUCHST EINE SCHRITTZÄHLER-APP
Health Dino zählt selbst keine Schritte. Die App liest deine Schritte, deinen Schlaf und deine Workouts aus Google Health Connect. Dort müssen die Daten von einer anderen App oder Uhr ankommen – zum Beispiel Samsung Health, Google Fit, Fitbit oder Garmin Connect. Auf vielen Handys ist so eine App schon vorinstalliert. Health Dino liest nur und schreibt nichts in Health Connect.

👣 DEINE SCHRITTE, SEIN WACHSTUM
• Jeder Schritt bringt deinen Dino weiter – das Tagesziel stellst du selbst ein
• Workouts zählen anteilig mit, Obst und Gemüse halten ihn gesund
• Gut geschlafen? Dann startet dein Dino ausgeruht in den Tag

🧭 EXPEDITIONEN & SCHÄTZE
• Schick deinen ausgewachsenen Dino auf mehrtägige Expeditionen – deine Schritte bringen ihn ans Ziel
• Vulkane, Gletscher, Lagunen, Höhlen und Canyons warten
• Finde seltene und legendäre Schätze und stell sie in deinem Museum aus

🥚 SAMMELN & ENTDECKEN
• Mehrere Dino-Arten mit eigenen Welten, Quests und Schätzen
• Geheimnisvolle Eier mit geheimen Überraschungs-Dinos
• Sidequests, Dino-Münzen und ein Shop mit Accessoires und Skins – bis hin zu knalligen Regenbogen- und Neon-Looks
• Ruhetage in der Hängematte – auch Dinos brauchen mal Pause

🕹️ DINO-SPIELHALLE
• Dino-Sprint, Meteoritenschauer, Fossilien-Memory und Urzeit-Hürdenlauf
• Neu: „Lava umfüllen“ – das Logikspiel, bei dem du bunte Lava sortierst, Level für Level kniffliger
• Neue Spiele schaltest du mit deinen Schritten und Tageszielen frei

❤️ PRIVAT & OFFLINE
• Kein Konto, kein Server, keine Werbung
• Alle Daten bleiben auf deinem Handy

⭐ KOSTENLOS STARTEN
Dein erster Dino, das Schritt-, Workout- und Ernährungstracking, das Minispiel „Dino-Sprint“, die ersten Expeditionsgebiete, die Basis-Artikel, 2 Skins pro Dino und das erste Überraschungsei sind dauerhaft kostenlos. Mit der Vollversion (einmalige Zahlung, kein Abo) schaltest du alle Dino-Arten, alle Expeditionen, Ruhetage, alle Minispiele, weitere Überraschungseier und die komplette Garderobe frei.

---

## English

**App name:** Health Dino

**Short description (73 characters):**
Your dino grows with every step – a fitness pet powered by Health Connect

**Full description:**

Get moving – and watch your dino grow! 🦖

Health Dino turns your steps into a little adventure. Your very own dino hatches from an egg and grows with your activity: from a wobbly egg to a clumsy baby to a fully grown prehistoric giant. It strolls across the screen, sniffs around, sits down, sleeps at night – and jumps for joy when you reach your daily goal.

👣 YOUR STEPS, ITS GROWTH
• Every step helps your dino grow – you set your own daily goal
• Workouts count proportionally, fruit and veggies keep it healthy
• Slept well? Then your dino starts the day well rested

🧭 EXPEDITIONS & TREASURES
• Send your grown-up dino on multi-day expeditions – your steps get it to the finish
• Volcanoes, glaciers, lagoons, caves and canyons are waiting
• Find rare and legendary treasures and display them in your museum

🥚 COLLECT & DISCOVER
• Several dino species, each with its own worlds, quests and treasures
• Mystery eggs with secret surprise dinos
• Side quests, dino coins, a shop with accessories and skins, mini games
• Rest days in the hammock – even dinos need a break

❤️ PRIVATE & OFFLINE
• No account, no server, no ads
• All data stays on your phone

✅ REQUIRES HEALTH CONNECT
Health Dino reads your steps, sleep and workouts from Google Health Connect. The data has to get there from another app or watch – for example Google Fit, Samsung Health, Garmin Connect or Fitbit. Health Dino only reads and never writes data to Health Connect.

⭐ FREE TO START
Your first dino, step, workout and nutrition tracking, the mini game “Dino Sprint”, the first expedition areas and the basic items are free forever. The full version (one-time payment, no subscription) unlocks all dino species, all expeditions, rest days, more mini games and the complete wardrobe.

---

## App-Inhalte → App-Zugriff (für die Prüfer)

„Bestimmte Funktionen sind eingeschränkt“ – Anleitung (Englisch, wird von Google-Prüfern gelesen):

> The app has no login. To see the full functionality, Health Connect must be installed and contain step data
> (e.g. from Google Fit or entered manually in the Health Connect app). Open Settings in Health Dino, tap
> "Connect Health Connect" and allow read access to steps, sleep and exercise. Without step data the dino stays
> in its egg. The full version is a one-time in-app purchase (health_dino_lifetime).

## App-Inhalte → Health Connect: Begründung je Berechtigung

| Berechtigung | Begründung |
|---|---|
| Schritte (READ_STEPS) | Core feature: the virtual dino grows with the user's daily steps; steps count towards the daily goal and multi-day expeditions. |
| Schlaf (READ_SLEEP) | Sleep duration of the last night (awake phases excluded) sets the dino's energy and mood in the morning. |
| Training (READ_EXERCISE) | Workout sessions count proportionally towards the daily activity goal. |

Zusatz für alle: *Read-only. The data is processed only on the device, never transmitted, sold or used for advertising.*

## Datenschutzerklärung

URL der öffentlich gehosteten `public/privacypolicy.html` eintragen (Kontakt: ManuLabs – Manuela Brunner, hello@manulabs.ch).

## Nutzungsbedingungen

`public/terms.html` (de/en), öffentlich unter https://brunnermanu.github.io/dino-health/public/terms.html
(Store-Einstellungen → Nutzungsbedingungen). Datenschutzerklärung: https://brunnermanu.github.io/dino-health/public/privacypolicy.html
