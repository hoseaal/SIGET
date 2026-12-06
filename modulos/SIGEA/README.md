# SIGEA

Módulo de auditorías de SIGET. Cliente React/Vite en `client/` y API Express/Prisma en `server/`.

Incluye autenticación por roles, entes, expedientes con equipo asignado, solicitudes y
ratificación, cédulas, plantillas por tipo de auditoría, formatos del expediente y notificaciones
persistentes. Los roles `DIRECTOR`, `JEFE_DIVISION_GENERAL` y `SUPERVISOR` tienen visibilidad
global; el resto solo ve las auditorías donde está asignado.

## Desarrollo

```bash
# Backend (puerto 5005)
cd server
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev

# Cliente (puerto 5175)
cd ../client
npm install
npm run dev
```

El cliente usa `base: '/SIGEA/'` y el proxy de Vite envía `/api/sigea/*` a
`http://localhost:5005/api/*`.

Los archivos de cédulas, plantillas y formatos se guardan en `server/uploads/` (fuera de git) con
límite de 10 MB y tipos PDF, Word y Excel. El backend crea `uploads/cedulas`, `uploads/plantillas` y
`uploads/formatos` al iniciar; en producción esa carpeta debe persistir entre despliegues y tener
permisos de escritura para el usuario de PM2.

## Variables de entorno

Archivo `server/.env`:

```env
DATABASE_URL="mysql://usuario:contraseña@127.0.0.1:3306/sigea_db"
JWT_SECRET="clave-aleatoria-de-al-menos-32-caracteres"
PORT=5005

# Solo para el primer seed
DIRECTOR_NAME="Director SIGEA"
DIRECTOR_CI="12345678"
DIRECTOR_PASSWORD="contraseña-segura"
```

`JWT_SECRET` debe tener al menos 32 caracteres. `DIRECTOR_NAME`, `DIRECTOR_CI` y
`DIRECTOR_PASSWORD` se usan juntos para crear la cuenta inicial con `npm run db:seed`.

## Compilación del cliente

```bash
cd client
npm install
npm run lint
npm run build
```

El resultado queda en `client/dist/`.

## Producción con PM2

```bash
cd /var/www/SIGET/modulos/SIGEA/server
npm ci
npm run db:deploy
npm run db:seed    # opcional: crea la cuenta DIRECTOR inicial
npm run db:generate
npm prune --omit=dev
pm2 start src/index.js --name "api-sigea"
pm2 save
```

El CLI de Prisma es una dependencia de desarrollo; por eso las migraciones se aplican
antes de `npm prune --omit=dev`. El backend escucha en `127.0.0.1:5005` por defecto.

## Nginx

```nginx
# Cliente estático
location /SIGEA/ {
    alias /var/www/SIGET/modulos/SIGEA/client/dist/;
    index index.html;
    try_files $uri $uri/ /SIGEA/index.html;
}

# API con namespace propio para no chocar con /api de Bienes Muebles
location /api/sigea/ {
    proxy_pass http://127.0.0.1:5005/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

La barra final en `proxy_pass` es importante: `/api/sigea/auth/login` se reescribe a
`/api/auth/login` en el backend.

## Verificación

- `http://<servidor>/SIGEA/` carga el login.
- `GET /api/sigea/auth/me` responde `401` sin token.
- `pm2 status` muestra `api-sigea` en `online`.
- `npm test` del backend pasa.
