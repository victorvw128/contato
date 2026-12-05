import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { firmarToken, requiereAdmin } from './auth.js';
import { validarNegocio } from './validation.js';
import { generarSitemap, renderizarIndex } from './seo.js';
import {
  actualizarNegocio,
  buscarAdmin,
  calificarNegocio,
  cerrarDb,
  crearNegocio,
  eliminarNegocio,
  inicializarBaseDeDatos,
  listarNegocios,
  obtenerNegocio,
  restablecerNegocios,
  rutaDb,
  verificarConexion,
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

// Envuelve las rutas async para que los errores lleguen al middleware final.
const rutaAsync = (controlador) => (req, res, next) =>
  Promise.resolve(controlador(req, res, next)).catch(next);

await inicializarBaseDeDatos();

// ---------- Salud ----------
app.get('/api/health', async (_req, res) => {
  try {
    await verificarConexion();
    return res.json({ ok: true, servicio: 'directorio-local-api' });
  } catch {
    return res.status(503).json({ ok: false, error: 'Base de datos no disponible.' });
  }
});

// ---------- Autenticación ----------
app.post(
  '/api/auth/login',
  limitadorLogin,
  rutaAsync(async (req, res) => {
    const usuario = String(req.body?.usuario || '').trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!usuario || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña son obligatorios.' });
    }

    const admin = await buscarAdmin(usuario);
    const esValido = admin ? await bcrypt.compare(password, admin.password_hash) : false;

    if (!esValido) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    return res.json({ token: firmarToken(admin.usuario), usuario: admin.usuario });
  })
);

app.get('/api/auth/me', requiereAdmin, (req, res) => {
  res.json({ usuario: req.admin.usuario });
});

// ---------- Negocios ----------
app.get(
  '/api/negocios',
  rutaAsync(async (_req, res) => {
    res.json(await listarNegocios());
  })
);

app.get(
  '/api/negocios/:id',
  rutaAsync(async (req, res) => {
    const negocio = await obtenerNegocio(req.params.id);
    if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
    return res.json(negocio);
  })
);

app.post(
  '/api/negocios',
  requiereAdmin,
  rutaAsync(async (req, res) => {
    const { errores, datos } = validarNegocio(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ error: errores[0], errores });
    }

    const negocio = await crearNegocio(datos);
    return res.status(201).json(negocio);
  })
);

app.put(
  '/api/negocios/:id',
  requiereAdmin,
  rutaAsync(async (req, res) => {
    const { errores, datos } = validarNegocio(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ error: errores[0], errores });
    }

    const negocio = await actualizarNegocio(req.params.id, datos);
    if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
    return res.json(negocio);
  })
);

app.delete(
  '/api/negocios/:id',
  requiereAdmin,
  rutaAsync(async (req, res) => {
    const eliminado = await eliminarNegocio(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Negocio no encontrado.' });
    return res.status(204).end();
  })
);

// ---------- Calificaciones ----------
app.post(
  '/api/negocios/:id/calificaciones',
  limitadorCalificaciones,
  rutaAsync(async (req, res) => {
    const estrellas = Number(req.body?.estrellas);

    if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) {
      return res.status(400).json({ error: 'La calificación debe ser un número entero entre 1 y 5.' });
    }

    const negocio = await calificarNegocio(req.params.id, estrellas);
    if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado.' });
    return res.json(negocio);
  })
);

// ---------- Administración ----------
app.post(
  '/api/negocios/restablecer',
  requiereAdmin,
  rutaAsync(async (_req, res) => {
    res.json(await restablecerNegocios());
  })
);

// ---------- 404 de la API ----------
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

// ---------- Frontend compilado (producción) ----------
const carpetaDist = resolve(__dirname, '../../dist');
if (existsSync(carpetaDist)) {
  const rutaIndice = join(carpetaDist, 'index.html');
  // Se lee una sola vez: en producción el build no cambia sin reiniciar.
  const htmlIndice = readFileSync(rutaIndice, 'utf8');
  const enviarIndice = (res, negocio, estado = 200) =>
    res.status(estado).type('html').send(renderizarIndex(htmlIndice, negocio));

  // Sitemap dinámico: incluye la portada y una URL por cada negocio.
  app.get(
    '/sitemap.xml',
    rutaAsync(async (_req, res) => {
      const negocios = await listarNegocios();
      res.type('application/xml').send(generarSitemap(negocios));
    })
  );

  // Página pública de cada negocio con metadatos propios para Google.
  app.get(
    '/negocio/:id',
    rutaAsync(async (req, res) => {
      const negocio = await obtenerNegocio(req.params.id);
      return enviarIndice(res, negocio, negocio ? 200 : 404);
    })
  );

  app.get(
    '/negocio/:id/:slug',
    rutaAsync(async (req, res) => {
      const negocio = await obtenerNegocio(req.params.id);
      return enviarIndice(res, negocio, negocio ? 200 : 404);
    })
  );

  app.use(express.static(carpetaDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return enviarIndice(res, null);
  });
}

// ---------- Errores ----------
app.use((error, _req, res, _next) => {
  console.error('[API] Error inesperado:', error);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Error interno del servidor.' });
});

const servidor = app.listen(PUERTO, () => {
  console.log(`\n✅ API de Contacto El Pocito en http://localhost:${PUERTO}`);
  console.log(`   Base de datos: ${rutaDb}`);
  console.log(`   Admin: ${(process.env.ADMIN_USER || 'admin').toLowerCase()}\n`);
});

const apagar = () => {
  servidor.close(async () => {
    await cerrarDb();
    process.exit(0);
  });
};

process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);
