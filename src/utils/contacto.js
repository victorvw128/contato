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
