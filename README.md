# ÉPICO · Landing institucional (marca 2027)

Sitio estático generado a partir del PRD. Todo el contenido vive en `content/*.json` y se edita desde un panel sin código (`/admin`). En cada cambio, GitHub Actions vuelve a generar el sitio y lo publica en GitHub Pages.

## Marca 2027
La web sigue el *Manual de marca 1.0* y el plan *ÉPICO 2027*: concepto “Cada negocio tiene su épica”, paleta Negro Épico #16151C, Hueso #F4F1EA, Naranja Épico #FF5A36 y Gris Piedra #8E8996, Source Serif 4 para títulos e Inter para textos.

Secciones: inicio con foto de los socios · cinta · quiénes somos (agencias / consultoras / ÉPICO) · socios (la foto se revela con un círculo al pasar el mouse o tocar) · diferencial (diagrama de las tres miradas) · Método ÉPICO (la línea se llena al hacer scroll) · Diagnóstico + 3 niveles + 11 áreas + alianza con Vertiq · casos · frase y tono · FAQ · cierre naranja · pie con contacto y mapa.

Las fotos de los socios están en `src/img/socios/` y se pueden cambiar desde el panel.

## Estructura
```
content/      ← textos editables (servicios, casos, equipo, FAQ, datos de contacto, mensajes de WhatsApp)
src/          ← CSS, JS e imágenes
admin/        ← panel Decap CMS
build.mjs     ← genera /dist (HTML estático, indexable por Google)
.github/workflows/deploy.yml ← publica en GitHub Pages en cada push a main
```

## Probar en local
```bash
node build.mjs
npx serve dist        # o: cd dist && python3 -m http.server
```
No necesita dependencias, solo Node 18 o más.

## Publicar en GitHub Pages
1. Subí el repo a GitHub.
2. Entrá a **Settings → Pages → Source: GitHub Actions**.
3. Cada push a `main` publica el sitio. Para el dominio propio: Settings → Pages → Custom domain, y actualizá `url` en `content/site.json`.

## Panel de edición (/admin)
Decap CMS guarda los cambios como commits en este repo. Para iniciar sesión con GitHub hace falta un proxy OAuth:
- Opción simple: desplegar el repo también en Netlify (gratis) y usar su proveedor OAuth de GitHub, o
- un proxy OAuth propio (por ejemplo, un Cloudflare Worker de los que publica la comunidad de Decap).

Después, en `admin/config.yml`, completá `repo:` y `base_url:`. Quien edite necesita acceso de escritura al repo.

## Qué incluye (según el PRD)
- Hero con CTA "Agendá una reunión por WhatsApp" visible sin scrollear, repetido después de servicios, en casos y al cierre.
- 11 servicios en 5 grupos, con un CTA general a WhatsApp al final de la sección.
- Casos de éxito con plantilla fija (cliente, imagen, desafío, qué hicimos, resultado, servicios, testimonio) y franja de logos (se muestra cuando haya logos cargados).
- Cómo trabajamos, Nosotros, FAQ y contacto con mapa, email e Instagram.
- Botón flotante de WhatsApp: el mensaje incluye la sección visible y se oculta cuando aparece el CTA de cierre.
- En escritorio: modal con WhatsApp Web y código QR para seguir en el celular.
- UTM, gclid y fbclid guardados en la sesión y agregados al mensaje (`[ref: google / campaña]`).
- Eventos en `dataLayer`: `whatsapp_click` (con `wa_origin`, servicio, caso y sección), `service_click`, `case_view`, `scroll_depth`, `whatsapp_web_open`.
- GA4, GTM y Meta Pixel opcionales: se activan al completar sus IDs en `content/site.json`.
- SEO: título y descripción, Open Graph, datos estructurados (ProfessionalService con catálogo de servicios y FAQPage), sitemap y robots.
- Accesibilidad: enlace para saltar al contenido, foco visible, áreas táctiles de 44 px o más, `prefers-reduced-motion`.

## Pendientes para completar (marcados en el contenido)
- WhatsApp general: el de Agustín Cavallieri. Email general: epicocreacion@gmail.com (`content/site.json`).
- **URL / dominio** en `content/site.json`.
- **Casos de éxito**: los 3 actuales son espacios reservados (`borrador: true`). Reemplazalos por casos reales con permiso del cliente.
- **Equipo**: nombres, roles y fotos.
- Logo: los PNG actuales salen de JPG chicos; si hay un SVG o un PNG grande, reemplazar `src/img/logo-epico.png` y `src/img/logo-e.png`.
- Revisar los textos de servicios, proceso y FAQ (son borradores).
- Política de privacidad y aviso de cookies si se activa la analítica.
- Perfil de Empresa en Google y Google Search Console.
