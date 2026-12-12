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
| `img/` | Fotos hier ablegen: `foto-01.jpg` bis `foto-09.jpg` |

## Fotos einfügen

Dateien als `img/foto-01.jpg`, `img/foto-02.jpg` … hochladen. `foto-01.jpg` ist das Hero- und Galeriebild. Reihenfolge und Beschriftung stehen oben in `assets/app.js` (Liste `PHOTOS`). Weitere Fotos einfach dort ergänzen. Fehlende Dateien zeigen automatisch einen Platzhalter.

## Offene Punkte

Alle offenen Angaben sind auf der Seite **gelb markiert** (`class="ph"`). Vor dem Livegang:

- [ ] Alle gelben Platzhalter ersetzen
- [ ] Gelben Entwurfsbalken (`.draft-bar`) entfernen
- [ ] `<meta name="robots" content="noindex, nofollow">` entfernen
- [ ] Holidu-Vertrag auf Direktbuchung und Preisvorteil prüfen
- [ ] Rechtstexte prüfen lassen (Anwalt oder Generator, z. B. eRecht24)

## Umzug nach WordPress

- Formular: Der Entwurf öffnet per `mailto:` das Mailprogramm des Besuchers. In WordPress durch ein Formular-Plugin ersetzen (z. B. Contact Form 7) mit denselben Feldern, Empfänger `deichbrise_nib@yahoo.com`.
- Datenschutz: Hoster und Plugin in Abschnitt 3 und 5 eintragen, GitHub-Hinweis löschen.
