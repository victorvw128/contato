import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { datosIniciales } from './seedData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const rutaDb = process.env.DB_PATH
  ? resolve(process.cwd(), process.env.DB_PATH)
  : resolve(__dirname, '../data/directorio.db');

mkdirSync(dirname(rutaDb), { recursive: true });

export const db = new DatabaseSync(rutaDb);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS negocios (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    telefono TEXT NOT NULL,
    direccion TEXT NOT NULL DEFAULT '',
    horario TEXT NOT NULL DEFAULT '',
    descripcion TEXT NOT NULL DEFAULT '',
    calificacion REAL NOT NULL DEFAULT 0,
    resenas INTEGER NOT NULL DEFAULT 0,
    creado_en TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_negocios_categoria ON negocios(categoria);
`);

const filaANegocio = (fila) =>
  fila
    ? {
        ...fila,
        calificacion: Number(fila.calificacion),
        resenas: Number(fila.resenas),
      }
    : null;

export const listarNegocios = () =>
  db
    .prepare(
      `SELECT id, nombre, categoria, telefono, direccion, horario, descripcion, calificacion, resenas, creado_en
       FROM negocios
       ORDER BY calificacion DESC, resenas DESC, nombre COLLATE NOCASE ASC`
    )
    .all()
    .map(filaANegocio);

export const obtenerNegocio = (id) =>
  filaANegocio(db.prepare('SELECT * FROM negocios WHERE id = ?').get(id));

export const crearNegocio = (datos) => {
  const id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO negocios (id, nombre, categoria, telefono, direccion, horario, descripcion)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    datos.nombre,
    datos.categoria,
    datos.telefono,
    datos.direccion,
    datos.horario,
    datos.descripcion
  );

  return obtenerNegocio(id);
};

export const actualizarNegocio = (id, datos) => {
  const resultado = db
    .prepare(
      `UPDATE negocios
       SET nombre = ?, categoria = ?, telefono = ?, direccion = ?, horario = ?, descripcion = ?
       WHERE id = ?`
    )
    .run(
      datos.nombre,
      datos.categoria,
      datos.telefono,
      datos.direccion,
      datos.horario,
      datos.descripcion,
      id
    );

  if (resultado.changes === 0) return null;
  return obtenerNegocio(id);
};

export const eliminarNegocio = (id) =>
  db.prepare('DELETE FROM negocios WHERE id = ?').run(id).changes > 0;

export const calificarNegocio = (id, estrellas) =>
  filaANegocio(
    db
      .prepare(
        `UPDATE negocios
         SET calificacion = ((calificacion * resenas) + ?) / (resenas + 1),
             resenas = resenas + 1
         WHERE id = ?
         RETURNING *`
      )
      .get(estrellas, id)
  );

export const restablecerNegocios = () => {
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM negocios');
    const insertar = db.prepare(
      `INSERT INTO negocios (id, nombre, categoria, telefono, direccion, horario, descripcion, calificacion, resenas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const negocio of datosIniciales) {
      insertar.run(
        negocio.id,
        negocio.nombre,
        negocio.categoria,
        negocio.telefono,
        negocio.direccion,
        negocio.horario,
        negocio.descripcion,
        negocio.calificacion,
        negocio.resenas
      );
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return listarNegocios();
};

export const buscarAdmin = (usuario) =>
  db.prepare('SELECT id, usuario, password_hash FROM admins WHERE usuario = ?').get(usuario);

export const inicializarBaseDeDatos = () => {
  // Crea el administrador desde variables de entorno y actualiza su contraseña
  // si cambió. En producción conviene gestionar el secreto fuera del .env.
  const usuario = (process.env.ADMIN_USER || 'admin').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (process.env.NODE_ENV === 'production' && !password) {
    throw new Error('Configura ADMIN_PASSWORD antes de iniciar la API en producción.');
  }

  if (usuario && password) {
    const hash = bcrypt.hashSync(password, 12);
    db.prepare(
      `INSERT INTO admins (usuario, password_hash)
       VALUES (?, ?)
       ON CONFLICT(usuario) DO UPDATE SET password_hash = excluded.password_hash`
    ).run(usuario, hash);
  }

  const { total } = db.prepare('SELECT COUNT(*) AS total FROM negocios').get();
  if (Number(total) === 0) {
    restablecerNegocios();
  }
};

export const verificarConexion = async () => {
  db.prepare('SELECT 1').get();
};

export const cerrarDb = async () => {
  db.close();
};

export { rutaDb };
