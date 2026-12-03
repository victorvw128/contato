const BASE = import.meta.env.VITE_API_URL || '/api';
const CLAVE_TOKEN = 'directorio:token';

export const obtenerToken = () => {
  try {
    return sessionStorage.getItem(CLAVE_TOKEN) || '';
  } catch {
    return '';
  }
};

export const guardarToken = (token) => {
  try {
    sessionStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Sin sessionStorage la sesión vive solo en memoria.
  }
};

export const borrarToken = () => {
  try {
    sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que limpiar.
  }
};

const solicitar = async (ruta, { metodo = 'GET', cuerpo, conAuth = false } = {}) => {
  const headers = {};

  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (conAuth) {
    const token = obtenerToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let respuesta;

  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    const error = new Error('No se pudo conectar con el servidor. Verifica que la API esté en marcha.');
    error.status = 0;
    throw error;
  }

  if (respuesta.status === 204) return null;

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = new Error(datos?.error || `Error ${respuesta.status}`);
    error.status = respuesta.status;
    throw error;
  }

  return datos;
};

export const api = {
  iniciarSesion: (credenciales) => solicitar('/auth/login', { metodo: 'POST', cuerpo: credenciales }),
  obtenerSesion: () => solicitar('/auth/me', { conAuth: true }),
  listarNegocios: () => solicitar('/negocios'),
  crearNegocio: (negocio) => solicitar('/negocios', { metodo: 'POST', cuerpo: negocio, conAuth: true }),
  actualizarNegocio: (id, negocio) =>
    solicitar(`/negocios/${id}`, { metodo: 'PUT', cuerpo: negocio, conAuth: true }),
  eliminarNegocio: (id) => solicitar(`/negocios/${id}`, { metodo: 'DELETE', conAuth: true }),
  calificarNegocio: (id, estrellas) =>
    solicitar(`/negocios/${id}/calificaciones`, { metodo: 'POST', cuerpo: { estrellas } }),
  restablecerNegocios: () => solicitar('/negocios/restablecer', { metodo: 'POST', conAuth: true }),
};
