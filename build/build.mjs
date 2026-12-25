#!/usr/bin/env node
// SIA – statischer Seitengenerator (ohne Abhängigkeiten).
// Liest src/site.config.json + src/content/*.json und schreibt die fertige Website nach docs/.
// docs/ ist der Veröffentlichungsordner für GitHub Pages (main → /docs) und Netlify (publish = "docs").
//
// Umgebungsvariablen (optional, z. B. auf Netlify):
//   SITE_URL=https://sia-bremen.de/   überschreibt siteUrl
//   INDEXABLE=true                    erlaubt Suchmaschinen-Indexierung
//   PREVIEW=false                     blendet Vorschau-Banner und [folgt]-Markierungen aus

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "docs");

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));
const config = readJSON(join(SRC, "site.config.json"));
const env = process.env;
const bool = (v, d) => (v === undefined || v === "" ? d : v === "true" || v === "1");

const SITE_URL = (env.SITE_URL || config.siteUrl).replace(/\/?$/, "/");
const INDEXABLE = bool(env.INDEXABLE, config.indexable);
const PREVIEW = bool(env.PREVIEW, config.preview);
const LANGS = config.languages.map((l) => readJSON(join(SRC, "content", `${l}.json`)));
const DEFAULT = LANGS.find((l) => l.lang === config.defaultLanguage);
const { company: CO, contact: CT } = config;
const YEAR = new Date().getFullYear();

// ---------- Hilfsfunktionen ----------
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rel = (depth) => (depth === 0 ? "./" : "../".repeat(depth));
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);
const write = (path, content) => {
  const full = join(OUT, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};
const homeUrl = (L) => SITE_URL + L.path;
const legalUrl = (L, key) => `${SITE_URL}${L.path}${L.legal[key].slug}/`;

const ICON_ARROW = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>`;
const ICON = {
  phone: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  whatsapp: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 8.5c0 3 2.5 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  email: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 6 9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  pin: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
};

const pending = (L, label) =>
  PREVIEW ? `<span class="pending">${esc(label)}: ${esc(L.ui.pending)}</span>` : "";

// Kontaktaktionen: nur echte Links, wenn Werte gesetzt sind – sonst [folgt] (nur Vorschau).
function contactActions(L, { subject, variant = "light" } = {}) {
  const items = [];
  if (CT.email) {
    const q = subject ? `?subject=${encodeURIComponent(subject)}` : "";
    items.push(`<a class="btn btn--${variant}" href="mailto:${esc(CT.email)}${q}">${ICON.email}<span>${esc(L.ui.email)}</span></a>`);
  } else items.push(pending(L, L.ui.email));
  if (CT.whatsapp) {
    const t = subject ? `?text=${encodeURIComponent(subject)}` : "";
    items.push(`<a class="btn btn--${variant}-outline" href="https://wa.me/${esc(CT.whatsapp)}${t}" rel="noopener" target="_blank">${ICON.whatsapp}<span>${esc(L.ui.whatsapp)}</span></a>`);
  } else items.push(pending(L, L.ui.whatsapp));
  const out = items.filter(Boolean).join("");
  return out ? `<div class="actions">${out}</div>` : "";
}

function contactList(L) {
  const rows = [];
  rows.push(`<li>${ICON.pin}<span>${esc(CO.street)}, ${esc(CO.postalCode)} ${esc(CO.city)}</span></li>`);
  if (CT.phone) rows.push(`<li>${ICON.phone}<a href="tel:${esc(CT.phone)}">${esc(CT.phoneDisplay || CT.phone)}</a></li>`);
  else if (PREVIEW) rows.push(`<li>${ICON.phone}${pending(L, `${L.ui.phone} / ${L.ui.whatsapp}`)}</li>`);
  if (CT.whatsapp) rows.push(`<li>${ICON.whatsapp}<a href="https://wa.me/${esc(CT.whatsapp)}" rel="noopener" target="_blank">${esc(L.ui.whatsapp)}</a></li>`);
  if (CT.email) rows.push(`<li>${ICON.email}<a href="mailto:${esc(CT.email)}">${esc(CT.email)}</a></li>`);
  else if (PREVIEW) rows.push(`<li>${ICON.email}${pending(L, L.ui.email)}</li>`);
  return `<ul class="contact-list">${rows.join("")}</ul>`;
}

const picture = ({ name, alt, sizes, eager = false, cls = "" }) => (r) => {
  const set = [640, 960, 1280, 1672].map((w) => `${r}assets/img/${name}-${w}.webp ${w}w`).join(", ");
  return `<img class="${cls}" src="${r}assets/img/${name}-1280.webp" srcset="${set}" sizes="${sizes}" width="1672" height="941" alt="${esc(alt)}" ${
    eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'
  }>`;
};

// ---------- Assets (mit Fingerprint gegen Cache-Probleme) ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const css = readFileSync(join(SRC, "fonts", "fonts.css"), "utf8") + "\n" + readFileSync(join(SRC, "css", "style.css"), "utf8");
const js = readFileSync(join(SRC, "js", "main.js"), "utf8");
const CSS_FILE = `assets/css/style.${hash(css)}.css`;
const JS_FILE = `assets/js/main.${hash(js)}.js`;
write(CSS_FILE, css);
write(JS_FILE, js);
cpSync(join(SRC, "fonts"), join(OUT, "assets/fonts"), { recursive: true, filter: (p) => !p.endsWith(".css") });
cpSync(join(SRC, "images", "web"), join(OUT, "assets/img"), { recursive: true });
write(".nojekyll", "");

// ---------- Layout-Bausteine ----------
function head(L, { title, description, url, alternates, depth, ogType = "website", jsonld = "" }) {
  const r = rel(depth);
  const robots = INDEXABLE ? "index, follow, max-image-preview:large" : "noindex, nofollow";
  const alt = alternates
    .map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${a.url}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${alternates.find((a) => a.lang === DEFAULT.lang).url}">`)
    .join("\n  ");
  const ogAlt = LANGS.filter((x) => x !== L).map((x) => `<meta property="og:locale:alternate" content="${x.locale}">`).join("\n  ");
  return `<!DOCTYPE html>
<html lang="${L.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${url}">
  ${alt}
  <meta name="theme-color" content="#292B29">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${esc(CO.legalName)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="${L.locale}">
  ${ogAlt}
  <meta property="og:image" content="${SITE_URL}assets/img/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(L.hero.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preload" href="${r}assets/fonts/barlow-semi-condensed-700-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${r}assets/fonts/figtree-var-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${r}${CSS_FILE}">
  <script src="${r}${JS_FILE}"></script>
  ${jsonld}
</head>`;
}

function header(L, { depth, onHome, langLinks }) {
  const r = rel(depth);
  const base = onHome ? "" : `${r}${L.path}`;
  const link = (id, label) => `<li><a href="${base}#${id}" data-nav="${id}">${esc(label)}</a></li>`;
  const navItems = [
    link("start", L.nav.start),
    link("unternehmen", L.nav.company),
    config.showProjects ? link("projekte", L.nav.projects) : "",
    link("kontakt", L.nav.contact),
  ].join("");
  const langs = langLinks
    .map((x) =>
      x.lang === L.lang
        ? `<li><a href="${x.href}" hreflang="${x.lang}" lang="${x.lang}" aria-current="true" title="${esc(x.name)}">${x.label}</a></li>`
        : `<li><a href="${x.href}" hreflang="${x.lang}" lang="${x.lang}" title="${esc(x.name)}">${x.label}</a></li>`
    )
    .join("");
  const banner = PREVIEW ? `<div class="preview-bar" role="note">${esc(L.ui.preview)}${L.approved ? "" : " · EN: Übersetzung nicht freigegeben"}</div>` : "";
  return `<body>
${banner}
<a class="skip-link" href="#main">${esc(L.ui.skip)}</a>
<header class="site-header" id="top">
  <div class="container site-header__inner">
    <a class="brand" href="${onHome ? "#start" : r + L.path}" aria-label="${esc(CO.legalName)} – ${esc(L.nav.start)}">
      <span class="brand__mark" aria-hidden="true"></span><span class="brand__word">${esc(CO.name)}</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${esc(L.ui.menuOpen)}" data-close="${esc(L.ui.menuClose)}">
      <span class="nav-toggle__bars" aria-hidden="true"></span><span class="visually-hidden">${esc(L.ui.menuOpen)}</span>
    </button>
    <div class="site-nav" id="site-nav">
      <nav aria-label="${esc(L.ui.mainNav)}"><ul class="site-nav__list">${navItems}</ul></nav>
      <nav aria-label="${esc(L.ui.langNav)}"><ul class="lang-switch">${langs}</ul></nav>
    </div>
  </div>
</header>`;
}

function footer(L, { depth, langLinks }) {
  const r = rel(depth);
  return `<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <span class="brand brand--light"><span class="brand__mark" aria-hidden="true"></span><span class="brand__word">${esc(CO.name)}</span></span>
      <p>${esc(CO.legalName)}<br>${esc(CO.street)}, ${esc(CO.postalCode)} ${esc(CO.city)}</p>
    </div>
    <nav aria-label="${esc(L.ui.footerNav)}">
      <ul class="site-footer__links">
        <li><a href="${r}${L.path}${L.legal.imprint.slug}/">${esc(L.legal.imprint.title)}</a></li>
        <li><a href="${r}${L.path}${L.legal.privacy.slug}/">${esc(L.legal.privacy.title)}</a></li>
      </ul>
    </nav>
    <ul class="site-footer__langs">${langLinks.map((x) => `<li><a href="${x.href}" hreflang="${x.lang}" lang="${x.lang}"${x.lang === L.lang ? ' aria-current="true"' : ""}>${x.label}</a></li>`).join("")}</ul>
  </div>
  <div class="container site-footer__bottom"><p>© ${YEAR} ${esc(CO.legalName)}</p></div>
</footer>
<a class="to-top" href="#top" aria-label="${esc(L.ui.toTop)}">
  <svg class="to-top__ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><circle class="to-top__progress" cx="26" cy="26" r="24"/></svg>
  <svg class="to-top__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>
</a>
</body>
</html>
`;
}

// ---------- Strukturierte Daten (SEO/GEO) ----------
function jsonLd(L) {
  const org = {
    "@type": "Organization",
    "@id": `${SITE_URL}#organization`,
    name: CO.legalName,
    alternateName: CO.name,
    url: SITE_URL,
    description: L.company.text,
    address: {
      "@type": "PostalAddress",
      streetAddress: CO.street,
      postalCode: CO.postalCode,
      addressLocality: CO.city,
      addressCountry: CO.country,
    },
    areaServed: { "@type": "City", name: "Bremen" },
    knowsAbout: L.services.items.map((s) => s.title),
    employee: CO.managingDirectors.map((n) => ({ "@type": "Person", name: n, jobTitle: L.people.jobTitle })),
  };
  if (CT.phone) org.telephone = CT.phone;
  if (CT.email) org.email = CT.email;
  const graph = [
    org,
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#website`,
      url: SITE_URL,
      name: CO.legalName,
      publisher: { "@id": `${SITE_URL}#organization` },
      inLanguage: LANGS.map((x) => x.lang),
    },
    {
      "@type": "WebPage",
      "@id": `${homeUrl(L)}#webpage`,
      url: homeUrl(L),
      name: L.meta.title,
      description: L.meta.description,
      inLanguage: L.lang,
      isPartOf: { "@id": `${SITE_URL}#website` },
      about: { "@id": `${SITE_URL}#organization` },
      primaryImageOfPage: `${SITE_URL}assets/img/hero-1672.webp`,
    },
  ];
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>`;
}

// ---------- Startseite je Sprache ----------
function homePage(L) {
  const depth = L.path ? 1 : 0;
  const r = rel(depth);
  const langLinks = LANGS.map((x) => ({ ...x, href: `${r}${x.path}` || "./" }));
  const alternates = LANGS.map((x) => ({ lang: x.lang, url: homeUrl(x) }));
  const pad = (i) => String(i + 1).padStart(2, "0");

  const hero = picture({ name: "hero", alt: L.hero.alt, sizes: "100vw", eager: true, cls: "hero__img" })(r);
  const cards = L.services.items
    .map((s, i) => {
      const img = picture({ name: s.image, alt: s.alt, sizes: "(min-width: 1000px) 384px, (min-width: 700px) 50vw, 100vw" })(r);
      return `<li class="service-card" data-reveal>
          <figure class="service-card__media" data-curtain>${img}<figcaption class="img-note">${esc(L.services.note)}</figcaption></figure>
          <div class="service-card__body">
            <span class="service-card__num" aria-hidden="true">${pad(i)}.</span>
            <h3 class="service-card__title">${esc(s.title)}</h3>
            <p>${esc(s.text)}</p>
          </div>
        </li>`;
    })
    .join("\n        ");

  const ask = (id, data, i) => `<article class="ask-card" data-reveal id="${id}" aria-labelledby="${id}-title">
          <span class="ask-card__num" aria-hidden="true">${pad(i)}.</span>
          <h3 class="ask-card__title" id="${id}-title">${esc(data.title)}</h3>
          <p>${esc(data.text)}</p>
          ${contactActions(L, { subject: data.title })}
        </article>`;

  const body = `<main id="main">
  <section class="hero" id="start" aria-labelledby="hero-title">
    <div class="hero__media">${hero}</div>
    <div class="container hero__inner">
      <div class="hero__content">
        <h1 class="hero__title anim-up anim-d1" id="hero-title">${esc(L.hero.title)}</h1>
        <p class="hero__text anim-up anim-d2">${esc(L.hero.text)}</p>
        <div class="actions actions--hero anim-up anim-d3">
          <a class="btn btn--primary" href="#immobilie-anbieten"><span>${esc(L.hero.ctaSell)}</span>${ICON_ARROW}</a>
          <a class="btn btn--ghost" href="#gewerbeflaeche-anfragen"><span>${esc(L.hero.ctaRent)}</span>${ICON_ARROW}</a>
        </div>
      </div>
    </div>
    <p class="hero__note img-note anim-fade anim-d4">${esc(L.hero.note)}</p>
    <a class="hero__scroll anim-fade anim-d4" href="#unternehmen" aria-label="${esc(L.nav.company)}"><span></span></a>
  </section>

  <section class="section section--lines" id="unternehmen" aria-labelledby="unternehmen-title">
    <span class="section-deco" aria-hidden="true" data-drift>${esc(L.company.title)}</span>
    <div class="container">
      <div class="split">
        <h2 class="section-title" id="unternehmen-title" data-split>${esc(L.company.title)}</h2>
        <p class="lead" data-reveal>${esc(L.company.text)}</p>
      </div>
      <div class="services">
        <h2 class="section-title section-title--sm" data-split>${esc(L.services.title)}</h2>
        <ul class="service-grid" role="list" data-reveal-group>
        ${cards}
        </ul>
      </div>
    </div>
  </section>

  <section class="section section--off section--lines" aria-labelledby="people-title">
    <span class="section-deco section-deco--right" aria-hidden="true" data-drift="-1">SIA</span>
    <div class="container">
      <div class="split">
        <h2 class="section-title" id="people-title" data-split>${esc(L.people.title)}</h2>
        <p class="lead" data-reveal>${esc(L.people.text)}</p>
      </div>
    </div>
  </section>

  <section class="section section--off section--contact" id="kontakt" aria-labelledby="kontakt-title">
    <span class="section-deco" aria-hidden="true" data-drift>${esc(L.contact.title)}</span>
    <div class="container">
      <h2 class="section-title" id="kontakt-title" data-split>${esc(L.contact.title)}</h2>
      <div class="ask-grid" data-reveal-group>
        ${ask("immobilie-anbieten", L.contact.sell, 0)}
        ${ask("gewerbeflaeche-anfragen", L.contact.rent, 1)}
      </div>
      <div class="contact-block" data-reveal>
        <div>
          <h3 class="contact-block__title">${esc(L.contact.general.title)}</h3>
          <p class="contact-block__name">${esc(CO.legalName)}</p>
        </div>
        ${contactList(L)}
      </div>
    </div>
  </section>
</main>`;

  const html =
    head(L, { title: L.meta.title, description: L.meta.description, url: homeUrl(L), alternates, depth, jsonld: jsonLd(L) }) +
    "\n" + header(L, { depth, onHome: true, langLinks }) + "\n" + body + "\n" + footer(L, { depth, langLinks });
  write(`${L.path}index.html`, html);
}

// ---------- Rechtsseiten (Platzhalter bis geprüfte Texte vorliegen) ----------
function legalPage(L, key) {
  const depth = (L.path ? 1 : 0) + 1;
  const r = rel(depth);
  const page = L.legal[key];
  const langLinks = LANGS.map((x) => ({ ...x, href: `${r}${x.path}${x.legal[key].slug}/` }));
  const alternates = LANGS.map((x) => ({ lang: x.lang, url: legalUrl(x, key) }));
  const textFile = join(SRC, "legal", `${L.lang}-${key}.html`);
  const content = existsSync(textFile)
    ? readFileSync(textFile, "utf8")
    : `<p class="pending pending--block">${esc(L.legal.placeholder)}</p>`;
  const body = `<main id="main" class="legal">
  <div class="container legal__inner">
    <p><a class="back-link" href="${r}${L.path}">← ${esc(L.ui.back)}</a></p>
    <h1 class="section-title">${esc(page.title)}</h1>
    <div class="legal__content">${content}</div>
  </div>
</main>`;
  const title = `${page.title} – ${CO.legalName}`;
  write(
    `${L.path}${page.slug}/index.html`,
    head(L, { title, description: `${page.title} – ${CO.legalName}, ${CO.city}`, url: legalUrl(L, key), alternates, depth }) +
      "\n" + header(L, { depth, onHome: false, langLinks }) + "\n" + body + "\n" + footer(L, { depth, langLinks })
  );
}

// ---------- 404 (absolute Pfade, da von beliebiger URL aus ausgeliefert) ----------
function notFound() {
  const L = DEFAULT;
  const links = LANGS.map((x) => `<li><a href="${homeUrl(x)}" hreflang="${x.lang}" lang="${x.lang}">${esc(x.ui.back)} (${x.label})</a></li>`).join("");
  write(
    "404.html",
    `<!DOCTYPE html>
<html lang="${L.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>404 – ${esc(L.ui.notFoundTitle)} – ${esc(CO.legalName)}</title>
  <meta name="robots" content="noindex">
  <link rel="stylesheet" href="${SITE_URL}${CSS_FILE}">
</head>
<body>
<main id="main" class="legal">
  <div class="container legal__inner">
    <p class="brand"><span class="brand__mark" aria-hidden="true"></span><span class="brand__word">${esc(CO.name)}</span></p>
    <h1 class="section-title">404</h1>
    <p class="lead">${esc(L.ui.notFoundTitle)} · ${esc(LANGS.find((x) => x.lang === "tr")?.ui.notFoundTitle || "")} · ${esc(LANGS.find((x) => x.lang === "en")?.ui.notFoundTitle || "")}</p>
    <ul class="link-list">${links}</ul>
  </div>
</main>
</body>
</html>
`
  );
}

// ---------- SEO/GEO-Dateien ----------
function seoFiles() {
  const urls = [];
  const alt = (fn) => LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x.lang}" href="${fn(x)}"/>`).join("\n") +
    `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${fn(DEFAULT)}"/>`;
  for (const L of LANGS) urls.push(`  <url>\n    <loc>${homeUrl(L)}</loc>\n${alt(homeUrl)}\n  </url>`);
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`
  );
  // Vorschau: Indexierung wird über <meta name="robots" content="noindex"> (+ X-Robots-Tag auf Netlify) verhindert.
  // robots.txt sperrt bewusst NICHT, damit Crawler das noindex überhaupt lesen können.
  write("robots.txt", `User-agent: *\nAllow: /\n${INDEXABLE ? `\nSitemap: ${SITE_URL}sitemap.xml\n` : ""}`);

  // llms.txt – kompakte, faktenbasierte Zusammenfassung für KI-Suchsysteme (GEO).
  const de = LANGS.find((x) => x.lang === "de");
  const llm = [
    `# ${CO.legalName}`,
    "",
    `> ${de.hero.text} ${de.company.text}`,
    "",
    "## Was wir machen",
    ...de.services.items.map((s) => `- ${s.title}: ${s.text}`),
    "",
    "## Geschäftsführung",
    de.people.text,
    "",
    "## Kontakt",
    `${CO.legalName}, ${CO.street}, ${CO.postalCode} ${CO.city}`,
    CT.phone ? `Telefon: ${CT.phone}` : "",
    CT.email ? `E-Mail: ${CT.email}` : "",
    "",
    "## Seiten",
    ...LANGS.map((x) => `- [${x.name}](${homeUrl(x)})`),
    "",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === ""));
  write("llms.txt", llm.join("\n"));

  // Netlify-Header (GitHub Pages ignoriert diese Datei).
  write(
    "_headers",
    `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'
${INDEXABLE ? "" : "  X-Robots-Tag: noindex, nofollow\n"}
/assets/css/*
  Cache-Control: public, max-age=31536000, immutable
/assets/js/*
  Cache-Control: public, max-age=31536000, immutable
/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/assets/img/*
  Cache-Control: public, max-age=604800
`
  );
}

// ---------- Ausführen ----------
for (const L of LANGS) {
  homePage(L);
  legalPage(L, "imprint");
  legalPage(L, "privacy");
}
notFound();
seoFiles();

console.log(`✓ Build fertig → docs/  (siteUrl=${SITE_URL}, indexable=${INDEXABLE}, preview=${PREVIEW}, Sprachen=${LANGS.map((l) => l.lang).join("/")})`);
