import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { datosIniciales } from './seedData.js';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no configurada. Define la cadena de conexión de PostgreSQL/Neon.');
}

const sslDesactivado = ['0', 'false', 'no', 'disable'].includes(
  String(process.env.DB_SSL || '').toLowerCase()
);

export const pool = new Pool({
  connectionString,
  // Neon usa TLS. DB_SSL=disable permite conectarse a un PostgreSQL local.
  ssl: sslDesactivado ? undefined : { rejectUnauthorized: false },
  max: Number(process.env.DB_POOL_MAX) || 5,
  connectionTimeoutMillis: 15000,
});

export const rutaDb = (() => {
  try {
    const url = new URL(connectionString);
    return `PostgreSQL en ${url.hostname}${url.pathname}`;
  } catch {
    return 'PostgreSQL (DATABASE_URL)';
  }
})();

export const verificarConexion = async () => {
  await pool.query('SELECT 1');
};

const filaANegocio = (fila) =>
  fila
    ? {
        ...fila,
        calificacion: Number(fila.calificacion),
        resenas: Number(fila.resenas),
      }
    : null;

const inicializarEsquema = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      usuario TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS negocios (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      categoria TEXT NOT NULL,
      telefono TEXT NOT NULL,
      direccion TEXT NOT NULL DEFAULT '',
      horario TEXT NOT NULL DEFAULT '',
      descripcion TEXT NOT NULL DEFAULT '',
      calificacion DOUBLE PRECISION NOT NULL DEFAULT 0,
      resenas INTEGER NOT NULL DEFAULT 0,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_negocios_categoria ON negocios(categoria)
  `);
};

export const listarNegocios = async () => {
  const { rows } = await pool.query(`
    SELECT id, nombre, categoria, telefono, direccion, horario, descripcion, calificacion, resenas, creado_en
    FROM negocios
    ORDER BY calificacion DESC, resenas DESC, LOWER(nombre) ASC
  `);
  return rows.map(filaANegocio);
};

export const obtenerNegocio = async (id) => {
  const { rows } = await pool.query('SELECT * FROM negocios WHERE id = $1', [id]);
  return filaANegocio(rows[0]);
};

export const crearNegocio = async (datos) => {
  const id = crypto.randomUUID();

  const { rows } = await pool.query(
    `INSERT INTO negocios (id, nombre, categoria, telefono, direccion, horario, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      id,
      datos.nombre,
      datos.categoria,
      datos.telefono,
      datos.direccion,
      datos.horario,
      datos.descripcion,
    ]
  );

  return filaANegocio(rows[0]);
};

export const actualizarNegocio = async (id, datos) => {
  const { rows, rowCount } = await pool.query(
    `UPDATE negocios
     SET nombre = $1, categoria = $2, telefono = $3, direccion = $4, horario = $5, descripcion = $6
     WHERE id = $7
     RETURNING *`,
    [
      datos.nombre,
      datos.categoria,
      datos.telefono,
      datos.direccion,
      datos.horario,
      datos.descripcion,
      id,
    ]
  );

  if (rowCount === 0) return null;
  return filaANegocio(rows[0]);
};

export const eliminarNegocio = async (id) => {
  const resultado = await pool.query('DELETE FROM negocios WHERE id = $1', [id]);
  return resultado.rowCount > 0;
};

export const calificarNegocio = async (id, estrellas) => {
  const { rows } = await pool.query(
    `UPDATE negocios
     SET calificacion = ((calificacion * resenas) + $1) / (resenas + 1),
         resenas = resenas + 1
     WHERE id = $2
     RETURNING *`,
    [estrellas, id]
  );

  return filaANegocio(rows[0]);
};

export const restablecerNegocios = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM negocios');

    const insertar = `
      INSERT INTO negocios (id, nombre, categoria, telefono, direccion, horario, descripcion, calificacion, resenas)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `;

    for (const negocio of datosIniciales) {
      await client.query(insertar, [
        negocio.id,
        negocio.nombre,
        negocio.categoria,
        negocio.telefono,
        negocio.direccion,
        negocio.horario,
        negocio.descripcion,
        negocio.calificacion,
        negocio.resenas,
      ]);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return listarNegocios();
};

export const buscarAdmin = async (usuario) => {
  const { rows } = await pool.query(
    'SELECT id, usuario, password_hash FROM admins WHERE usuario = $1',
    [usuario]
  );
  return rows[0];
};

export const inicializarBaseDeDatos = async () => {
  await inicializarEsquema();

  const usuario = (process.env.ADMIN_USER || 'admin').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (process.env.NODE_ENV === 'production' && !password) {
    throw new Error('Configura ADMIN_PASSWORD antes de iniciar la API en producción.');
  }

  if (usuario && password) {
    const hash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO admins (usuario, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (usuario) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [usuario, hash]
    );
  }

  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM negocios');
  if (Number(rows[0].total) === 0) {
    await restablecerNegocios();
  }
};

export const cerrarDb = async () => {
  await pool.end();
};
