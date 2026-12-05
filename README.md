# Contacto El Pocito

Directorio de negocios y servicios de **El Pocito, Guayubín, Montecristi**
(República Dominicana). Aplicación React + Vite con backend Express,
autenticación JWT y base de datos **SQLite en local / PostgreSQL en producción**.

## Estructura

- `src/`: frontend React (Vite + Tailwind CSS).
- `server/`: API REST con Express y JWT.
- `server/src/db.js`: elige automáticamente el motor de base de datos.
- `server/src/db.sqlite.js`: implementación local (sin configurar).
- `server/src/db.postgres.js`: implementación para Neon/PostgreSQL.
- `server/src/seo.js`: metadatos por negocio, `sitemap.xml` y datos estructurados.
- `server/data/directorio.db`: base SQLite local (se crea sola, no se sube a git).

## Puesta en marcha (local, sin configurar base de datos)

```bash
# 1. Instalar dependencias del frontend y del backend
npm install
npm run api:install

# 2. Arrancar la API (puerto 4000)
npm run api

# 3. En otra terminal, arrancar el frontend (puerto 5173)
npm run dev
```

Si no hay `DATABASE_URL`, el backend usa SQLite y crea los 6 negocios de ejemplo
automáticamente. El frontend usa el proxy de Vite: `/api` → `http://localhost:4000`.

Para probar PostgreSQL en local, define `DATABASE_URL` en `server/.env` y usa
`DB_SSL=disable` si es un PostgreSQL local.

## Acceso de administrador

Solo el administrador puede registrar, editar, eliminar y restablecer negocios.

- Usuario por defecto: `admin`
- Contraseña por defecto: `vyy081601`

El login lo valida el backend: la contraseña se guarda hasheada con bcrypt y la
sesión usa un token JWT. Se configuran con `ADMIN_USER`, `ADMIN_PASSWORD` y
`JWT_SECRET` en `server/.env` (o en las variables de entorno del host).

> Cambia la contraseña y el `JWT_SECRET` antes de publicar.

## API

| Método | Ruta | Acceso |
|---|---|---|
| `POST` | `/api/auth/login` | Público |
| `GET` | `/api/auth/me` | Admin |
| `GET` | `/api/health` | Público |
| `GET` | `/api/negocios` | Público |
| `GET` | `/api/negocios/:id` | Público |
| `POST` | `/api/negocios` | Admin |
| `PUT` | `/api/negocios/:id` | Admin |
| `DELETE` | `/api/negocios/:id` | Admin |
| `POST` | `/api/negocios/:id/calificaciones` | Público |
| `POST` | `/api/negocios/restablecer` | Admin |

## Páginas públicas y SEO

Cada negocio tiene una URL propia y compartible, por ejemplo:

```text
/negocio/seed-2/ferreteria-el-tornillo
```

El servidor inyecta en el HTML inicial el título, la descripción, el canonical
y los datos estructurados (`LocalBusiness` y `BreadcrumbList`), y publica un
`sitemap.xml` dinámico en `/sitemap.xml`. La portada sigue funcionando como SPA
y los enlaces de cada tarjeta apuntan a su página pública.

`SITE_URL` define el dominio usado en canonical, Open Graph y sitemap. Si no se
define, se usa `https://directorio-local-qvdd.onrender.com`.

## Despliegue gratuito: GitHub + Render + Neon

GitHub guarda el código; Render ejecuta la app y Neon proporciona la PostgreSQL persistente.
GitHub Pages **no puede** ejecutar este backend.

### 1. Subir a GitHub

```bash
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git branch -M main
git push -u origin main
```

### 2. Crear la base de datos en Neon

1. Crea un proyecto en [neon.tech](https://neon.tech).
2. Copia la *connection string* (`postgresql://...`).
3. La base se crea sola: el servidor ejecuta `CREATE TABLE IF NOT EXISTS` al arrancar.

### 3. Crear el Web Service en Render

1. [render.com](https://render.com) → **New + > Web Service**.
2. Conecta el repo de GitHub.
3. Configura:

   - **Build Command**: `npm run build:full`
   - **Start Command**: `npm start`

4. Variables de entorno:

   | Variable | Valor |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | cadena de Neon |
   | `JWT_SECRET` | secreto largo y aleatorio |
   | `ADMIN_USER` | `admin` |
   | `ADMIN_PASSWORD` | contraseña segura |
   | `JWT_EXPIRES_IN` | `8h` |
   | `SITE_URL` | `https://TU-APP.onrender.com` (para canonical y sitemap) |
   | `CORS_ORIGIN` | `https://TU-APP.onrender.com` (opcional; API y web están juntas) |

5. Despliega. Express sirve `dist/` y la API en el mismo puerto.

### 4. Verificar

- `https://TU-APP.onrender.com/api/health` → `{ "ok": true, ... }`
- Inicia sesión como admin y crea un negocio de prueba.
- Reinicia el servicio: los datos deben seguir ahí (Neon es persistente).

> En el plan gratuito de Render el servicio se duerme tras ~15 min sin uso;
> la primera petición puede tardar unos segundos mientras arranca.
