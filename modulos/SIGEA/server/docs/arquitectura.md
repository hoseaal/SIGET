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
| GET | `/api/users/options` | Cualquier usuario autenticado; solo `id`, `name`, `ci` y `rol` |
| POST/PUT | `/api/users` | DIRECTOR y JEFE_DIVISION_GENERAL |
| DELETE | `/api/users/:id` | DIRECTOR |
| PUT | `/api/users/:id/password` | DIRECTOR y JEFE_DIVISION_GENERAL |
| POST | `/api/entes` | Token + rol con permiso de escritura |
| GET | `/api/entes` | Requiere token |
| PUT | `/api/entes/:id` | Token + rol con permiso de escritura |
| DELETE | `/api/entes/:id` | DIRECTOR y JEFE_DIVISION_GENERAL |
| POST | `/api/auditorias` | Solo DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR; acepta `team[]` |
| GET | `/api/auditorias?status=&entityId=&typeId=` | Requiere token; los roles operativos solo ven auditorías asignadas |
| GET | `/api/auditorias/mine?status=&entityId=&typeId=` | Requiere token; auditorías donde el usuario está asignado, con filtros opcionales |
| GET | `/api/auditorias/:id` | Requiere token; acceso global o asignación |
| PUT | `/api/auditorias/:id` | Token + rol con permiso de escritura y acceso a la auditoría |
| DELETE | `/api/auditorias/:id` | DIRECTOR y JEFE_DIVISION_GENERAL; body `{ password }`; cascada total |
| GET/POST/DELETE | `/api/auditorias/:id/team` | Lectura autenticada; escritura DIRECTOR, JEFE y SUPERVISOR |
| GET/POST | `/api/auditoria-types` | Lectura autenticada; alta DIRECTOR y JEFE |
| POST | `/api/solicitudes` | Token + rol con permiso de creación y acceso a la auditoría |
| GET | `/api/solicitudes?auditId=&status=` | Requiere token; filtrado por asignación |
| PUT | `/api/solicitudes/detalles/:id/responder` | Token + rol con permiso de respuesta y acceso a la auditoría |
| POST | `/api/solicitudes/detalles/:id/ratificar` | DIRECTOR, JEFE, SUPERVISOR y ABOGADO; acceso a la auditoría |
| GET/POST/PUT/DELETE | `/api/cedulas?auditId=` | Lectura autenticada; escritura de asignados; eliminación global |
| GET | `/api/cedulas/:id/file` | Requiere token y acceso a la auditoría |
| GET/POST/DELETE | `/api/plantillas?typeId=` | Lectura autenticada; alta y baja DIRECTOR, JEFE y SUPERVISOR |
| GET | `/api/plantillas/:id/file` | Requiere token |
| GET/POST/DELETE | `/api/formatos?auditId=` | Lectura autenticada; carga de asignados; baja del autor o dirección |
| GET | `/api/formatos/:id/file` | Requiere token y acceso a la auditoría |
| GET | `/api/notifications` | Requiere token; devuelve `items` y `unread` |
| PATCH | `/api/notifications/:id/read` | Requiere token; marca una notificación propia |
| PATCH | `/api/notifications/read-all` | Requiere token; marca todas las propias |
| PATCH | `/api/notifications/audit/:auditId/read` | Requiere token; marca las de un expediente |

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
| Auditorías | CRUD | CRUD | V·C·E | V·E | V·E | V·E | V | V |
| Solicitudes | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R | V·R | V·R | V |
| Cédulas | V·C·E·X | V·C·E·X | V·C·E·X | V·C·E | V·C·E | V·C·E | V·C·E | V·C·E |
| Formatos | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X |
| Plantillas | V·C·X | V·C·X | V·C·X | V | V | V | V | V |
| Notificaciones | V·L | V·L | V·L | V·L | V·L | V·L | V·L | V·L |

(V=ver, C=crear, E=editar, X=eliminar, R=responder, T=ratificar, L=marcar leída)

La matriz vive en `src/config/permissions.js` y las rutas usan `authorize(...PERMISSIONS.modulo.accion)`.
La creación de expedientes está limitada a DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR; la edición
usa `expedientes.update` y conserva el acceso de los roles operativos asignados. Una prueba en
`src/config/permissions.test.js` compara esa matriz con la del cliente
(`client/src/utils/permissions.js`) para detectar desalineaciones. Además de la matriz, las rutas de
expedientes, solicitudes, cédulas y formatos aplican `src/utils/auditAccess.js`: `DIRECTOR`,
`JEFE_DIVISION_GENERAL` y `SUPERVISOR` tienen acceso global; el resto solo a auditorías donde
aparezcan en `UsuarioAuditoria`. Las cédulas y formatos se cargan con permiso de escritura, pero el
servicio vuelve a verificar la asignación.

### Usuarios

`src/schemas/user.schema.js` reutiliza `ciSchema`, `passwordSchema` y `userRolSchema` de
autenticación. `src/services/user.service.js` nunca devuelve la contraseña, permite asignar
cualquier rol, evita que una cuenta se elimine a sí misma y traduce `P2002` (cédula duplicada) y
`P2003` (auditorías asignadas) a `409`. El registro público se mantiene limitado a
`ASISTENTE_ADMINISTRATIVO`; la creación de cuentas con rol se hace por `/api/users`.

### Tipos de auditoría y archivos

`/api/auditoria-types` expone el catálogo usado por el formulario de expedientes.
`src/services/cedula.service.js` gestiona `auditId`, `code`, `description`, `pdfPath` y el archivo
adjunto (`fileName`, `originalName`, `mimeType`, `size`, `uploadedById`). Se aceptan PDF, Word y
Excel de hasta 10 MB mediante `src/middleware/upload.middleware.js`; los archivos se guardan en
`server/uploads/` y se descargan por endpoints autenticados, nunca por acceso público.

### Equipo, asignaciones y notificaciones

`/api/auditorias` acepta un arreglo `team` con `{ idUser, rol }` al crear el expediente. Los roles
de auditoría son `COORDINADOR`, `AUDITOR`, `ASISTENTE` y `SUPERVISOR`; no se permite duplicar un
usuario. Si el creador es un rol operativo y no se incluye, se agrega automáticamente como
`COORDINADOR`. Cada asignación crea una `Notificacion` persistente con estado `leidaAt`.
`/api/auditorias/:id/team` agrega o elimina integrantes después del alta y vuelve a notificar al
nuevo asignado.

Los listados aceptan filtros opcionales validados con Zod: auditorías por `status`, `entityId` y
`typeId`; solicitudes por `auditId` y `status`; cédulas y formatos por `auditId`; plantillas por
`typeId`. `GET /api/auditorias/mine` devuelve solo las auditorías asignadas al usuario actual y
acepta los mismos filtros de estado, ente y tipo. El cliente usa este endpoint para los roles
operativos en el listado único de expedientes y en el dashboard.

### Formatos y plantillas

`PlantillaFormato` almacena los formatos base por tipo de auditoría; dirección, jefatura y
supervisión los cargan y eliminan. `FormatoExpediente` almacena los formatos diligenciados de cada
expediente, opcionalmente vinculados a una plantilla del mismo tipo. Los usuarios asignados pueden
cargar formatos y cédulas; solo quien subió el formato o un rol global puede eliminarlo.

### Entes

`src/schemas/ente.schema.js` valida `name` y `rif` obligatorios, y `acronym`, `authority`,
`phone` (hasta 11 caracteres) y `address` opcionales. El controlador `src/controllers/ente.controller.js` delega en
`src/services/ente.service.js`: `GET` lista por nombre; `PUT` acepta actualizaciones parciales;
`DELETE` responde 409 con "No se puede eliminar porque tiene auditorías asociadas" cuando Prisma
devuelve la violación de clave foránea (`P2003`).

### Auditorías

`src/schemas/auditoria.schema.js` valida `auditNumber`, `entityId`, `typeId`, fechas opcionales,
el enum `StatusAuditoria` y `team[]`. La lógica vive en `src/services/auditoria.service.js`:
`POST` crea el expediente y su equipo en una transacción, creando notificaciones; `GET` incluye
`ente`, `tipo` y la asignación del usuario; `PUT` permite cambiar `status`, `endDate` y el resto de
campos, validando que `endDate` no sea anterior a `startDate`. `DELETE` exige la contraseña del
usuario autenticado en el body y elimina en una transacción solicitudes, detalles, respuestas,
ratificaciones, cédulas, formatos, notificaciones, equipo y la auditoría; después borra los
archivos de cédulas y formatos. Una contraseña incorrecta responde 400 sin cerrar la sesión.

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
modelos de catálogos, auditorías, solicitudes, notificaciones, plantillas y formatos usados por los
módulos actuales. La migración `20261205000000_asignaciones_notificaciones_formatos` agrega los
campos de archivo a `Cedula`, la unicidad de `UsuarioAuditoria` y las tablas `Notificacion`,
`PlantillaFormato` y `FormatoExpediente`. No se borraron tablas ni registros. El seeder solo permite
crear la cuenta inicial DIRECTOR: configura `DIRECTOR_NAME`, `DIRECTOR_CI` y `DIRECTOR_PASSWORD` en
`.env` y ejecuta `npm run db:seed`.

Para bases existentes en producción se aplica `npm run db:deploy` y después `npm run db:generate`.
En entornos no interactivos no se debe usar `prisma migrate dev`; la migración se genera con
`prisma migrate diff` y se aplica con `db:deploy`.

## Seguridad

- Las contraseñas se almacenan con bcrypt; nunca se devuelven en respuestas.
- Los tokens JWT duran 8 horas y `JWT_SECRET` debe tener al menos 32 caracteres aleatorios.
- Las cuentas creadas mediante registro reciben un rol básico; el cliente no puede enviar un rol.
- Todos los endpoints de entes, auditorías, solicitudes, cédulas, formatos, plantillas y
  notificaciones aplican el middleware `authenticate`.
- La visibilidad de expedientes, solicitudes, cédulas y formatos se filtra por asignación para los
  roles operativos; las comprobaciones se repiten en los servicios para evitar accesos por ID.
- Las respuestas de `/api` envían `Cache-Control: no-store`; el cliente usa `cache: 'no-store'` y
  revalida `/auth/me` al cambiar el token o recuperar el foco para no mezclar sesiones.
- Las cargas se limitan a PDF, Word y Excel de 10 MB y los nombres se generan en el servidor para
  evitar rutas arbitrarias.
