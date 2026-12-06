# ut50Ohm

Lernen für die deutsche Amateurfunkprüfung (Klassen N, E und A) auf
Ubuntu Touch – mit den freien Daten von [50ohm.de](https://50ohm.de/) und der
App [50Ohm pocket](https://github.com/DARC-e-V/50ohm-pocket) des DARC e.V.

Inoffizielle App, nicht vom DARC e.V.

## Screenshots

| Start | Kapitel | Üben |
| :---: | :---: | :---: |
| <img src="screenshots/1-start.png" width="250" alt="Startseite mit Lernstand"> | <img src="screenshots/2-kapitel.png" width="250" alt="Kapitel der Klasse N mit Fortschritt"> | <img src="screenshots/3-ueben.png" width="250" alt="Frage mit Bild, richtig beantwortet"> |
| **Prüfungssimulation** | **Hilfsmittel** | **Hilfsmittel-Seiten** |
| <img src="screenshots/4-pruefung.png" width="250" alt="Prüfungssimulation mit Zeit und Fragenübersicht"> | <img src="screenshots/5-hilfsmittel.png" width="250" alt="Liste der Hilfsmittel"> | <img src="screenshots/6-hilfsmittel-seiten.png" width="250" alt="Seite aus den Hilfsmitteln der Bundesnetzagentur"> |
| **Dunkler Modus** | | |
| <img src="screenshots/7-dunkel.png" width="250" alt="Frage mit Schaltbild im dunklen Modus"> | | |

Die Bilder zeigen die Trainer-Seiten in einem Telefon-großen Browserfenster
(390 × 780 Punkte) mit einem Beispiel-Lernstand.

## Funktionen

- **Fragentrainer, offline:** alle 1750 Prüfungsfragen der Bundesnetzagentur
  (3. Auflage, März 2024) mit Bildern und Formeln, geordnet nach den sechs
  Lernwegen von 50ohm.de (N, N+E, N+E+A und die Aufstiege N→E, N→A, E→A).
- **Lernstand:** jede Frage hat eine Stufe von 0 bis 3; geübt wird zuerst,
  was noch nicht sitzt. Falsch beantwortete Fragen kommen kurz danach wieder.
- **Prüfungssimulation:** 25 Fragen je Prüfungsteil, gleichmäßig über die
  Kapitel verteilt, mit Zeitlimit (45 bzw. 60 Minuten); bestanden ab 19
  richtigen Antworten, 17–18 in genau einem Teil heißt mündliche Nachprüfung.
- **Hilfsmittel:** Hilfsmittel-PDF der BNetzA, Formelsammlung und Anlage 1
  AFuV, als Seiten (immer) und als Original-PDF; während der Simulation über
  „Hilfsmittel“ oben rechts erreichbar, ohne die Prüfung zu verlieren.
- **Lehrgang:** die Lektionen und Lösungswege von 50ohm.de in der App, direkt
  aus jedem Kapitel („Lektion lesen“) und bei den Fragen. Mit
  `tools/build-course.sh` ist der ganze Lehrgang offline eingebaut (siehe
  unten), sonst wird er online geladen. Videos öffnen im Browser.
- Suche nach Fragennummer oder Text, Merkliste, heller und dunkler Modus nach
  dem Systemthema.

## Aufbau

| Teil | Inhalt |
| --- | --- |
| `src/` | Start des Programms, Erkennung des Lomiri-Themas, Offline-Lehrgang |
| `qml/` | Fenster, Trainer-Ansicht, 50ohm.de-Ansicht, PDF-Ansicht |
| `www/` | der Trainer als lokale Webseite (HTML/CSS/JS, KaTeX) |
| `assets/www-data.tar.gz` | Fragen (`data/catalog.js`), Bilder (`img/`), Hilfsmittel (`pdf/`), erzeugt von `tools/update-data.py`; CMake entpackt es beim Bauen |

Der Lernstand liegt im localStorage des Web-Profils der App
(`~/.local/share/ut50ohm/`).

Zum Ausprobieren im Browser am Rechner das Archiv einmal nach `www/`
entpacken und `www/index.html` öffnen:

    tar -xzf assets/www-data.tar.gz -C www

## Bauen

Wie bei den anderen utXxx-Apps mit Clickable (nur Docker nötig):

    ./build.sh            # Click-Paket nach build/aarch64-linux-gnu/app/
    ./build.sh phone      # bauen, per USB installieren und starten

Für beide Ubuntu-Touch-Versionen auf einmal:

    ./build.sh all        # dist/ut50ohm_<version>-24.04-1.x_arm64.click
                          # dist/ut50ohm_<version>-26.04-1.x_arm64.click

Ein Telefon mit 26.04 bekommt seine Version mit
`CLICKABLE_FRAMEWORK=ubuntu-touch-26.04-1.x ./build.sh phone`. Die
Paketprüfung (click-reviewers-tools) kennt 26.04-1.x noch nicht; dieser
Build läuft deshalb ohne sie.

GitHub Actions baut nach jedem Commit (Push auf einen beliebigen Branch)
beide Pakete samt Offline-Lehrgang; sie liegen danach unter „Actions“ beim
jeweiligen Lauf als Artefakt `ut50ohm-<version>-arm64` (30 Tage). Ein Tag
`v<version>` veröffentlicht sie zusätzlich als GitHub-Release. Commits, die
nur README oder Screenshots ändern, lösen keinen Build aus (siehe
`.github/workflows/build.yml`).

## Im OpenStore veröffentlichen

Beide Pakete gehören zur selben App `ut50ohm`. Die Versionsnummer trägt die
Ubuntu-Touch-Version als Zusatz (`0.1.0-24.04-1.x`, `0.1.0-26.04-1.x`), so
sind die Versionen verschieden, wie es der OpenStore verlangt. Der OpenStore
bietet jedem Telefon die neueste Version an, deren Framework dazu passt.

1. Auf [open-store.io](https://open-store.io/) anmelden, unter „Manage“ die
   App einmal anlegen (Name `ut50ohm`) und Beschreibung, Screenshots und
   Lizenz eintragen.
2. Bei der App „New Revision“ wählen und
   `ut50ohm_0.1.0-24.04-1.x_arm64.click` hochladen, danach auf dieselbe Weise
   `ut50ohm_0.1.0-26.04-1.x_arm64.click`.

Alternativ mit Clickable und dem API-Schlüssel aus dem OpenStore-Profil:

    clickable publish --apikey <SCHLÜSSEL>                       # 24.04-1.x
    CLICKABLE_FRAMEWORK=ubuntu-touch-26.04-1.x clickable publish --apikey <SCHLÜSSEL>

## Offline

Ohne Internet funktionieren immer: Fragentrainer, Lernstand,
Prüfungssimulation, Suche, Merkliste und Hilfsmittel. Alles liegt in der App,
auch die Formelschrift (KaTeX); es werden keine Dateien aus dem Netz geladen.

Damit auch der Lehrgang von 50ohm.de offline geht, vor dem Bauen einmal:

    tools/build-course.sh       # braucht git und python3 (>= 3.12) mit venv

Das Skript holt den Generator und die Inhalte von 50ohm.de (gut 500 MB
Download), erzeugt die Lektionen, Kapitel und Lösungswege für alle sechs
Lernwege, verkleinert die Fotos auf JPEG und schreibt
`assets/course.tar.gz` (nicht im Git, siehe `.gitignore`). CMake baut den
Lehrgang dann nach `www/course/` ein; die App öffnet Links auf 50ohm.de dort
und nur Seiten, die es offline nicht gibt, online. Der GitHub-Workflow führt
das Skript vor jedem Build aus.

Offline nicht verfügbar sind die Videos (YouTube) und die Seiten von 50ohm.de,
die Daten nachladen (Suche, dortige Prüfungssimulation) – dafür hat die App
eigene.

## Fragen und Hilfsmittel aktualisieren

Bei einer neuen Version von 50Ohm pocket (z. B. neuer Fragenkatalog):

    git clone --depth 1 https://github.com/DARC-e-V/50ohm-pocket.git ../50ohm-pocket
    tools/update-data.py ../50ohm-pocket

Das Skript braucht Python 3 und `pdftoppm` (Paket poppler-utils).

## Lizenzen

ut50Ohm selbst (Programm, Oberfläche, Trainer-Seiten in `src/`, `qml/`,
`www/` und die Skripte in `tools/`) steht unter der **GNU General Public
License, Version 3** (`LICENSE`).

Mitgelieferte Teile anderer behalten ihre eigene Lizenz:

- Prüfungsfragen: Bundesnetzagentur, Datenlizenz Deutschland – Namensnennung –
  Version 2.0. Aufbereitung, Bilder und Kapitel aus 50Ohm pocket (DARC e.V.,
  GNU AGPL 3.0), in `assets/www-data.tar.gz`.
- Lehrgang 50ohm.de (`assets/course.tar.gz`, von `tools/build-course.sh`
  erzeugt): Inhalte CC BY 4.0; die Skripte und Vorlagen des Generators
  (DARC e.V.) GNU AGPL 3.0.
- KaTeX: MIT (`www/katex/LICENSE`).

Die GPL 3 erlaubt ausdrücklich, ein Programm mit Teilen unter der AGPL 3 zu
verbinden (GPL 3, Abschnitt 13); für diese Teile gilt weiter die AGPL 3.
