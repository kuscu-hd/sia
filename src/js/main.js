/* SIA – kleines Skript ohne Abhängigkeiten: Mobilmenü, aktiver Menüpunkt, Header-Schatten. */
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const mq = window.matchMedia("(max-width: 900px)");

  // ---- Mobilmenü ----
  const setOpen = (open) => {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    const label = open ? toggle.dataset.close : toggle.dataset.open;
    toggle.querySelector(".visually-hidden").textContent = label;
    nav.classList.toggle("is-open", open);
  };
  if (toggle && nav) {
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a") && mq.matches) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
    document.addEventListener("click", (e) => {
      if (mq.matches && toggle.getAttribute("aria-expanded") === "true" && !header.contains(e.target)) setOpen(false);
    });
    mq.addEventListener("change", () => setOpen(false));
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Überschriften in Wörter zerlegen (Text bleibt für Screenreader/SEO identisch) ----
  document.querySelectorAll("[data-split]").forEach((el) => {
    if (reduce) return;
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "";
    words.forEach((w, i) => {
      const outer = document.createElement("span");
      outer.className = "split-word";
      outer.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.textContent = w;
      inner.style.setProperty("--d", `${i * 0.08}s`);
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
    el.classList.add("is-ready");
  });

  // ---- Gestaffelte Verzögerung in Gruppen ----
  document.querySelectorAll("[data-reveal-group]").forEach((g) =>
    [...g.querySelectorAll("[data-reveal]")].forEach((el, i) => el.style.setProperty("--d", `${i * 0.12}s`))
  );

  // ---- Einblenden beim Scrollen ----
  const targets = document.querySelectorAll("[data-reveal], [data-split]");
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-in", "is-done"));
  } else {
    const revealIO = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          el.classList.add("is-in");
          revealIO.unobserve(el);
          const delay = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
          setTimeout(() => el.classList.add("is-done"), (delay + 1) * 1000);
        }),
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );
    targets.forEach((el) => revealIO.observe(el));
  }

  // ---- Scroll-Effekte: Header, Parallax, Schriftzug, Fortschritt ----
  const heroImg = document.querySelector(".hero__img");
  const heroEl = document.querySelector(".hero");
  const decos = [...document.querySelectorAll("[data-drift]")];
  const toTop = document.querySelector(".to-top");
  const CIRC = 150.8;
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    if (header) {
      header.classList.toggle("is-scrolled", y > 8);
      const menuOpen = toggle && toggle.getAttribute("aria-expanded") === "true";
      header.classList.toggle("is-hidden", !menuOpen && y > 400 && y > lastY + 2);
      if (y < lastY - 2 || y <= 400) header.classList.remove("is-hidden");
    }
    lastY = y;
    if (!reduce) {
      if (heroImg && heroEl && y < heroEl.offsetHeight + 200 && !mq.matches) {
        heroImg.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(1.08)`;
      }
      decos.forEach((d) => {
        const r = d.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const dir = parseFloat(d.dataset.drift || "1") || 1;
        d.style.setProperty("--drift", `${(vh - r.top) * 0.12 * dir}px`);
      });
    }
    if (toTop) {
      const max = document.documentElement.scrollHeight - vh;
      const p = max > 0 ? Math.min(1, y / max) : 0;
      toTop.style.setProperty("--progress", String(CIRC * (1 - p)));
      toTop.classList.toggle("is-visible", y > vh * 0.6);
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  // ---- Aktiver Menüpunkt (nur Startseite) ----
  const links = [...document.querySelectorAll('.site-nav__list a[href^="#"]')];
  const sections = links.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const setActive = (id) =>
    links.forEach((a) => (a.dataset.nav === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => io.observe(s));
});
