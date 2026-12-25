# SIA Vermögensverwaltungs GmbH – Website

Statischer One-Pager (DE / TR / EN) mit separaten Seiten für Impressum und Datenschutz.
Reines HTML/CSS/JS, keine Abhängigkeiten, kein Tracking, keine externen Skripte oder Schriften.
Läuft unverändert auf **GitHub Pages** und **Netlify**.

## Aufbau

```
src/
  site.config.json   ← zentrale Einstellungen: URL, Vorschau-Modus, Kontaktdaten, Firmendaten
  content/de|tr|en.json  ← alle Texte je Sprache
  legal/             ← (optional) geprüfte Rechtstexte als HTML, z. B. de-imprint.html, tr-privacy.html
  css/style.css      ← Gestaltung; Farben & Schriften oben in :root
  js/main.js         ← Mobilmenü, aktiver Menüpunkt
  fonts/             ← Figtree + Barlow Semi Condensed (lokal, SIL Open Font License)
  images/            ← Original-PNGs; images/web/ = optimierte WebP-Varianten
build/
  build.mjs          ← erzeugt die Website nach docs/
  images.sh          ← erzeugt WebP-Varianten (nur bei Bildtausch, benötigt cwebp + ImageMagick)
docs/                ← FERTIGE WEBSITE (generiert – nicht von Hand bearbeiten)
```

## Pflege

1. Text, Kontaktdaten oder Einstellungen in `src/` ändern.
2. `node build/build.mjs` ausführen (Node 18+).
3. Änderungen committen und pushen – `docs/` wird mit eingecheckt.

Lokal ansehen: `npm run serve` → http://localhost:8000

**Kontaktdaten eintragen:** in `src/site.config.json` unter `contact` (`phone` z. B. `+49171…`, `phoneDisplay`
z. B. `0171 …`, `whatsapp` nur Ziffern inkl. Ländervorwahl, `email`). Solange ein Feld leer ist, erscheint
in der Vorschau „[folgt]“, im Livebetrieb (`preview: false`) wird es ausgeblendet. Es entstehen nie Dummy-Links.

**Rechtstexte:** geprüfte Texte als HTML-Fragment ablegen, z. B. `src/legal/de-imprint.html`,
`src/legal/de-privacy.html`, `src/legal/tr-imprint.html` … – sie ersetzen automatisch den Platzhalter.

**Bilder tauschen:** PNG in `src/images/` ersetzen (Dateinamen siehe `build/images.sh`), `npm run images`, dann Build.

**Farben / Logo:** Farben in `src/css/style.css` (`:root`). Die Wortmarke „SIA“ mit Raute ist ein Platzhalter
bis zur Logo-Freigabe (`.brand` im Header/Footer in `build/build.mjs`). Favicon folgt nach Logo-Freigabe.

## Hosting

**GitHub Pages (Vorschau):** Repository → Settings → Pages → Source „Deploy from a branch“ → Branch `main`, Ordner `/docs`.
URL: https://kuscu-hd.github.io/sia/

**Netlify (später):** Repository verbinden – `netlify.toml` ist vorbereitet (Build `node build/build.mjs`, Publish `docs`).
Für den Livegang im Netlify-Dashboard die Umgebungsvariablen setzen:

| Variable | Wert |
|---|---|
| `SITE_URL` | `https://sia-bremen.de/` (Domain noch nicht bestätigt) |
| `INDEXABLE` | `true` |
| `PREVIEW` | `false` |

Netlify liest zusätzlich `docs/_headers` (Sicherheits-Header, Caching, in der Vorschau `X-Robots-Tag: noindex`).

## SEO / GEO

- Eigene URL je Sprache (`/`, `/tr/`, `/en/`) mit `lang`, `hreflang` + `x-default`, Canonical, Open Graph
- Strukturierte Daten (schema.org `Organization`, `WebSite`, `WebPage`) als JSON-LD
- `sitemap.xml`, `robots.txt`, `llms.txt` (Zusammenfassung für KI-Suchsysteme)
- Responsive WebP-Bilder mit `srcset`, Hero priorisiert, übrige Bilder lazy, feste Seitenverhältnisse
- Vorschau-Modus: `noindex` – erst mit `INDEXABLE=true` wird die Seite für Suchmaschinen freigegeben

## Wichtig – gesperrte Inhalte

Der Projektbereich (Kalmsweg) und die Dateien aus `projekt_nur_intern/` gehören **nicht** in dieses Repository,
solange keine ausdrückliche Kundenfreigabe vorliegt. Der Briefing-Ordner ist per `.gitignore` ausgeschlossen.
Die englische Fassung ist eine Übersetzung und noch nicht von SIA freigegeben.
