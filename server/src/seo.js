// Utilidades de SEO para las páginas públicas de cada negocio.
// El servidor inyecta título, descripción, canonical y datos estructurados
// en el HTML inicial, de modo que Google los vea sin ejecutar JavaScript.

const BASE_POR_DEFECTO = 'https://directorio-local-qvdd.onrender.com';

export const urlBase = () =>
  (process.env.SITE_URL || BASE_POR_DEFECTO).replace(/\/+$/, '');

/** Convierte un nombre en un slug apto para URL. */
export const slugify = (texto = '') =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '') || 'negocio';

export const rutaNegocio = (negocio) =>
  `/negocio/${encodeURIComponent(negocio.id)}/${slugify(negocio.nombre)}`;

export const urlNegocio = (negocio) => `${urlBase()}${rutaNegocio(negocio)}`;

const escaparHtml = (texto = '') =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escaparXml = (texto = '') =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Recorta un texto en un límite de caracteres sin cortar palabras. */
const recortar = (texto, limite) => {
  const limpio = String(texto).replace(/\s+/g, ' ').trim();
  if (limpio.length <= limite) return limpio;

  const corte = limpio.slice(0, limite);
  const ultimoEspacio = corte.lastIndexOf(' ');
  return `${(ultimoEspacio > 40 ? corte.slice(0, ultimoEspacio) : corte).trim()}…`;
};

const tipoNegocio = (categoria) => (categoria === 'Restaurante' ? 'Restaurant' : 'LocalBusiness');

const descripcionVacia = (texto) =>
  !texto || /^sin descripci[oó]n disponible\.?$/i.test(String(texto).trim());

const descripcionNegocio = (negocio) => {
  const categoria =
    negocio.categoria === 'Restaurante'
      ? 'Restaurante'
      : negocio.categoria === 'Tecnico'
        ? 'Servicio técnico'
        : 'Negocio';
  const limite = 160;
  const prefijo = 'Contacto El Pocito: ';
  const ubicacion = `${categoria} en El Pocito, Guayubín, Montecristi.`;

  if (!descripcionVacia(negocio.descripcion)) {
    const disponible = Math.max(40, limite - prefijo.length - ubicacion.length - 1);
    return recortar(
      `${prefijo}${recortar(negocio.descripcion.trim(), disponible)} ${ubicacion}`,
      limite
    );
  }

  const partes = [`${negocio.nombre}: ${ubicacion}`];
  const extras = [];

  if (negocio.horario?.trim() && !/^horario no especificado\.?$/i.test(negocio.horario.trim())) {
    extras.push(`Horario: ${negocio.horario.trim()}.`);
  }
  if (negocio.telefono?.trim()) {
    extras.push(`Tel: ${negocio.telefono.trim()}.`);
  }

  // Solo se agregan datos extra si caben completos, para no cortar etiquetas.
  for (const extra of extras) {
    if (`${prefijo}${partes.join(' ')} ${extra}`.length <= limite) {
      partes.push(extra);
    }
  }

  return recortar(`${prefijo}${partes.join(' ')}`, limite);
};

const reemplazarMeta = (html, atributo, nombre, contenido) => {
  const patron = new RegExp(
    `<meta\\s+${atributo}="${nombre}"\\s+content="[\\s\\S]*?"\\s*\\/?>`,
    'i'
  );
  return html.replace(
    patron,
    `<meta ${atributo}="${nombre}" content="${escaparHtml(contenido)}" />`
  );
};

const construirJsonLd = (negocio, url) => {
  const datos = {
    '@context': 'https://schema.org',
    '@type': tipoNegocio(negocio.categoria),
    name: negocio.nombre,
    description: negocio.descripcion?.trim() || undefined,
    telephone: negocio.telefono,
    url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: negocio.direccion || '',
      addressLocality: 'El Pocito',
      addressRegion: 'Montecristi',
      addressCountry: 'DO',
    },
    areaServed: {
      '@type': 'Place',
      name: 'El Pocito, Guayubín, Montecristi, República Dominicana',
    },
  };

  if (Number(negocio.resenas) > 0 && Number(negocio.calificacion) > 0) {
    datos.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(negocio.calificacion).toFixed(1),
      reviewCount: Number(negocio.resenas),
      bestRating: 5,
      worstRating: 1,
    };
  }

  if (negocio.horario?.trim()) {
    datos.openingHours = negocio.horario.trim();
  }

  const migas = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Contacto El Pocito',
        item: `${urlBase()}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: negocio.nombre,
        item: url,
      },
    ],
  };

  const serializar = (valor) => JSON.stringify(valor).replace(/</g, '\\u003c');

  return `<script type="application/ld+json">${serializar(datos)}</script>
    <script type="application/ld+json">${serializar(migas)}</script>`;
};

/**
 * Inyecta los metadatos de un negocio en el index.html compilado.
 * Si `negocio` es null (ruta desconocida), marca la página como noindex.
 */
export const renderizarIndex = (html, negocio) => {
  if (!negocio) {
    return html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      '<meta name="robots" content="noindex, follow" />'
    );
  }

  const titulo = `${negocio.nombre} | Contacto El Pocito`;
  const descripcion = descripcionNegocio(negocio);
  const url = urlNegocio(negocio);

  let salida = html;
  salida = salida.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escaparHtml(titulo)}</title>`);
  salida = reemplazarMeta(salida, 'name', 'description', descripcion);
  salida = salida.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escaparHtml(url)}" />`
  );
  salida = reemplazarMeta(salida, 'property', 'og:url', url);
  salida = reemplazarMeta(salida, 'property', 'og:title', titulo);
  salida = reemplazarMeta(salida, 'property', 'og:description', descripcion);
  salida = reemplazarMeta(salida, 'name', 'twitter:title', titulo);
  salida = reemplazarMeta(salida, 'name', 'twitter:description', descripcion);

  salida = salida.replace('</head>', `${construirJsonLd(negocio, url)}\n  </head>`);

  const contenidoTexto = [
    `<h1>${escaparHtml(negocio.nombre)}</h1>`,
    negocio.descripcion?.trim() ? `<p>${escaparHtml(negocio.descripcion.trim())}</p>` : '',
    negocio.direccion?.trim() ? `<p>Dirección: ${escaparHtml(negocio.direccion.trim())}</p>` : '',
    negocio.telefono ? `<p>Teléfono: ${escaparHtml(negocio.telefono)}</p>` : '',
    negocio.horario?.trim() ? `<p>Horario: ${escaparHtml(negocio.horario.trim())}</p>` : '',
    `<p><a href="${escaparHtml(urlBase())}/">Volver al directorio</a></p>`,
  ]
    .filter(Boolean)
    .join('\n      ');

  const noscript = `<noscript>
      ${contenidoTexto}
    </noscript>`;

  return salida.replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscript}`);
};

/** Genera el sitemap.xml con la página principal y cada negocio. */
export const generarSitemap = (negocios = []) => {
  const hoy = new Date().toISOString().slice(0, 10);
  const base = urlBase();

  const entradas = [
    `  <url>
    <loc>${escaparXml(`${base}/`)}</loc>
    <lastmod>${hoy}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`,
    ...negocios.map(
      (negocio) => `  <url>
    <loc>${escaparXml(urlNegocio(negocio))}</loc>
    <lastmod>${hoy}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entradas.join('\n')}
</urlset>
`;
};
