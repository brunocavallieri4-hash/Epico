/* ÉPICO — WhatsApp por origen, QR en escritorio, UTM, analítica e interacciones de la página. */
(() => {
  const cfg = window.EPICO || {};
  const phone = cfg.whatsapp;
  const msgs = cfg.mensajes || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;
  window.dataLayer = window.dataLayer || [];
  const track = (event, params = {}) => {
    window.dataLayer.push({ event, ...params });
    if (typeof window.gtag === "function") window.gtag("event", event, params);
    if (typeof window.fbq === "function" && event === "whatsapp_click") window.fbq("track", "Contact", params);
  };

  /* ---------- UTM: se guardan en la sesión para saber de dónde llega cada consulta ---------- */
  const qs = new URLSearchParams(location.search);
  let utm = {};
  try { utm = JSON.parse(sessionStorage.getItem("epico_utm") || "{}"); } catch (e) {}
  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"].forEach((k) => { if (qs.get(k)) utm[k] = qs.get(k); });
  if (!utm.utm_source && document.referrer && !document.referrer.includes(location.host)) {
    try { utm.referrer = new URL(document.referrer).hostname; } catch (e) {}
  }
  try { sessionStorage.setItem("epico_utm", JSON.stringify(utm)); } catch (e) {}
  const refTag = () => {
    const src = utm.utm_source || (utm.gclid && "google-ads") || (utm.fbclid && "meta") || utm.referrer;
    return src ? ` [ref: ${src}${utm.utm_campaign ? " / " + utm.utm_campaign : ""}]` : "";
  };

  /* ---------- Sección visible (para el botón flotante y el menú) ---------- */
  const nombres = { inicio: "inicio", nosotros: "quiénes somos", socios: "socios", diferencial: "nuestro diferencial", metodo: "el Método ÉPICO", servicios: "servicios", casos: "casos", frase: "inicio", faq: "preguntas frecuentes", contacto: "contacto" };
  let currentSection = "inicio";
  const sections = [...document.querySelectorAll("[data-section]")];

  /* ---------- WhatsApp ---------- */
  const buildMessage = (el) => {
    let t = msgs[el.dataset.wa] || msgs.hero || "Hola ÉPICO";
    t = t.replace("{servicio}", el.dataset.servicio || "")
      .replace("{caso}", el.dataset.caso || "")
      .replace("{socio}", el.dataset.socio || "")
      .replace("{seccion}", nombres[currentSection] || currentSection);
    return t + refTag();
  };
  const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia("(pointer: coarse)").matches;
  const dialog = document.getElementById("qr");
  const qrBox = document.getElementById("qr-code");
  const qrWeb = document.getElementById("qr-web");

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-wa]");
    if (!el || !phone) return;
    const tel = el.dataset.tel ? el.dataset.tel.replace(/\D/g, "") : phone;
    const text = buildMessage(el);
    const mobileUrl = `https://wa.me/${tel}?text=${encodeURIComponent(text)}`;
    track("whatsapp_click", { wa_origin: el.dataset.wa, wa_service: el.dataset.servicio, wa_case: el.dataset.caso, wa_partner: el.dataset.socio, wa_section: currentSection, utm_source: utm.utm_source });
    if (isMobile() || !dialog || typeof dialog.showModal !== "function") { el.href = mobileUrl; return; }
    ev.preventDefault();
    qrWeb.href = `https://web.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(text)}`;
    qrBox.innerHTML = "";
    if (window.qrcode) {
      const q = window.qrcode(0, "M"); q.addData(mobileUrl); q.make();
      qrBox.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } else qrBox.textContent = "Abrí WhatsApp Web con el botón de abajo.";
    dialog.showModal();
  });
  qrWeb && qrWeb.addEventListener("click", () => track("whatsapp_web_open"));
  dialog && dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  document.querySelectorAll("[data-case-link]").forEach((l) => l.addEventListener("click", () => track("case_link_click", { case_name: l.dataset.caseLink })));
  document.querySelectorAll("[data-partner]").forEach((l) => l.addEventListener("click", () => track("partner_click", { partner: l.dataset.partner })));

  /* ---------- Socios: el círculo se abre desde donde está el mouse ---------- */
  const lista = document.querySelector(".socios");
  if (lista) {
    const tip = document.querySelector(".equipo .tip");
    if (tip && !matchMedia("(hover: hover)").matches) tip.textContent = tip.dataset.touch;
    for (const c of lista.children) {
      const punto = (e) => { const r = c.getBoundingClientRect(); c.style.setProperty("--x", e.clientX - r.left + "px"); c.style.setProperty("--y", e.clientY - r.top + "px"); };
      c.addEventListener("pointerenter", (e) => { punto(e); track("partner_view", { area: c.dataset.area }); });
      c.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        punto(e);
        const on = !c.classList.contains("on");
        for (const o of lista.children) o.classList.remove("on");
        c.classList.toggle("on", on);
      });
      c.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === c) { e.preventDefault(); c.classList.toggle("on"); } });
    }
  }

  /* ---------- Diagrama de las tres miradas ---------- */
  const venn = document.querySelector(".venn");
  const marca = (k) => { for (const el of document.querySelectorAll(".venn .c,.mir")) el.classList.toggle("hl", el.dataset.k === k); };
  for (const el of document.querySelectorAll(".venn .c,.mir")) {
    el.addEventListener("pointerenter", () => marca(el.dataset.k));
    el.addEventListener("pointerleave", () => marca(null));
    el.addEventListener("focus", () => marca(el.dataset.k));
    el.addEventListener("blur", () => marca(null));
    el.addEventListener("click", () => marca(el.dataset.k));
  }

  /* ---------- Aparición al hacer scroll (solo lo que está fuera de pantalla al cargar) ---------- */
  if (hasIO && !reduce) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    const sel = ".band:not(.hero) .kick,.band:not(.hero) h2,.band:not(.hero) .lead,.top>p,.split>div,.socios,.mir,.juntos,.et,.loop,.card,.oro,.group,.ally,.cta-band,.case,.rubros,.tono>div,.faq__item,.cierre .side";
    const vh = innerHeight;
    for (const el of document.querySelectorAll(sel)) {
      if (el.getBoundingClientRect().top < vh) continue;
      const i = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = Math.min(i, 4) * 0.1 + "s";
      el.classList.add("rv"); io.observe(el);
    }
    const once = (el, fn, t = 0.35) => { if (!el) return; const o = new IntersectionObserver((es) => { if (es[0].isIntersecting) { fn(); o.disconnect(); } }, { threshold: t }); o.observe(el); };
    once(venn, () => venn.classList.add("on"));
    const cita = document.querySelector(".cita");
    once(cita, () => cita.classList.add("on"), 0.5);
    const seen = new Set();
    const co = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !seen.has(e.target)) { seen.add(e.target); track("case_view", { case_name: e.target.dataset.case }); } }), { threshold: 0.5 });
    document.querySelectorAll("[data-case]").forEach((c) => co.observe(c));
  } else {
    venn && venn.classList.add("on");
    const cita = document.querySelector(".cita");
    cita && cita.classList.add("on");
  }

  /* ---------- Áreas: en escritorio siempre abiertas; en celular, acordeón ---------- */
  const areas = [...document.querySelectorAll(".area")];
  const desk = matchMedia("(min-width: 1001px)");
  const setAreas = () => areas.forEach((a, i) => { a.open = desk.matches || i === 0; });
  setAreas();
  desk.addEventListener ? desk.addEventListener("change", setAreas) : desk.addListener(setAreas);
  areas.forEach((a) => a.querySelector("summary").addEventListener("click", (e) => {
    if (desk.matches) e.preventDefault(); else track("service_click", { area: a.id });
  }));
  document.querySelectorAll("[data-nivel]").forEach((c) => c.addEventListener("click", () => track("service_click", { nivel: c.dataset.nivel })));

  /* ---------- Scroll: barra, menú, método, sección activa, profundidad, flotante ---------- */
  const barra = document.querySelector(".barra");
  const nav = document.querySelector(".nav");
  const met = document.querySelector(".met");
  const links = [...document.querySelectorAll(".nav ul a")];
  const secs = links.map((a) => document.querySelector(a.getAttribute("href")));
  const flota = document.querySelector(".flota");
  const cierre = document.getElementById("contacto");
  const marks = [25, 50, 75, 100];
  const hit = new Set();
  let tick = false;
  const onScroll = () => {
    tick = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    const p = h > 0 ? scrollY / h : 0;
    barra && barra.style.setProperty("--p", p);
    nav && nav.classList.toggle("abajo", scrollY > 20);
    if (met) {
      const r = met.getBoundingClientRect();
      const m = Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.25)));
      met.style.setProperty("--m", m);
      [...met.children].forEach((et, i, a) => et.classList.toggle("ok", m >= (a.length > 1 ? i / (a.length - 1) : 0) - 0.02));
    }
    let act = -1;
    secs.forEach((sc, i) => { if (sc && sc.getBoundingClientRect().top < innerHeight * 0.4) act = i; });
    links.forEach((a, i) => a.classList.toggle("act", i === act));
    for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) { currentSection = s.dataset.section; break; } }
    marks.forEach((mk) => { if (p * 100 >= mk - 1 && !hit.has(mk)) { hit.add(mk); track("scroll_depth", { percent: mk }); } });
    if (flota && cierre) { const r = cierre.getBoundingClientRect(); flota.classList.toggle("oculto", r.top < innerHeight * 0.85 && r.bottom > 0); }
  };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Cursor con luz naranja (solo mouse) ---------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    document.documentElement.classList.add("cc");
    const cur = document.querySelector(".cur"), dot = document.querySelector(".cur-dot");
    let mx = -100, my = -100, cx = -100, cy = -100;
    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px,${my}px)`;
      cur.classList.toggle("big", !!e.target.closest("a,button,summary,.socio,.card,.mir,.venn .c"));
    });
    document.addEventListener("pointerleave", () => { mx = my = -100; });
    const loop = () => { cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); };
    loop();
  }
})();
