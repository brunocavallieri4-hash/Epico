// Genera el sitio estático en /dist a partir de /content (editable desde /admin).
// Sin dependencias: `node build.mjs`
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(`content/${f}.json`, "utf8"));
const site = read("site");
const serv = read("servicios");
const { grupos } = serv;
const casosData = read("casos");
const { casos = [], logos = [] } = casosData;
const equipo = read("equipo");
const { preguntas } = read("faq");

const ver = (f) => createHash("md5").update(readFileSync(`src/${f}`)).digest("hex").slice(0, 8);
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/* ---------- Piezas ---------- */
const waIcon = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.24 8.24 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06a6.7 6.7 0 0 1-1.99-1.23 7.5 7.5 0 0 1-1.38-1.72c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.47-.28Z"/></svg>`;

// Botón de WhatsApp: el mensaje según el origen se arma en el navegador (js/main.js)
const wa = (origen, label, { extra = {}, cls = "btn wa" } = {}) => {
  const data = Object.entries(extra).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  const tel = extra.tel ? String(extra.tel).replace(/\D/g, "") : site.whatsapp;
  return `<a class="${cls}" href="https://wa.me/${esc(tel)}" data-wa="${origen}"${data} target="_blank" rel="noopener">${waIcon}<span>${esc(label)}</span></a>`;
};
const wordmark = (h = 36, cls = "logo") =>
  `<img class="${cls}" src="img/logo-epico.png" height="${h}" width="${Math.round((h * 740) / 264)}" alt="ÉPICO">`;
const CTA = "Pedí tu consulta";

/* ---------- Secciones ---------- */
const cintaUno = (site.cinta || []).map((f) => `<span>${esc(f)}</span><i>·</i>`).join("");
const cintaHtml = cintaUno.repeat(4);

const compHtml = equipo.nosotros.comparacion
  .map((c, i, a) => `<div${i === a.length - 1 ? ' class="us"' : ""}><b>${esc(c.titulo)}</b><p${i === a.length - 1 ? "" : ' class="muted"'}>${esc(c.texto)}</p></div>`)
  .join("");

const sociosHtml = equipo.personas
  .map(
    (p) => `
    <figure class="socio" tabindex="0" data-area="${esc(p.area || "")}">
      ${p.foto ? `<img src="${esc(p.foto)}${existsSync("src/" + p.foto) ? "?v=" + ver(p.foto) : ""}" alt="${esc(p.corto || p.nombre)}, ${esc(p.rol)} de ÉPICO" width="720" height="960" loading="lazy" decoding="async">` : `<div class="socio__ph"><img src="img/logo-e.png" alt="" width="120" height="120"></div>`}
      <figcaption class="base"><b>${esc(p.corto || p.nombre)}</b><span>${esc(p.rol)}</span></figcaption>
      <div class="pinta" aria-hidden="true"></div>
      <div class="info">
        <b>${esc(p.nombre)}</b>
        <span class="rol">${esc(p.rol)}</span>
        <p>${esc(p.descripcion || "")}</p>
        <div class="socio__links">
          ${p.telefono ? wa("socio", p.telefono, { extra: { socio: p.corto || p.nombre, tel: p.telefono }, cls: "chip" }) : ""}
          ${p.email ? `<a class="chip" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ""}
        </div>
      </div>
    </figure>`
  )
  .join("");

const icons = {
  com: `<path d="M8 42 L22 28 L31 35 L48 16"/><path d="M38 16 H48 V26"/>`,
  fin: `<rect x="10" y="30" width="8" height="16" rx="1.5"/><rect x="24" y="20" width="8" height="26" rx="1.5"/><rect x="38" y="10" width="8" height="36" rx="1.5"/>`,
  pub: `<path d="M10 24 V34 H17 L33 43 V15 L17 24 Z"/><path d="M40 21 C44 25 44 33 40 37"/><path d="M45 16 C52 23 52 35 45 42"/>`,
};
const mirsHtml = equipo.diferencial.miradas
  .map(
    (m) => `
      <li class="mir" data-k="${esc(m.id)}" tabindex="0"><svg class="ic" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[m.id] || ""}</svg><div><h3>${esc(m.titulo)}</h3><p>${esc(m.texto)}</p></div></li>`
  )
  .join("");
const mLabel = (id) => (equipo.diferencial.miradas.find((m) => m.id === id) || {}).titulo?.replace(/^Mirada\s+/i, "") || id;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const metHtml = equipo.metodo.etapas
  .map(
    (e, i) => `
      <div class="et"><div class="dot">${i + 1}</div><small>${esc(e.etiqueta)}</small><h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p>${e.entregable ? `<p class="ent">Entregable: ${esc(e.entregable)}</p>` : ""}</div>`
  )
  .join("");

const e0 = serv.entrada;
const nivelesHtml = (serv.niveles || [])
  .map(
    (n) => `
    <article class="card" data-nivel="${esc(n.titulo)}">
      <span class="tag">${esc(n.etiqueta)}</span>
      <h3>${esc(n.titulo)}</h3>
      <p>${n.suma ? `<span class="plus">${esc(n.suma)}</span> ` : ""}${esc(n.texto)}</p>
      ${wa("nivel", "Consultar", { extra: { servicio: n.titulo }, cls: "mini" })}
    </article>`
  )
  .join("");

const areasHtml = grupos
  .map(
    (g, i) => `
    <article class="group" id="grupo-${esc(g.id)}">
      <header class="group__head">
        <span class="group__num">0${i + 1}</span>
        <h3 class="group__title">${esc(g.nombre)}</h3>
        <p class="group__lead">${esc(g.bajada)}</p>
        ${g.aliado && g.aliado.url ? `<a class="group__ally" href="#aliado-${slug(g.aliado.nombre)}">junto a ${esc(g.aliado.nombre)} <span aria-hidden="true">↓</span></a>` : ""}
      </header>
      <ul class="svc-list">${g.servicios.map((x) => `
        <li class="svc" id="servicio-${slug(x.nombre)}"><h4 class="svc__name">${esc(x.nombre)}</h4><p class="svc__desc">${esc(x.descripcion)}</p></li>`).join("")}
      </ul>
    </article>`
  )
  .join("");

const allies = grupos.filter((g) => g.aliado && g.aliado.url).map((g) => ({ ...g.aliado, grupo: g.nombre }));
const duo = (a, cls = "") =>
  `<div class="duo ${cls}">${wordmark(64, "duo__epico")}<i aria-hidden="true">×</i>${
    a.logo
      ? `<img class="duo__ally" src="${esc(a.logo)}" alt="${esc(a.nombre)}" height="64">`
      : `<span class="duo__ally duo__ally--text"><b>${esc(a.nombre.split(" ")[0])}</b><small>${esc(a.nombre.split(" ").slice(1).join(" "))}</small></span>`
  }</div>`;
const allyHtml = allies
  .map(
    (a) => `
  <article class="ally" id="aliado-${slug(a.nombre)}">
    <div class="ally__main">
      <p class="kick">Alianza</p>
      <h3 class="ally__title">${esc(a.titulo || "En alianza con")} <em>${esc(a.nombre)}.</em></h3>
      <p class="ally__text">${esc(a.texto || "")}</p>
      ${(a.datos || []).length ? `<ul class="ally__stats">${a.datos.map((d) => `<li><strong>${esc(d.valor)}</strong><span>${esc(d.texto)}</span></li>`).join("")}</ul>` : ""}
    </div>
    <div class="ally__side">
      ${duo(a, "duo--panel")}
      ${(a.servicios || []).length ? `<p class="ally__label">Qué suma ${esc(a.nombre.split(" ")[0])}</p><ul class="ally__list">${a.servicios.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <div class="ctas">
        ${wa("servicio", "Consultar por finanzas", { extra: { servicio: `finanzas junto a ${a.nombre}` } })}
        <a class="btn ghost" href="${esc(a.url)}" target="_blank" rel="noopener" data-partner="${esc(a.nombre)}">Conocé ${esc(a.nombre)} <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`
  )
  .join("");

const casesHtml = casos
  .map((c, i) => {
    const draft = c.borrador;
    if (draft)
      return `
    <article class="case case--draft">
      <div class="case__media"><span class="case__ph"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M20 60a40 40 0 0 1 80 0" /><path d="M100 60a40 40 0 0 1-80 0" /></svg><em>Próximamente</em></span></div>
      <div class="case__body">
        <p class="case__meta">Capítulo ${String(i + 1).padStart(2, "0")}</p>
        <h3>El próximo capítulo</h3>
        <p class="muted">Estamos terminando de escribir esta historia. ¿Querés que la próxima sea la tuya?</p>
        ${wa("casos", "Hablemos", { cls: "mini" })}
      </div>
    </article>`;
    const n = String(i + 1).padStart(2, "0");
    const src = c.imagen ? `${esc(c.imagen)}${existsSync("src/" + c.imagen) ? "?v=" + ver(c.imagen) : ""}` : "";
    const alt = `Trabajo de ÉPICO para ${esc(c.cliente)}`;
    const media = !c.imagen
      ? `<span class="case__ph"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M20 60a40 40 0 0 1 80 0" /><path d="M100 60a40 40 0 0 1-80 0" /></svg><em>${esc(c.cliente)}</em></span>`
      : c.formato === "compu"
      ? `<div class="laptop"><div class="laptop__screen"><img src="${src}" alt="${alt}: su web en la computadora" loading="lazy" decoding="async"></div><div class="laptop__base"></div></div>`
      : c.formato === "celular"
      ? `<div class="phone"><img src="${src}" alt="${alt}: su web en el celular" loading="lazy" decoding="async"></div>`
      : `<img class="case__img" src="${src}" alt="${alt}" loading="lazy" decoding="async"${c.foco ? ` style="object-position:${esc(c.foco)}"` : ""}>`;
    const pasos = [
      c.desafio && ["El punto de partida", c.desafio, ""],
      c.solucion && ["La travesía", c.solucion, ""],
      c.resultado && ["La conquista", c.resultado, " class=\"win\""],
    ].filter(Boolean);
    const mcls = `case__media${c.formato === "celular" || c.formato === "compu" ? " case__media--phone" : ""}`;
    const mstyle = c.fondo ? ` style="--fondo:${esc(c.fondo)}"` : "";
    const go = c.link ? `<span class="case__go">${esc(c.linkTexto || "Ver más")} <span aria-hidden="true">↗</span></span>` : "";
    const mediaBox = c.link
      ? `<a class="${mcls}" href="${esc(c.link)}" target="_blank" rel="noopener" data-case-link="${esc(c.cliente)}" aria-label="${esc(c.linkTexto || "Ver más")} de ${esc(c.cliente)} (se abre en otra pestaña)"${mstyle}>${media}${go}</a>`
      : `<div class="${mcls}"${mstyle}>${media}</div>`;
    return `
    <article class="case" data-case="${esc(c.cliente)}">
      ${mediaBox}
      <div class="case__body">
        <p class="case__meta"><span class="case__n" aria-hidden="true">${n}</span>${esc(c.rubro)}</p>
        <h3>${esc(c.cliente)}</h3>
        <ol class="case__path${pasos.length === 1 ? " case__path--one" : ""}">${pasos.map(([t, txt, cls]) => `<li${cls}><small>${t}</small><p>${esc(txt)}</p></li>`).join("")}</ol>
        <ul class="pills">${(c.servicios || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        ${c.testimonio ? `<blockquote>“${esc(c.testimonio)}”${c.autor ? `<cite>${esc(c.autor)}</cite>` : ""}</blockquote>` : ""}
        ${wa("caso", "Quiero algo así", { extra: { caso: c.cliente }, cls: "mini" })}
      </div>
    </article>`;
  })
  .join("");
const logosHtml = logos.length
  ? `<div class="logos" aria-label="Marcas que confiaron en ÉPICO"><div class="logos__track">${logos
      .concat(logos)
      .map((l) => `<img src="${esc(l.imagen)}" alt="${esc(l.nombre)}" loading="lazy" height="40">`)
      .join("")}</div></div>`
  : "";
const rubrosHtml = (casosData.rubros || []).length
  ? `<p class="rubros"><span>Ya trabajamos con</span>${casosData.rubros.map((r) => `<b>${esc(r)}</b>`).join("")}</p>`
  : "";

const tonoHtml = (equipo.tono || []).map((t) => `<div><b>${esc(t.titulo)}</b><p class="muted">${esc(t.texto)}</p></div>`).join("");

const faqHtml = preguntas
  .map((q) => `<details class="faq__item"><summary>${esc(q.pregunta)}<span class="mas" aria-hidden="true"></span></summary><p>${esc(q.respuesta)}</p></details>`)
  .join("");

/* ---------- Datos estructurados ---------- */
const jsonld = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.nombre,
  slogan: site.hero.titulo,
  description: site.descripcion,
  url: site.url,
  email: site.email,
  telephone: "+" + site.whatsapp,
  image: `${site.url}/img/og.jpg`,
  logo: `${site.url}/img/icon-512.png`,
  address: { "@type": "PostalAddress", streetAddress: site.direccion, addressLocality: site.ciudad, addressRegion: site.provincia, addressCountry: site.pais },
  geo: { "@type": "GeoCoordinates", latitude: site.lat, longitude: site.lng },
  areaServed: "Worldwide",
  sameAs: [site.instagram],
  founder: equipo.personas.map((p) => ({ "@type": "Person", name: p.nombre, jobTitle: p.rol })),
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Servicios de ÉPICO",
    itemListElement: [
      ...grupos.flatMap((g) => g.servicios.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.nombre, description: s.descripcion } }))),
    ],
  },
};
const faqld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map((q) => ({ "@type": "Question", name: q.pregunta, acceptedAnswer: { "@type": "Answer", text: q.respuesta } })) };

const gtmHead = site.gtm
  ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(site.gtm)}');</script>`
  : site.ga4
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.ga4)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(site.ga4)}');</script>`
  : "";
const pixel = site.metaPixel
  ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${esc(site.metaPixel)}');fbq('track','PageView');</script>`
  : "";

const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${site.lng - 0.006}%2C${site.lat - 0.004}%2C${site.lng + 0.006}%2C${site.lat + 0.004}&layer=mapnik&marker=${site.lat}%2C${site.lng}`;
const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.direccion}, ${site.ciudad}, Argentina`)}`;
const igUser = "@" + (site.instagram.match(/instagram\.com\/([^/?#]+)/) || [, "epico.consultora"])[1];

const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(site.titulo)}</title>
<meta name="description" content="${esc(site.descripcion)}">
<link rel="canonical" href="${esc(site.url)}/">
<meta name="theme-color" content="#16151C">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:title" content="${esc(site.titulo)}">
<meta property="og:description" content="${esc(site.descripcion)}">
<meta property="og:url" content="${esc(site.url)}/">
<meta property="og:image" content="${esc(site.url)}/img/og.jpg?v=${ver("img/og.jpg")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/favicon-32.png?v=${ver("img/favicon-32.png")}" type="image/png" sizes="32x32">
<link rel="icon" href="img/icon-512.png?v=${ver("img/icon-512.png")}" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png?v=${ver("img/apple-touch-icon.png")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap">
<link rel="preload" as="image" href="img/socios-equipo.jpg" fetchpriority="high">
<link rel="stylesheet" href="css/styles.css?v=${ver("css/styles.css")}">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<script type="application/ld+json">${JSON.stringify(faqld)}</script>
<script>window.EPICO=${JSON.stringify({ whatsapp: site.whatsapp, mensajes: site.mensajes })};</script>
${gtmHead}
${pixel}
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<div class="barra" aria-hidden="true"></div>
<div class="cur" aria-hidden="true"></div><div class="cur-dot" aria-hidden="true"></div>

<nav class="nav" aria-label="Principal">
  <div class="nav__in">
    <a href="#inicio" class="brand" aria-label="ÉPICO, inicio">${wordmark(40)}</a>
    <ul>
      <li><a href="#nosotros">Nosotros</a></li>
      <li><a href="#socios">Socios</a></li>
      <li><a href="#metodo">Método</a></li>
      <li><a href="#servicios">Servicios</a></li>
      <li><a href="#casos">Casos</a></li>
      <li><a href="#faq">FAQ</a></li>
    </ul>
    ${wa("nav", "Escribinos", { cls: "btn wa btn--nav" })}
  </div>
</nav>

<main id="main">
  <header class="band dark hero" id="inicio" data-section="inicio">
    <img class="bg" src="img/socios-equipo.jpg" alt="Los tres socios de ÉPICO, de brazos cruzados frente a una pared de chapa oscura" width="1000" height="1250" fetchpriority="high">
    <div class="in">
      <div class="txt">
        <p class="kick">${esc(site.hero.etiqueta)}</p>
        <h1>${esc(site.hero.titulo)}</h1>
        <p class="lead">${site.hero.bajada ? esc(site.hero.bajada) + " " : ""}<strong>${esc(site.hero.destacado)}</strong> ${esc(site.hero.cierre)}</p>
        <div class="ctas">
          ${wa("hero", CTA)}
          <a class="btn ghost" href="#metodo">Cómo trabajamos</a>
        </div>
        <p class="loc"><span class="pulso"></span>${esc(site.ciudad)}, Argentina · clientes en todo el mundo</p>
      </div>
    </div>
  </header>

  <div class="cinta" aria-hidden="true"><div>${cintaHtml}</div></div>

  <section class="band" id="nosotros" data-section="nosotros">
    <div class="in">
      <p class="kick">Quiénes somos</p>
      <h2>${esc(equipo.nosotros.titulo)}</h2>
      <p class="lead" style="margin-top:18px">${esc(equipo.nosotros.texto)}</p>
      <div class="split">${compHtml}</div>
    </div>
  </section>

  <section class="band dark equipo" id="socios" data-section="socios">
    <div class="in">
      <div class="top">
        <div><p class="kick">Los socios</p><h2>${esc(equipo.titulo)}</h2></div>
        <p>${esc(equipo.texto)}</p>
      </div>
      <div class="socios">${sociosHtml}</div>
      <p class="tip" data-touch="Tocá cada foto para conocerlos.">Pasá el mouse por cada foto.</p>
    </div>
  </section>

  <section class="band miradas-sec" id="diferencial" data-section="diferencial">
    <div class="in">
      <p class="kick">Nuestro diferencial</p>
      <h2>${esc(equipo.diferencial.titulo)}</h2>
      <div class="venn-wrap">
        <svg class="venn" viewBox="0 0 400 390" role="img" aria-label="Tres círculos, comercial, financiera y publicitaria, que se superponen. En el centro, donde se juntan los tres: tu negocio.">
          <defs><clipPath id="cpB"><circle cx="140" cy="245" r="105"/></clipPath><clipPath id="cpC"><circle cx="260" cy="245" r="105"/></clipPath></defs>
          <g class="c" data-k="pub" style="--dx:0px;--dy:-46px"><circle cx="200" cy="140" r="105"/><text x="200" y="88">${esc(cap(mLabel("pub")))}</text></g>
          <g class="c" data-k="com" style="--dx:-42px;--dy:26px"><circle cx="140" cy="245" r="105"/><text x="102" y="292">${esc(cap(mLabel("com")))}</text></g>
          <g class="c" data-k="fin" style="--dx:42px;--dy:26px"><circle cx="260" cy="245" r="105"/><text x="298" y="292">${esc(cap(mLabel("fin")))}</text></g>
          <g class="centro"><g clip-path="url(#cpB)"><circle cx="200" cy="140" r="105" clip-path="url(#cpC)" fill="#FF5A36"/></g><text x="200" y="214">Tu</text><text x="200" y="234">negocio</text></g>
        </svg>
        <ul class="mirs">${mirsHtml}</ul>
      </div>
      <p class="juntos"><b>El diferencial real:</b> ${esc(equipo.diferencial.cierre)}</p>
    </div>
  </section>

  <section class="band metodo" id="metodo" data-section="metodo">
    <div class="in">
      <p class="kick">El Método ÉPICO</p>
      <h2>${esc(equipo.metodo.titulo)}</h2>
      <div class="met">${metHtml}</div>
      <p class="loop"><b>Y vuelve a empezar.</b> ${esc(equipo.metodo.cierre)}</p>
    </div>
  </section>

  <section class="band servicios" id="servicios" data-section="servicios">
    <div class="in">
      <p class="kick">Servicios</p>
      <h2>${esc(serv.serviciosTitulo || "Todo lo que tu negocio necesita,")} <em>${esc(serv.serviciosAcento || "ordenado.")}</em></h2>
      <div class="groups">${areasHtml}</div>
      ${allyHtml}
      <div class="cta-band">
        <p>¿No sabés por dónde empezar? <em>Lo vemos juntos.</em></p>
        ${wa("servicios", CTA)}
      </div>
    </div>
  </section>

  <section class="band casos" id="casos" data-section="casos">
    <div class="in">
      <div class="top">
        <div><p class="kick">Casos reales</p><h2>${esc(casosData.titulo || "Casos de éxito")}</h2></div>
        <p>${esc(casosData.bajada || "")}</p>
      </div>
      ${logosHtml}
      <div class="cases">${casesHtml}</div>
      ${rubrosHtml}
    </div>
  </section>

  <section class="band dark frase" data-section="frase">
    <div class="in">
      <div class="cita">
        <p>${esc(equipo.frase)}</p>
      </div>
      <div class="tono">${tonoHtml}</div>
    </div>
  </section>

  <section class="band" id="faq" data-section="faq">
    <div class="in faq">
      <div><p class="kick">Preguntas frecuentes</p><h2>Antes de escribirnos.</h2></div>
      <div class="faq__list">${faqHtml}</div>
    </div>
  </section>

  <section class="band cierre" id="contacto" data-section="contacto">
    <div class="in">
      <div>
        <h2>¿Qué te frena hoy para vender más?</h2>
        <p class="lead">Contanos. Arrancamos con una charla para conocer tu negocio y ver por dónde empezar.</p>
      </div>
      <div class="side">
        ${wa("cierre", CTA, { cls: "btn black" })}
        <small>Te respondemos por WhatsApp. Presencial en Córdoba o por videollamada.</small>
      </div>
    </div>
  </section>
</main>

${allies
  .map(
    (a) => `
<section class="band dark ally-end" aria-label="Alianza">
  <div class="in">
    <p class="kick">En alianza</p>
    <a href="${esc(a.url)}" target="_blank" rel="noopener" data-partner="${esc(a.nombre)}" aria-label="ÉPICO en alianza con ${esc(a.nombre)}">${duo(a, "duo--end")}</a>
  </div>
</section>`
  )
  .join("")}

<footer class="band dark footer">
  <div class="in">
    <div class="f1">
      ${wordmark(54)}
      <p>Consultora de marketing integral · ${esc(site.ciudad)}, Argentina</p>
      <ul class="datos">
        <li><span>Dirección</span><a href="${mapLink}" target="_blank" rel="noopener">${esc(site.direccion)}, ${esc(site.ciudad)}</a></li>
        <li><span>Email</span><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
        <li><span>WhatsApp</span>${wa("footer", site.whatsappTexto || "+" + site.whatsapp, { cls: "txt" })}</li>
      </ul>
      <p class="mundo">Trabajamos con clientes de cualquier parte del mundo.</p>
    </div>
    <div class="mapa"><iframe title="Mapa: ${esc(site.direccion)}, ${esc(site.ciudad)}" src="${mapSrc}" loading="lazy" referrerpolicy="no-referrer"></iframe></div>
    <div class="f2">
      <div class="redes">
        <a class="red" href="${esc(site.instagram)}" target="_blank" rel="noopener" aria-label="Instagram de ÉPICO"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg></a>
        ${wa("footer", "", { cls: "red" }).replace("<span></span>", "").replace('class="red"', 'class="red" aria-label="WhatsApp de ÉPICO"')}
        <a class="ig" href="${esc(site.instagram)}" target="_blank" rel="noopener">${esc(igUser)}</a>
      </div>
      <p>© ${new Date().getFullYear()} ÉPICO</p>
    </div>
  </div>
</footer>

${wa("flotante", CTA, { cls: "btn wa flota" }).replace("<span>", '<span class="t">')}

<dialog class="qr" id="qr" aria-labelledby="qr-title">
  <form method="dialog"><button class="qr__close" aria-label="Cerrar">×</button></form>
  <h2 id="qr-title">Seguí en tu celular</h2>
  <p>Escaneá el código con la cámara y se abre WhatsApp con el mensaje listo.</p>
  <div id="qr-code" class="qr__code"></div>
  <a id="qr-web" class="btn wa" href="#" target="_blank" rel="noopener">${waIcon}<span>Abrir WhatsApp Web</span></a>
</dialog>

<script src="js/qrcode.js" defer></script>
<script src="js/main.js?v=${ver("js/main.js")}" defer></script>
</body>
</html>
`;

/* ---------- Salida ---------- */
if (existsSync("dist")) rmSync("dist", { recursive: true });
mkdirSync("dist", { recursive: true });
cpSync("src", "dist", { recursive: true });
cpSync("admin", "dist/admin", { recursive: true });
if (existsSync("uploads")) cpSync("uploads", "dist/uploads", { recursive: true });
writeFileSync("dist/index.html", html);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n`
);
if (existsSync("CNAME")) cpSync("CNAME", "dist/CNAME");
console.log("✔ Sitio generado en dist/");
