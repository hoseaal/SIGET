# Plan de Desarrollo SIGEA

El alcance de la API cubre autenticación y los módulos del MVP (entes, auditorías y solicitudes).
El esquema/migraciones históricos y los datos existentes se conservaron. Los endpoints siguen el
patrón documentado en `docs/arquitectura.md`.

## Fase 1: Configuración inicial (✅ Completada)
- [x] Configurar Node.js, npm, Express y JavaScript ES modules.
- [x] Eliminar TypeScript y ejecutar los archivos `.js` directamente con Node.js.
- [x] Configurar Prisma 7 y la conexión MySQL.
- [x] Crear la estructura base del servidor.

## Fase 2: Base de datos (✅ Completada para el esquema existente)
- [x] Conservar el esquema y las migraciones aplicadas.
- [x] Mantener el seeder únicamente para la cuenta inicial DIRECTOR.

## Fase 3: Autenticación (🔄 Base implementada)
- [x] Registro básico con contraseña cifrada y rol asignado por el servidor.
- [x] Inicio de sesión con JWT.
- [x] Endpoint autenticado para consultar la cuenta actual.
- [x] Añadir pruebas automatizadas de los esquemas de autenticación (`npm test`).
- [ ] Ajustar el modelo de usuario y reglas de autenticación a los requisitos finales.

## Fase 4: Nuevos endpoints (✅ Completada para el MVP)

Aplicar a cada endpoint los mismos pasos usados en autenticación:

- [x] 1. Modelo en `prisma/schema.prisma` (+ migración y `npm run db:generate` si aplica).
- [x] 2. Esquema Zod en `src/schemas/<recurso>.schema.js` (`.strict()`, subesquemas reutilizables).
- [x] 3. Pruebas del esquema en `src/schemas/<recurso>.schema.test.js` y registro en el script `test`.
- [x] 4. Servicio en `src/services/<recurso>.service.js` (`parseOrThrow`, `HttpError`).
- [x] 5. Controlador delgado en `src/controllers/<recurso>.controller.js` (`isRecord`, `sendControllerError`).
- [x] 6. Ruta en `src/routes/<recurso>.routes.js` (`authenticate` donde aplique).
- [x] 7. Montar el router en `src/index.js` y actualizar los documentos de `docs/`.

### Módulos entregados

- [x] Entes: `POST/GET/PUT/DELETE /api/entes` (409 con mensaje claro al eliminar un ente con auditorías).
- [x] Auditorías: `POST/GET/PUT/DELETE /api/auditorias` (`GET` incluye `ente` y `tipo`; `DELETE` exige contraseña y elimina en cascada).
- [x] Solicitudes: `POST/GET /api/solicitudes` y acciones responder/ratificar por detalle.
- [x] Servicios por módulo: `ente.service.js`, `auditoria.service.js`, `solicitud.service.js` (controladores delgados).
- [x] `src/services/businessDays.service.js`: `addBusinessDays` (salta sábados y domingos).
- [x] Nombres de funciones, variables y archivos de código en inglés.
- [x] Corrección del JWT en `src/services/auth.service.js` (`createToken` recibía el id en vez del usuario).

## Fase 5: Extensión para el frontend (✅ Completada)

Prerrequisitos del cliente web SIGEA:

- [x] `authorize(...roles)` en `src/middleware/auth.middleware.js` (403 por rol).
- [x] Usuarios: `GET/POST/PUT/DELETE /api/users` y `PUT /api/users/:id/password`
  (schema, test, servicio, controlador y ruta; contraseña nunca devuelta; no auto-eliminación).
- [x] Catálogo `GET/POST /api/auditoria-types`.
- [x] Cédulas: `GET/POST/PUT/DELETE /api/cedulas?auditId=` (solo metadatos).
- [x] Equipo: `GET/POST/DELETE /api/auditorias/:id/team`.
- [x] Filtros en auditorías (`status`, `entityId`, `typeId`) y solicitudes (`auditId`, `status`).
- [x] Guards por rol aplicados a entes, auditorías, solicitudes, cédulas, tipos y usuarios.
- [x] Perfil propio: `PUT /api/auth/profile` (nombre solo DIRECTOR, JEFE_DIVISION_GENERAL y
  SUPERVISOR) y `PUT /api/auth/password` para cualquier usuario autenticado.
- [x] `GET /api/users` habilitado también para SUPERVISOR en modo lectura.
- [x] Matriz de permisos centralizada en `src/config/permissions.js` y comparada con el frontend
  mediante prueba automatizada.
- [x] Estado de `Solicitud` recalculado como agregado de sus detalles al responder o ratificar.
- [x] Pruebas actualizadas (`npm test`: 69/69), incluyendo schemas, permisos y estados.
- [x] Smoke de integración actualizado con login DIRECTOR y casos 403 (62/62).
- [x] `docs/arquitectura.md`, `docs/agent.md` y `README` raíz actualizados.

## Fase 6: Asignaciones, notificaciones y formatos (Completada)
- [x] Migración `20261205000000_asignaciones_notificaciones_formatos` para archivos, equipo único,
  notificaciones, plantillas y formatos.
- [x] Alta de expediente con `team[]` y notificación persistente por asignación.
- [x] Creación de expedientes limitada a DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR; la edición
  conserva los permisos de los roles operativos asignados.
- [x] Eliminación de expedientes reservada a DIRECTOR y JEFE_DIVISION_GENERAL, confirmada con la
  contraseña del usuario y con borrado en cascada de solicitudes, cédulas, formatos y archivos.
- [x] `GET /api/auditorias/mine` con filtros y filtrado por asignación en expedientes, solicitudes,
  cédulas y formatos; acceso global solo para DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR.
- [x] Listado único de expedientes por rol; `/mis-auditorias` redirige a `/expedientes`.
- [x] Notificaciones persistentes con endpoints para listar, marcar una, todas o por expediente.
- [x] Cédulas con carga y descarga de PDF/Word/Excel (10 MB).
- [x] Plantillas por tipo de auditoría y formatos diligenciados por expediente.
- [x] `GET /api/users/options` para el selector de equipo.
- [x] Pruebas backend 81/81; lint y build del cliente OK; smoke de integración con asignación,
  notificación, descargas, eliminación en cascada y limpieza de datos.

## Fases futuras
- [ ] Fase 8 del frontend: QA manual por rol; ver `modulos/SIGEA/client/docs/plan_frontend.md`.
- [ ] Definir política de retención/antivirus para archivos cargados.
