/* Épico — WhatsApp con mensajes por origen, QR en escritorio, UTM y eventos de analítica. */
(() => {
  const cfg = window.EPICO || {};
  const phone = cfg.whatsapp;
  const msgs = cfg.mensajes || {};
  window.dataLayer = window.dataLayer || [];
  const track = (event, params = {}) => {
    window.dataLayer.push({ event, ...params });
    if (typeof window.gtag === "function") window.gtag("event", event, params);
    if (typeof window.fbq === "function" && event === "whatsapp_click") window.fbq("track", "Contact", params);
  };

  /* UTM: se guardan en la sesión para saber desde dónde llega cada consulta */
  const qs = new URLSearchParams(location.search);
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];
  let utm = {};
  try { utm = JSON.parse(sessionStorage.getItem("epico_utm") || "{}"); } catch (e) {}
  utmKeys.forEach((k) => { if (qs.get(k)) utm[k] = qs.get(k); });
  if (!utm.utm_source && document.referrer && !document.referrer.includes(location.host)) {
    try { utm.referrer = new URL(document.referrer).hostname; } catch (e) {}
  }
  try { sessionStorage.setItem("epico_utm", JSON.stringify(utm)); } catch (e) {}
  const refTag = () => {
    const src = utm.utm_source || (utm.gclid && "google-ads") || (utm.fbclid && "meta") || utm.referrer;
    return src ? ` [ref: ${src}${utm.utm_campaign ? " / " + utm.utm_campaign : ""}]` : "";
  };

  /* Sección visible actual (para el botón flotante) */
  let currentSection = "inicio";
  const sections = document.querySelectorAll("[data-section]");
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) currentSection = e.target.dataset.section; }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => so.observe(s));
  }

  const buildMessage = (el) => {
    const origen = el.dataset.wa;
    let t = msgs[origen] || msgs.hero || "Hola Épico";
    t = t.replace("{servicio}", el.dataset.servicio || "")
         .replace("{caso}", el.dataset.caso || "")
         .replace("{seccion}", ({ faq: "preguntas frecuentes", proceso: "cómo trabajamos" })[currentSection] || currentSection);
    return t + refTag();
  };

  const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia("(pointer: coarse)").matches;
  const dialog = document.getElementById("qr");
  const qrBox = document.getElementById("qr-code");
  const qrWeb = document.getElementById("qr-web");

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-wa]");
    if (!el || !phone) return;
    const text = buildMessage(el);
    const mobileUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    track("whatsapp_click", {
      wa_origin: el.dataset.wa,
      wa_service: el.dataset.servicio || undefined,
      wa_case: el.dataset.caso || undefined,
      wa_section: currentSection,
      utm_source: utm.utm_source,
    });

    if (isMobile() || !dialog || typeof dialog.showModal !== "function") {
      el.href = mobileUrl; // deja seguir el enlace normalmente
      return;
    }
    // Escritorio: WhatsApp Web + QR para seguir en el celular
    ev.preventDefault();
    qrWeb.href = `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
    qrBox.innerHTML = "";
    if (window.qrcode) {
      const q = window.qrcode(0, "M");
      q.addData(mobileUrl);
      q.make();
      qrBox.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } else {
      qrBox.textContent = "Abrí WhatsApp Web con el botón de abajo.";
    }
    dialog.showModal();
  });
  document.querySelectorAll("[data-partner]").forEach((l) => l.addEventListener("click", () => track("partner_click", { partner: l.dataset.partner })));
  qrWeb && qrWeb.addEventListener("click", () => track("whatsapp_web_open"));
  dialog && dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

  /* Eventos: clic en servicio, vista de caso de éxito, profundidad de scroll */
  document.querySelectorAll(".svc").forEach((s) =>
    s.addEventListener("click", () => track("service_click", { service: s.querySelector(".svc__name").textContent }))
  );
  if ("IntersectionObserver" in window) {
    const seen = new Set();
    const co = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && !seen.has(e.target)) {
        seen.add(e.target);
        track("case_view", { case_name: e.target.dataset.case });
      }
    }), { threshold: 0.5 });
    document.querySelectorAll("[data-case]").forEach((c) => co.observe(c));

    const ro = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); }
    }), { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((r) => ro.observe(r));
  } else {
    document.querySelectorAll(".reveal").forEach((r) => r.classList.add("is-in"));
  }

  const marks = [25, 50, 75, 100];
  const hit = new Set();
  const float = document.querySelector(".wa-float");
  const closing = document.getElementById("contacto");
  const progress = document.querySelector(".nav__progress");
  addEventListener("scroll", () => {
    const h = document.documentElement;
    const pct = ((h.scrollTop + innerHeight) / h.scrollHeight) * 100;
    if (progress) progress.style.setProperty("--p", (h.scrollTop / Math.max(1, h.scrollHeight - innerHeight)).toFixed(4));
    marks.forEach((m) => { if (pct >= m - 1 && !hit.has(m)) { hit.add(m); track("scroll_depth", { percent: m }); } });
    // Oculta el flotante cuando el CTA de cierre ya está en pantalla
    if (float && closing) {
      const r = closing.getBoundingClientRect();
      float.classList.toggle("is-hidden", r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4);
    }
  }, { passive: true });

  /* Línea de "Somos tu equipo": se dibuja al entrar en pantalla */
  const value = document.querySelector(".value");
  if (value && "IntersectionObserver" in window) {
    const vo = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { value.classList.add("is-in"); vo.disconnect(); } }), { threshold: 0.35 });
    vo.observe(value);
  } else if (value) value.classList.add("is-in");

  /* Servicios: en escritorio siempre abiertos; en celular, acordeón con el primero abierto */
  const groups = [...document.querySelectorAll(".group")];
  const desk = matchMedia("(min-width: 1000px)");
  const setGroups = () => groups.forEach((g, i) => { g.open = desk.matches || i === 0; });
  setGroups();
  desk.addEventListener ? desk.addEventListener("change", setGroups) : desk.addListener(setGroups);
  groups.forEach((g) => g.querySelector("summary").addEventListener("click", (e) => { if (desk.matches) e.preventDefault(); }));
})();
