// Genera el sitio estático en /dist a partir de /content (editable desde /admin).
// Sin dependencias: `node build.mjs`
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(`content/${f}.json`, "utf8"));
const site = read("site");
const { grupos } = read("servicios");
const { casos = [], logos = [] } = read("casos");
const equipo = read("equipo");
const { preguntas } = read("faq");

const ver = (f) => createHash("md5").update(readFileSync(`src/${f}`)).digest("hex").slice(0, 8);
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Botón de WhatsApp: el mensaje y el origen se resuelven en el navegador (js/main.js)
const wa = (origen, label, { extra = {}, cls = "btn btn--primary" } = {}) => {
  const data = Object.entries(extra).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  return `<a class="${cls}" href="https://wa.me/${esc(site.whatsapp)}" data-wa="${origen}"${data} target="_blank" rel="noopener">${waIcon}<span>${esc(label)}</span></a>`;
};
const waIcon = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>`;
const logo = (size = 40) =>
  `<img class="logo" src="img/logo-e.png" width="${size}" height="${Math.round(size * 187 / 184)}" alt="" aria-hidden="true">`;
const wordmark = (h = 36) =>
  `<img class="wordmark" src="img/logo-epico.png" height="${h}" width="${Math.round(h * 613 / 221)}" alt="Épico Consultora Integral">`;

const waLabel = "Agendá una reunión por WhatsApp";

/* ---------- Secciones ---------- */
const servicesHtml = grupos
  .map(
    (g, i) => `
    <article class="group reveal" id="grupo-${esc(g.id)}">
      <header class="group__head">
        <span class="group__num">0${i + 1}</span>
        <h3 class="group__title">${esc(g.nombre)}</h3>
        <p class="group__lead">${esc(g.bajada)}</p>
        ${g.aliado && g.aliado.url ? `<a class="group__ally" href="#aliado-${slug(g.aliado.nombre)}">junto a ${esc(g.aliado.nombre)} <span aria-hidden="true">↓</span></a>` : ""}
      </header>
      <ul class="svc-list">
        ${g.servicios
          .map(
            (s) => `
        <li class="svc" id="servicio-${slug(s.nombre)}">
          <div>
            <h4 class="svc__name">${esc(s.nombre)}</h4>
            <p class="svc__desc">${esc(s.descripcion)}</p>
          </div>
        </li>`
          )
          .join("")}
      </ul>
    </article>`
  )
  .join("");

const allies = grupos.filter((g) => g.aliado && g.aliado.url).map((g) => g.aliado);
const duo = (a, cls = "") =>
  `<div class="duo ${cls}">${wordmark(64)}<i aria-hidden="true">×</i>${
    a.logo
      ? `<img class="duo__ally" src="${esc(a.logo)}" alt="${esc(a.nombre)}" height="64">`
      : `<span class="duo__ally duo__ally--text"><b>${esc(a.nombre.split(" ")[0])}</b><small>${esc(a.nombre.split(" ").slice(1).join(" "))}</small></span>`
  }</div>`;

const allyHtml = grupos
  .filter((g) => g.aliado && g.aliado.url)
  .map((g) => {
    const a = g.aliado;
    return `
    <article class="ally reveal" id="aliado-${slug(a.nombre)}">
      <div class="ally__main">
        <p class="kicker">Alianza · ${esc(g.nombre)}</p>
        <h3 class="ally__title">${esc(a.titulo || "En alianza con")} <em>${esc(a.nombre)}.</em></h3>
        <p class="ally__text">${esc(a.texto || "")}</p>
        ${(a.datos || []).length ? `<ul class="ally__stats">${a.datos.map((d) => `<li><strong>${esc(d.valor)}</strong><span>${esc(d.texto)}</span></li>`).join("")}</ul>` : ""}
      </div>
      <div class="ally__side">
        ${duo(a, "duo--panel")}
        ${(a.servicios || []).length ? `<p class="ally__label">Qué suma ${esc(a.nombre.split(" ")[0])}</p><ul class="ally__list">${a.servicios.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        <div class="ally__ctas">
          ${wa("servicio", "Consultar por finanzas y gestión", { extra: { servicio: `${g.nombre.toLowerCase()} con ${a.nombre}` } })}
          <a class="btn btn--ghost" href="${esc(a.url)}" target="_blank" rel="noopener" data-partner="${esc(a.nombre)}">Conocé ${esc(a.nombre)} <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </article>`;
  })
  .join("");

const casesHtml = casos
  .map((c, i) => {
    const draft = c.borrador;
    return `
    <article class="case reveal${draft ? " case--draft" : ""}" data-case="${esc(c.cliente)}">
      <div class="case__media">${
        c.imagen
          ? `<img src="${esc(c.imagen)}" alt="Trabajo de Épico para ${esc(c.cliente)}" loading="lazy" decoding="async" width="640" height="420">`
          : `<span class="case__placeholder">${draft ? "Caso en preparación" : esc(c.cliente)}</span>`
      }</div>
      <div class="case__body">
        <p class="case__meta"><span>${String(i + 1).padStart(2, "0")}</span> / ${esc(c.rubro)}</p>
        <h3 class="case__client">${esc(c.cliente)}</h3>
        <dl class="case__dl">
          <div><dt>Desafío</dt><dd>${esc(c.desafio)}</dd></div>
          <div><dt>Qué hicimos</dt><dd>${esc(c.solucion)}</dd></div>
          <div class="case__result"><dt>Resultado</dt><dd>${esc(c.resultado)}</dd></div>
        </dl>
        <ul class="pills">${(c.servicios || []).map((s) => `<li class="pill">${esc(s)}</li>`).join("")}</ul>
        ${c.testimonio ? `<blockquote class="case__quote">“${esc(c.testimonio)}”${c.autor ? `<cite>${esc(c.autor)}</cite>` : ""}</blockquote>` : ""}
        ${draft ? "" : wa("caso", "Quiero algo así", { extra: { caso: c.cliente }, cls: "link-wa" })}
      </div>
    </article>`;
  })
  .join("");

const logosHtml = logos.length
  ? `<div class="logos" aria-label="Marcas que confiaron en Épico"><div class="logos__track">${logos
      .concat(logos)
      .map((l) => `<img src="${esc(l.imagen)}" alt="${esc(l.nombre)}" loading="lazy" height="40">`)
      .join("")}</div></div>`
  : "";

const teamHtml = equipo.personas
  .map(
    (p) => `
      <figure class="person reveal">
        ${p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nombre)}, ${esc(p.rol)} en Épico" loading="lazy" width="400" height="500">` : `<div class="person__ph">${logo(56)}</div>`}
        <figcaption>
          <strong>${esc(p.nombre)}</strong><span>${esc(p.rol)}</span>
          ${p.telefono ? `<a href="https://wa.me/${esc(p.telefono.replace(/\D/g, ""))}" target="_blank" rel="noopener">${esc(p.telefono)}</a>` : ""}
          ${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ""}
          ${p.ciudad ? `<span>${esc(p.ciudad)}</span>` : ""}
        </figcaption>
      </figure>`
  )
  .join("");

const processHtml = equipo.proceso
  .map(
    (p, i) => `
      <li class="step reveal"><span class="step__n">${i + 1}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`
  )
  .join("");

const faqHtml = preguntas
  .map(
    (q) => `
      <details class="faq__item"><summary>${esc(q.pregunta)}<span class="faq__plus" aria-hidden="true"></span></summary><p>${esc(q.respuesta)}</p></details>`
  )
  .join("");

const marquee = grupos.flatMap((g) => g.servicios.map((s) => s.nombre));
const marqueeHtml = marquee.concat(marquee).map((s) => `<span>${esc(s)}</span><i>/</i>`).join("");

/* ---------- Datos estructurados ---------- */
const jsonld = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.nombre,
  description: site.descripcion,
  url: site.url,
  email: site.email,
  telephone: "+" + site.whatsapp,
  image: `${site.url}/img/og.png`,
  logo: `${site.url}/img/icon-512.png`,
  address: {
    "@type": "PostalAddress",
    streetAddress: site.direccion,
    addressLocality: site.ciudad,
    addressRegion: site.provincia,
    addressCountry: site.pais,
  },
  geo: { "@type": "GeoCoordinates", latitude: site.lat, longitude: site.lng },
  areaServed: "Worldwide",
  sameAs: [site.instagram],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Servicios de marketing y negocio",
    itemListElement: grupos.map((g) => ({
      "@type": "OfferCatalog",
      name: g.nombre,
      itemListElement: g.servicios.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.nombre, description: s.descripcion },
      })),
    })),
  },
};
const faqld = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: preguntas.map((q) => ({
    "@type": "Question",
    name: q.pregunta,
    acceptedAnswer: { "@type": "Answer", text: q.respuesta },
  })),
};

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

const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(site.titulo)}</title>
<meta name="description" content="${esc(site.descripcion)}">
<link rel="canonical" href="${esc(site.url)}/">
<meta name="theme-color" content="#0d0d0d">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:title" content="${esc(site.titulo)}">
<meta property="og:description" content="${esc(site.descripcion)}">
<meta property="og:url" content="${esc(site.url)}/">
<meta property="og:image" content="${esc(site.url)}/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/favicon-32.png?v=${ver("img/favicon-32.png")}" type="image/png" sizes="32x32">
<link rel="icon" href="img/icon-512.png?v=${ver("img/icon-512.png")}" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png?v=${ver("img/apple-touch-icon.png")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;800;900&family=Instrument+Serif:ital@1&display=swap">
<link rel="stylesheet" href="css/styles.css?v=${ver("css/styles.css")}">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<script type="application/ld+json">${JSON.stringify(faqld)}</script>
<script>window.EPICO=${JSON.stringify({ whatsapp: site.whatsapp, mensajes: site.mensajes })};</script>
${gtmHead}
${pixel}
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>

<header class="nav" id="top">
  <div class="wrap nav__inner">
    <a href="#top" class="brand" aria-label="Épico, inicio">${wordmark(38)}</a>
    <nav class="nav__links" aria-label="Principal">
      <a href="#servicios">Servicios</a>
      <a href="#casos">Casos</a>
      <a href="#proceso">Cómo trabajamos</a>
      <a href="#nosotros">Nosotros</a>
      <a href="#faq">FAQ</a>
    </nav>
    ${wa("nav", "Agendá una reunión", { cls: "btn btn--small btn--primary nav__cta" })}
  </div>
</header>

<main id="main">
  <section class="hero" data-section="inicio">
    <div class="wrap hero__inner">
      <p class="pill pill--light">${esc(site.hero.etiqueta)}</p>
      <h1 class="hero__title">${esc(site.hero.titulo)} <em>${esc(site.hero.acento)}</em></h1>
      <p class="hero__lead">${esc(site.hero.bajada)}</p>
      <div class="hero__ctas">
        ${wa("hero", waLabel)}
        <a class="btn btn--ghost" href="#servicios">Ver servicios</a>
      </div>
      <p class="hero__note"><span class="dot"></span> ${esc(site.ciudad)}, Argentina <i>/</i> clientes en todo el mundo</p>
    </div>
    <div class="marquee" aria-hidden="true"><div class="marquee__track">${marqueeHtml}</div></div>
  </section>

  <section class="value" data-section="propuesta">
    <div class="wrap value__grid">
      <div>
        <p class="kicker">Propuesta</p>
        <h2 class="h2">No somos un servicio suelto. <em>Somos tu equipo.</em></h2>
      </div>
      <div class="value__text reveal">
        <p>La mayoría de los negocios terminan coordinando a un diseñador, un community manager, alguien de anuncios y un contador que no hablan entre sí. En Épico resolvemos el problema completo: <strong>del posicionamiento a los números</strong>, con una sola estrategia y un solo interlocutor.</p>
        <ul class="value__pts">
          <li><span>11</span> áreas de servicio bajo un mismo techo</li>
          <li><span>1</span> equipo que conoce todo tu negocio</li>
          <li><span>∞</span> sin límite geográfico: trabajamos a distancia</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="services" id="servicios" data-section="servicios">
    <div class="wrap">
      <div class="section-head">
        <p class="kicker">Servicios</p>
        <h2 class="h2">Todo lo que tu negocio necesita, <em>ordenado.</em></h2>
      </div>
      <div class="groups">${servicesHtml}</div>
      ${allyHtml}
      <div class="cta-band reveal">
        <p>¿No sabés por dónde empezar? <em>Lo vemos juntos.</em></p>
        ${wa("servicios", waLabel)}
      </div>
    </div>
  </section>

  <section class="cases" id="casos" data-section="casos">
    <div class="wrap">
      <div class="section-head">
        <p class="kicker">Casos de éxito</p>
        <h2 class="h2">Lo que ya <em>hicimos.</em></h2>
      </div>
      ${logosHtml}
      <div class="cases__grid">${casesHtml}</div>
      <div class="cta-band cta-band--dark reveal">
        <p>¿Querés ser el próximo caso? <em>Hablemos.</em></p>
        ${wa("casos", waLabel)}
      </div>
    </div>
  </section>

  <section class="process" id="proceso" data-section="proceso">
    <div class="wrap">
      <div class="section-head">
        <p class="kicker">Cómo trabajamos</p>
        <h2 class="h2">Del primer mensaje <em>a la propuesta.</em></h2>
      </div>
      <ol class="steps">${processHtml}</ol>
    </div>
  </section>

  <section class="team" id="nosotros" data-section="nosotros">
    <div class="wrap team__grid">
      <div>
        <p class="kicker">Nosotros</p>
        <h2 class="h2">${esc(equipo.titulo)}</h2>
        <p class="team__text">${esc(equipo.texto)}</p>
      </div>
      <div class="people">${teamHtml}</div>
    </div>
  </section>

  <section class="faq" id="faq" data-section="faq">
    <div class="wrap faq__grid">
      <div>
        <p class="kicker">Preguntas frecuentes</p>
        <h2 class="h2">Antes de <em>escribirnos.</em></h2>
      </div>
      <div class="faq__list">${faqHtml}</div>
    </div>
  </section>

  <section class="closing" id="contacto" data-section="contacto">
    <div class="wrap closing__inner">
      <h2 class="closing__title">Hagamos algo <em>épico.</em></h2>
      <p class="closing__lead">Contanos en qué está tu negocio y coordinamos una reunión, presencial en Córdoba o por videollamada desde donde estés.</p>
      ${wa("cierre", waLabel, { cls: "btn btn--primary btn--xl" })}
      <div class="contact">
        <div class="contact__info">
          <p><span class="kicker">Dirección</span><a href="${mapLink}" target="_blank" rel="noopener">${esc(site.direccion)}, ${esc(site.ciudad)}</a></p>
          <p><span class="kicker">Email</span><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
          <p><span class="kicker">Instagram</span><a href="${esc(site.instagram)}" target="_blank" rel="noopener">@epico.consultora</a></p>
          <p class="contact__world">Trabajamos con clientes de cualquier parte del mundo.</p>
        </div>
        <div class="contact__map">
          <iframe title="Mapa: ${esc(site.direccion)}, ${esc(site.ciudad)}" src="${mapSrc}" loading="lazy" referrerpolicy="no-referrer"></iframe>
        </div>
      </div>
    </div>
  </section>
</main>

${allies.map((a) => `
<section class="ally-end" aria-label="Alianza">
  <div class="wrap ally-end__inner">
    <p class="kicker">En alianza</p>
    <a href="${esc(a.url)}" target="_blank" rel="noopener" data-partner="${esc(a.nombre)}" aria-label="Épico en alianza con ${esc(a.nombre)}">${duo(a, "duo--end")}</a>
  </div>
</section>`).join("")}
<footer class="footer">
  <div class="wrap footer__inner">
    <a href="#top" class="brand">${wordmark(30)}</a>
    <p>© ${new Date().getFullYear()} Épico Consultora · ${esc(site.direccion)}, ${esc(site.ciudad)}</p>
    <a href="${esc(site.instagram)}" target="_blank" rel="noopener">Instagram</a>
  </div>
</footer>

<a class="wa-float" href="https://wa.me/${esc(site.whatsapp)}" data-wa="flotante" target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp">${waIcon}<span class="wa-float__label">Escribinos</span></a>

<dialog class="qr" id="qr" aria-labelledby="qr-title">
  <form method="dialog"><button class="qr__close" aria-label="Cerrar">×</button></form>
  <h2 id="qr-title" class="qr__title">Seguí en <em>tu celular</em></h2>
  <p>Escaneá el código con la cámara y se abre WhatsApp con el mensaje listo.</p>
  <div id="qr-code" class="qr__code"></div>
  <a id="qr-web" class="btn btn--primary" href="#" target="_blank" rel="noopener">${waIcon}<span>Abrir WhatsApp Web</span></a>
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
console.log("✔ Sitio generado en dist/");
