# Haus Deichbrise – Webseiten-Entwurf

Landingpage für das Ferienhaus „Haus Deichbrise“ in Niebüll. Aufgebaut nach dem Baulig-Prinzip: eine Seite, ein Ziel, nämlich die **Direktanfrage beim Vermieter** (−10 % auf den Wochenpreis).

Entwurf auf GitHub Pages, später Übernahme nach WordPress.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Landingpage mit Anfrageformular |
| `impressum.html` | Impressum (§ 5 DDG) |
| `datenschutz.html` | Datenschutzerklärung, vorbereitet für WordPress |
| `mietbedingungen.html` | Mietbedingungen / AGB |
| `assets/style.css` | Gestaltung, nur Systemschriften (keine Google Fonts) |
| `assets/app.js` | Galerie, Formularprüfung, Mail-Versand |
| `assets/calendar.js` | Belegungskalender im Anfrageformular |
| `data/belegung.json` | Belegte Zeiträume, wird automatisch erzeugt |
| `scripts/ical_to_json.py` + `.github/workflows/belegung.yml` | Kalender-Sync alle 3 Stunden |
| `img/` | Fotos (WebP, groß und klein) |

## Fotos

Alle Fotos liegen in `img/` als WebP in zwei Größen (`name.webp` bis 1600 px, `name-klein.webp` 640 px). Metadaten sind entfernt. Die Galerie steht direkt im HTML von `index.html` (Abschnitt „Bilder“). Jedes Bild hat einen Alternativtext (`alt`) und eine Bildunterschrift.

Nicht verwendet (rechtlich ungeklärt): die beiden Flurfotos mit Gemälden (Urheberrecht des Malers) und „Strandsegeln Rømø“ (erkennbare Personen, Einwilligung nötig).

## Offene Punkte

Alle offenen Angaben sind auf der Seite **gelb markiert** (`class="ph"`). Vor dem Livegang:

- [ ] Alle gelben Platzhalter ersetzen
- [ ] Gelben Entwurfsbalken (`.draft-bar`) entfernen
- [ ] `<meta name="robots" content="noindex, nofollow">` entfernen
- [ ] Rechtstexte prüfen lassen (Anwalt oder Generator, z. B. eRecht24)

## Umzug nach WordPress

- Formular: Der Entwurf sendet über **FormSubmit** (`formsubmit.co/ajax/deichbrise_nib@yahoo.com`). Bei der allerersten Anfrage schickt FormSubmit eine Bestätigungs-Mail an das Postfach, die **einmal angeklickt** werden muss. Erst danach kommen Anfragen an. Schlägt der Versand fehl, bekommt der Besucher einen Mail-Link und den Text zum Kopieren.
- Formular in WordPress: In WordPress durch ein Formular-Plugin ersetzen (z. B. Contact Form 7) mit denselben Feldern, Empfänger `deichbrise_nib@yahoo.com`.
- Datenschutz: Hoster und Plugin in Abschnitt 3 und 5 eintragen, GitHub-Hinweis löschen.

## Belegungskalender (iCal-Sync)

Eine GitHub Action ruft alle 3 Stunden den iCal-Link ab und schreibt die belegten Zeiträume nach `data/belegung.json`. Die Seite zeigt sie im Kalender an, belegte Tage lassen sich nicht auswählen. Gespeichert werden nur Datumsbereiche, keine Gästenamen.

**Einrichtung (einmalig):**
1. Repo → Settings → Secrets and variables → Actions → **New repository secret**
2. Name: `ICAL_URLS` · Wert: der iCal-Link (mehrere Kalender: ein Link pro Zeile, z. B. Booking.com und Holidu)
3. Repo → Actions → „Belegungskalender synchronisieren“ → **Run workflow** (erster Abgleich sofort)

Blöcke über 60 Tage werden als „Kalender geschlossen“ gewertet und ignoriert (änderbar über `MAX_BLOCK_DAYS` in `scripts/ical_to_json.py`).

Der Link gehört **nicht** in den Code, weil das Repo öffentlich ist.

**WordPress:** Dort z. B. das Plugin „WP Booking Calendar“ oder „ICS Calendar“ mit demselben iCal-Link nutzen.

## Barrierefreiheit

Ziel: WCAG 2.1 Stufe AA. Umgesetzt u. a.: Sprunglinks, Landmarken, Alternativtexte, Kontraste ≥ 4,5:1, sichtbarer Tastaturfokus, Kalender mit Pfeiltasten und Screenreader-Ansage, Fehlermeldungen mit Feldern verknüpft, Live-Meldungen, Vollbild-Galerie als `<dialog>` mit Tastatursteuerung, reduzierte Bewegung. Prüfung mit axe-core.
