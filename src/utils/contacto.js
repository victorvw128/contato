const soloDigitos = (telefono = '') => telefono.replace(/\D/g, '');

/**
 * Construye un enlace de WhatsApp válido.
 * República Dominicana usa el código +1. Si el número ya viene con el
 * código de país (11 dígitos) no se vuelve a agregar.
 */
export const construirWaUrl = (telefono, nombre) => {
  const digitos = soloDigitos(telefono);
  const conCodigo = digitos.length >= 11 ? digitos : `1${digitos}`;
  const texto = `Hola ${nombre}, vi su contacto en el Directorio Local y quisiera consultar un servicio.`;

  return `https://wa.me/${conCodigo}?text=${encodeURIComponent(texto)}`;
};

/** Normaliza texto para búsquedas: sin acentos, minúsculas y sin espacios extra. */
export const normalizarTexto = (texto = '') =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Convierte un nombre en un slug apto para URL (igual que en el servidor). */
export const slugify = (texto = '') =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '') || 'negocio';

/** Ruta pública y compartible de un negocio. */
export const rutaNegocio = (negocio) =>
  `/negocio/${encodeURIComponent(negocio.id)}/${slugify(negocio.nombre)}`;

/** Extrae el id del negocio desde una ruta /negocio/:id/:slug. */
export const idDesdeRuta = (ruta = '') => {
  const coincidencia = ruta.match(/^\/negocio\/([^/]+)/);
  return coincidencia ? decodeURIComponent(coincidencia[1]) : null;
};
