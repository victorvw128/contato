# Directorio Local Interactivo

Aplicación React + Vite para un directorio de negocios, con backend Express y
base de datos SQLite.

## Estructura

- `src/`: frontend React (Vite + Tailwind CSS).
- `server/`: API REST con Express, JWT y SQLite.
- `server/data/directorio.db`: base de datos (se crea automáticamente).

## Puesta en marcha

```bash
# 1. Instalar dependencias del frontend
npm install

# 2. Instalar dependencias del backend
npm run api:install

# 3. Crear server/.env a partir de server/.env.example y ajustar credenciales

# 4. Arrancar la API (puerto 4000)
npm run api

# 5. En otra terminal, arrancar el frontend (puerto 5173)
npm run dev
```

El frontend usa el proxy de Vite: las peticiones a `/api` se envían a
`http://localhost:4000`.

## Acceso de administrador

Solo el administrador puede registrar, editar, eliminar y restablecer negocios.

- Usuario por defecto: `admin`
- Contraseña por defecto: `vyy081601`

El login lo valida el backend: la contraseña se guarda hasheada con bcrypt y la
sesión usa un token JWT. Las credenciales se configuran en `server/.env`
(`ADMIN_USER`, `ADMIN_PASSWORD`, `JWT_SECRET`).

> Cambia la contraseña y el `JWT_SECRET` antes de publicar el proyecto.

## API

| Método | Ruta | Acceso |
|---|---|---|
| `POST` | `/api/auth/login` | Público |
| `GET` | `/api/auth/me` | Admin |
| `GET` | `/api/negocios` | Público |
| `GET` | `/api/negocios/:id` | Público |
| `POST` | `/api/negocios` | Admin |
| `PUT` | `/api/negocios/:id` | Admin |
| `DELETE` | `/api/negocios/:id` | Admin |
| `POST` | `/api/negocios/:id/calificaciones` | Público |
| `POST` | `/api/negocios/restablecer` | Admin |

## Base de datos

Se usa **SQLite** mediante el módulo nativo `node:sqlite` de Node.js 24, sin
dependencias nativas que compilar. Para producción se recomienda **PostgreSQL**;
la lógica SQL es fácilmente portable.

## Producción

```bash
npm run build   # genera dist/
npm run api     # Express sirve dist/ y la API en el puerto 4000
```

Antes de publicar: cambia `ADMIN_PASSWORD` y `JWT_SECRET` en `server/.env`,
restablece CORS al dominio real y usa HTTPS. Para escalar o tener varias
instancias, migra la base de datos a PostgreSQL.

