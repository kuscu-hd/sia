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

  // ---- Header-Schatten beim Scrollen ----
  const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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
