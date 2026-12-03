import 'dotenv/config';

// En producción (Render + Neon) se usa PostgreSQL. Si no hay DATABASE_URL,
// se mantiene SQLite para desarrollo local sin configuración adicional.
const usarPostgres = Boolean(process.env.DATABASE_URL) || process.env.DB_DRIVER === 'postgres';

const modulo = usarPostgres
  ? await import('./db.postgres.js')
  : await import('./db.sqlite.js');

export const {
  db,
  pool,
  rutaDb,
  verificarConexion,
  listarNegocios,
  obtenerNegocio,
  crearNegocio,
  actualizarNegocio,
  eliminarNegocio,
  calificarNegocio,
  restablecerNegocios,
  buscarAdmin,
  inicializarBaseDeDatos,
  cerrarDb,
} = modulo;
