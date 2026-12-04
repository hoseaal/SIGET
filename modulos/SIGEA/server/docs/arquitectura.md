# Backend SIGEA: autenticación, entes, auditorías y solicitudes

El backend está escrito en JavaScript y se ejecuta directamente con Node.js; no necesita transpilarse.
`npm run dev` usa el modo watch de Node.js y `npm start` inicia la aplicación.

## Alcance actual

La API expone autenticación y los módulos del MVP de auditorías:

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/register` | Público; asigna siempre el rol `ASISTENTE_ADMINISTRATIVO` |
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/me` | Requiere un encabezado Authorization con el esquema Bearer y el token |
| PUT | `/api/auth/profile` | Token + DIRECTOR, JEFE_DIVISION_GENERAL o SUPERVISOR; actualiza solo el nombre propio |
| PUT | `/api/auth/password` | Cualquier usuario autenticado; valida la contraseña actual |
| GET | `/api/users` | DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR |
| POST/PUT | `/api/users` | DIRECTOR y JEFE_DIVISION_GENERAL |
| DELETE | `/api/users/:id` | DIRECTOR |
| PUT | `/api/users/:id/password` | DIRECTOR y JEFE_DIVISION_GENERAL |
| POST | `/api/entes` | Token + rol con permiso de escritura |
| GET | `/api/entes` | Requiere token |
| PUT | `/api/entes/:id` | Token + rol con permiso de escritura |
| DELETE | `/api/entes/:id` | DIRECTOR y JEFE_DIVISION_GENERAL |
| POST | `/api/auditorias` | Token + rol con permiso de escritura |
| GET | `/api/auditorias?status=&entityId=&typeId=` | Requiere token |
| PUT | `/api/auditorias/:id` | Token + rol con permiso de escritura |
| DELETE | `/api/auditorias/:id` | DIRECTOR y JEFE_DIVISION_GENERAL |
| GET/POST/DELETE | `/api/auditorias/:id/team` | Lectura autenticada; escritura DIRECTOR, JEFE y SUPERVISOR |
| GET/POST | `/api/auditoria-types` | Lectura autenticada; alta DIRECTOR y JEFE |
| POST | `/api/solicitudes` | Token + rol con permiso de creación |
| GET | `/api/solicitudes?auditId=&status=` | Requiere token |
| PUT | `/api/solicitudes/detalles/:id/responder` | Token + rol con permiso de respuesta |
| POST | `/api/solicitudes/detalles/:id/ratificar` | DIRECTOR, JEFE, SUPERVISOR y ABOGADO |
| GET/POST/PUT/DELETE | `/api/cedulas?auditId=` | Lectura autenticada; escritura según matriz |

El registro recibe `name`, `ci` y `password`. El inicio de sesión devuelve `{ token, user }`.
La entrada se valida con Zod en `src/schemas/auth.schema.js`; los esquemas normalizan el nombre
y la cédula, validan el tamaño UTF-8 de la contraseña y rechazan campos extra con `.strict()`.
Los controladores HTTP están en `src/controllers/auth.controller.js`; la lógica de cuenta,
contraseñas y JWT está en `src/services/auth.service.js`. El middleware de sesión está en
`src/middleware/auth.middleware.js`.

### Autorización por rol

`authenticate` valida el JWT y recarga el rol desde la base de datos en `request.authUser`.
`authorize(...roles)` responde `403` cuando el rol no está permitido. La matriz aplicada es:

| Módulo | DIRECTOR | JEFE_DIVISION_GENERAL | SUPERVISOR | ABOGADO | ANALISTA_ADMINISTRATIVO | AUDITOR | ASISTENTE_ADMINISTRATIVO | AUXILIAR_OFICINA |
|---|---|---|---|---|---|---|---|---|
| Usuarios | CRUD | V·C·E | V | — | — | — | — | — |
| Entes | CRUD | CRUD | V·C·E | V | V·C·E | V | V | V |
| Auditorías | CRUD | CRUD | V·C·E | V·C·E | V·C·E | V·E | V | V |
| Solicitudes | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R | V·R | V·R | V |
| Cédulas | CRUD | CRUD | V·C·E·X | V·C·E | V·C | V·C | V | V |

(V=ver, C=crear, E=editar, X=eliminar, R=responder, T=ratificar)

La matriz vive en `src/config/permissions.js` y las rutas usan `authorize(...PERMISSIONS.modulo.accion)`.
Una prueba en `src/config/permissions.test.js` compara esa matriz con la del cliente
(`client/src/utils/permissions.js`) para detectar desalineaciones.

### Usuarios

`src/schemas/user.schema.js` reutiliza `ciSchema`, `passwordSchema` y `userRolSchema` de
autenticación. `src/services/user.service.js` nunca devuelve la contraseña, permite asignar
cualquier rol, evita que una cuenta se elimine a sí misma y traduce `P2002` (cédula duplicada) y
`P2003` (auditorías asignadas) a `409`. El registro público se mantiene limitado a
`ASISTENTE_ADMINISTRATIVO`; la creación de cuentas con rol se hace por `/api/users`.

### Tipos de auditoría y cédulas

`/api/auditoria-types` expone el catálogo usado por el formulario de expedientes.
`src/services/cedula.service.js` gestiona los metadatos (`auditId`, `code`, `description`,
`pdfPath`) y valida que la auditoría exista. La carga de archivos PDF no forma parte del MVP.

### Equipo de auditoría y filtros

`/api/auditorias/:id/team` administra `UsuarioAuditoria` (roles `COORDINADOR`, `AUDITOR`,
`ASISTENTE`, `SUPERVISOR`) e impide duplicar un usuario en la misma auditoría. Los listados
aceptan filtros opcionales validados con Zod: auditorías por `status`, `entityId` y `typeId`;
solicitudes por `auditId` y `status`; cédulas por `auditId`.

### Entes

`src/schemas/ente.schema.js` valida `name` y `rif` obligatorios, y `acronym`, `authority`,
`phone` (hasta 11 caracteres) y `address` opcionales. El controlador `src/controllers/ente.controller.js` delega en
`src/services/ente.service.js`: `GET` lista por nombre; `PUT` acepta actualizaciones parciales;
`DELETE` responde 409 con "No se puede eliminar porque tiene auditorías asociadas" cuando Prisma
devuelve la violación de clave foránea (`P2003`).

### Auditorías

`src/schemas/auditoria.schema.js` valida `auditNumber`, `entityId` y `typeId`, fechas opcionales
y el enum `StatusAuditoria`. La lógica vive en `src/services/auditoria.service.js`: `GET` incluye
`ente` y `tipo`; `PUT` permite cambiar `status`, `endDate` y el resto de campos, validando que
`endDate` no sea anterior a `startDate`.

### Solicitudes

`src/services/businessDays.service.js` expone `addBusinessDays(startDate, businessDays)`, que avanza
día por día saltando sábados y domingos; el día de emisión no se cuenta. La lógica de
`src/services/solicitud.service.js` se apoya en ese servicio: `POST /api/solicitudes` calcula
`dueDate` y crea la `Solicitud` con sus `DetalleSolicitud` en un `create` anidado, asignando la misma
fecha de vencimiento a cada detalle. `GET` incluye la auditoría (con ente y tipo), los detalles, sus
respuestas y ratificaciones. Responder crea la `Respuesta` y marca el detalle como `RESPONDIDA` en una
transacción. Ratificar crea las ratificaciones 1 y 2 (detalle `RATIFICADA`); al intentar una tercera,
el detalle pasa a `DERIVADA` sin crear un registro nuevo. En ambas operaciones,
`src/utils/solicitudStatus.js` recalcula y persiste el estado agregado de la `Solicitud`: todos los
detalles vencidos → `VENCIDA`; pendientes o vencidos → `EN_ESPERA`; todos derivados → `DERIVADA`;
algún respondido → `RESPONDIDA`; en otro caso → `RATIFICADA`.

Los controladores son delgados: validan el ID de ruta con `parsePositiveInteger`, verifican el cuerpo
con `isRecord` y delegan la validación Zod (`parseOrThrow`) y la lógica en los servicios.

Las pruebas de los esquemas se ejecutan con `npm test` (`node:test`).

## Patrón de un endpoint nuevo

Todo endpoint nuevo sigue los mismos pasos usados en autenticación:

1. **Modelo**: definir o reutilizar el modelo en `prisma/schema.prisma`; si hay cambios de esquema,
   crear la migración (`npm run db:migrate`) y ejecutar `npm run db:generate`.
2. **Esquema**: crear `src/schemas/<recurso>.schema.js` con Zod, objetos `.strict()` y subesquemas
   reutilizables (p. ej. `ciSchema`, `userRolSchema`).
3. **Pruebas del esquema**: crear `src/schemas/<recurso>.schema.test.js` con `node:test` y añadirlo
   al script `test` de `package.json`.
4. **Servicio**: crear `src/services/<recurso>.service.js`; validar con `parseOrThrow`, contener la
   lógica de negocio y lanzar errores con `HttpError`.
5. **Controlador**: crear `src/controllers/<recurso>.controller.js` delgado: verificar el cuerpo con
   `isRecord`, llamar al servicio y manejar errores con `sendControllerError`.
6. **Ruta**: crear `src/routes/<recurso>.routes.js` con `Router`; aplicar `authenticate` (y autorización
   por rol) donde la operación lo requiera.
7. **Montaje**: importar y montar el router en `src/index.js`; actualizar `docs/` (`agent.md`,
   `arquitectura.md`, `plan_desarrollo.md`).

Flujo de una petición: ruta → controlador → servicio → esquema Zod / Prisma → respuesta JSON.

## Persistencia y datos existentes

Prisma y la base de datos existentes se conservan. El esquema y las migraciones incluyen los
modelos de catálogos, auditorías y solicitudes usados por los módulos actuales. No se borraron
tablas ni registros. El seeder solo permite crear la cuenta inicial DIRECTOR:
configura `DIRECTOR_NAME`, `DIRECTOR_CI` y `DIRECTOR_PASSWORD` en `.env` y ejecuta
`npm run db:seed`.

## Seguridad

- Las contraseñas se almacenan con bcrypt; nunca se devuelven en respuestas.
- Los tokens JWT duran 8 horas y `JWT_SECRET` debe tener al menos 32 caracteres aleatorios.
- Las cuentas creadas mediante registro reciben un rol básico; el cliente no puede enviar un rol.
- Todos los endpoints de entes, auditorías y solicitudes aplican el middleware `authenticate`.
