import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { firmarToken, requiereAdmin } from './auth.js';
import { validarNegocio } from './validation.js';
import {
  actualizarNegocio,
  buscarAdmin,
  calificarNegocio,
  crearNegocio,
  eliminarNegocio,
  inicializarBaseDeDatos,
  listarNegocios,
  obtenerNegocio,
  restablecerNegocios,
  rutaDb,
} from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PUERTO = Number(process.env.PORT) || 4000;

const origenesPermitidos = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origen) => origen.trim()).filter(Boolean)
  : null;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(
  cors(
    origenesPermitidos
      ? {
          origin(origin, callback) {
            // Permite herramientas sin Origin (curl, health checks) y orígenes explícitos.
            if (!origin || origenesPermitidos.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error('Origen no permitido por CORS'));
          },
        }
      : undefined
  )
);
app.use(express.json({ limit: '200kb' }));

const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de acceso. Espera 15 minutos.' },
});

const limitadorCalificaciones = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas calificaciones desde esta red. Inténtalo más tarde.' },
});

inicializarBaseDeDatos();

// ---------- Salud ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, servicio: 'directorio-local-api' });
});

// ---------- Autenticación ----------
app.post('/api/auth/login', limitadorLogin, async (req, res) => {
  try {
    const usuario = String(req.body?.usuario || '').trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!usuario || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña son obligatorios.' });
    }

    const admin = buscarAdmin(usuario);
    const esValido = admin ? await bcrypt.compare(password, admin.password_hash) : false;

    if (!esValido) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    return res.json({ token: firmarToken(admin.usuario), usuario: admin.usuario });
  } catch (error) {
    console.error('[API] Error en login:', error);
    return res.status(500).json({ error: 'No se pudo procesar el inicio de sesión.' });
  }
});

app.get('/api/auth/me', requiereAdmin, (req, res) => {
  res.json({ usuario: req.admin.usuario });
});

// ---------- Negocios ----------
app.get('/api/negocios', (_req, res) => {
  res.json(listarNegocios());
});

app.get('/api/negocios/:id', (req, res) => {
  const negocio = obtenerNegocio(req.params.id);
  if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
  return res.json(negocio);
});

app.post('/api/negocios', requiereAdmin, (req, res) => {
  const { errores, datos } = validarNegocio(req.body);
  if (errores.length > 0) {
    return res.status(400).json({ error: errores[0], errores });
  }

  const negocio = crearNegocio(datos);
  return res.status(201).json(negocio);
});

app.put('/api/negocios/:id', requiereAdmin, (req, res) => {
  const { errores, datos } = validarNegocio(req.body);
  if (errores.length > 0) {
    return res.status(400).json({ error: errores[0], errores });
  }

  const negocio = actualizarNegocio(req.params.id, datos);
  if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
  return res.json(negocio);
});

app.delete('/api/negocios/:id', requiereAdmin, (req, res) => {
  const eliminado = eliminarNegocio(req.params.id);
  if (!eliminado) return res.status(404).json({ error: 'Negocio no encontrado.' });
  return res.status(204).end();
});

// ---------- Calificaciones ----------
app.post('/api/negocios/:id/calificaciones', limitadorCalificaciones, (req, res) => {
  const estrellas = Number(req.body?.estrellas);

  if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) {
    return res.status(400).json({ error: 'La calificación debe ser un número entero entre 1 y 5.' });
  }

  const negocio = calificarNegocio(req.params.id, estrellas);
  if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
  return res.json(negocio);
});

// ---------- Administración ----------
app.post('/api/negocios/restablecer', requiereAdmin, (_req, res) => {
  res.json(restablecerNegocios());
});

// ---------- 404 de la API ----------
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

// ---------- Frontend compilado (producción) ----------
const carpetaDist = resolve(__dirname, '../../dist');
if (existsSync(carpetaDist)) {
  app.use(express.static(carpetaDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(join(carpetaDist, 'index.html'));
  });
}

// ---------- Errores ----------
app.use((error, _req, res, _next) => {
  console.error('[API] Error inesperado:', error);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Error interno del servidor.' });
});

app.listen(PUERTO, () => {
  console.log(`\n✅ API del Directorio Local en http://localhost:${PUERTO}`);
  console.log(`   Base de datos SQLite: ${rutaDb}`);
  console.log(`   Admin: ${(process.env.ADMIN_USER || 'admin').toLowerCase()}\n`);
});
