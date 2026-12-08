# Plan de elaboración del frontend SIGEA

Documento de trabajo para construir el cliente web del módulo **SIGEA** (Sistema Integral de
Gestión de Auditorías) sobre la API existente y las extensiones de la Fase 0.

- **Ubicación del cliente:** `modulos/SIGEA/client`
- **API:** `modulos/SIGEA/server` (Express + Prisma + MySQL)
- **Alcance:** MVP con los módulos Usuarios, Entes, Expedientes (auditorías), Solicitudes y
  Ratificación, Cédulas, Plantillas, Formatos del expediente y Notificaciones, con control de acceso
  por roles y por asignación a través del token JWT.
- **Estado (2026-12-07):** Fases 1–7 implementadas; Fase 8 parcial (lint/build, matriz de permisos y
  documentación de despliegue listos; falta QA manual por rol). Se completaron la alineación visual
  con RRHH, el perfil propio, la consistencia de estados de solicitudes, la agrupación por
  expediente, la página 404, la asignación de equipo al crear el expediente, las notificaciones
  persistentes, el listado de expedientes filtrado por asignación y la carga/descarga de archivos
  PDF/Word/Excel. Ver §15.

---

## 1. Objetivos

1. Digitalizar el flujo de auditorías: ente → expediente → solicitud → respuesta → ratificación → cédula.
2. Reutilizar la identidad visual y los patrones de los módulos existentes de SIGET.
3. Aplicar permisos por rol de extremo a extremo (backend con `authorize`, frontend con matriz).
4. Entregar un cliente estático compilable y desplegable con Nginx/PM2.

## 2. Alcance del MVP

| Módulo | Incluido |
|---|---|
| Usuarios | Listado, alta, edición (nombre/rol), cambio de contraseña, eliminación |
| Entes | Listado, alta, edición, eliminación con validación de dependencias |
| Expedientes | Listado único con filtros por rol/asignación, alta con equipo, edición, detalle con equipo, solicitudes, cédulas y formatos |
| Solicitudes y ratificación | Alta con detalles múltiples, respuesta, ratificación 1 y 2, derivación |
| Cédulas | Listado global/por expediente, alta, edición, eliminación y archivo adjunto |
| Plantillas | Catálogo de formatos por tipo de auditoría con carga y descarga |
| Formatos del expediente | Carga, listado, descarga y eliminación de formatos diligenciados |
| Notificaciones | Campana con no leídas, marcar una/todas/por expediente y enlace al detalle |
| Sesión | Login con cédula y contraseña, cierre de sesión, expiración de token |
| Roles | Matriz de permisos por módulo y acción, menú y rutas protegidas, página 403 |

**Fuera de alcance:** notificaciones por correo, reportes/exportación, recuperación de contraseña,
auditoría de cambios (bitácora) y edición en línea de documentos.

## 3. Stack y versiones

| Pieza | Versión | Motivo |
|---|---|---|
| Vite | 6.x | Igual que `soporte_tecnico/client` y `RRHH/client` |
| React / React DOM | 19.1 | Versión usada por los tres clientes |
| React Router DOM | 6.30 | Enrutado y rutas protegidas |
| Bootstrap | 5.3.5 | Base de la plantilla Sneat |
| react-bootstrap | 2.10 | Modales, dropdowns, formularios |
| react-toastify | 11 | Avisos de éxito/error |
| react-icons | 5.5 | Iconografía dentro de React |
| ESLint | 8.57.1 (configuración de RRHH) | `npm run lint`; se mantiene por compatibilidad con los demás clientes |

**Nota:** `react-bootstrap@2.10.10` arrastra `@react-aria/ssr`; la versión `3.10.1` publicada está
rota para Vite (falta `dist/exports/SSRProvider.mjs`), por eso `package.json` fija
`overrides: { "@react-aria/ssr": "3.9.10" }`. No quitar ese override sin verificar `npm run build`.

**No se usa** Tailwind (solo la landing), Next.js (no hay SSR), MUI/AntD (rompen la identidad
Sneat) ni librerías de datos (las listas del MVP son pequeñas y se paginan en cliente).

## 4. Integración con la API

### 4.1 Autenticación

El backend SIGEA usa **Bearer token** (no cookies), a diferencia de RRHH/Bienes/Soporte.

- `POST /api/auth/login` → `{ token, user }`; el token dura 8 horas.
- El token se guarda en `localStorage` con la clave `sigea_token`.
- `helpFetch` añade `Authorization: Bearer <token>` en cada petición.
- Ante `401`, se limpia la sesión y se redirige a `/login` mostrando "La sesión ha vencido".
- Al arrancar, `AuthContext` llama a `GET /api/auth/me` para restaurar el usuario.
- `PUT /api/auth/password` permite a cualquier usuario autenticado cambiar su propia contraseña
  validando primero la contraseña actual.
- `PUT /api/auth/profile` permite editar el nombre propio solo a DIRECTOR, JEFE_DIVISION_GENERAL
  y SUPERVISOR. El resto de roles mantiene el nombre en solo lectura.

### 4.2 Namespace de la API

Nginx ya reserva `/api` para Bienes Muebles, por lo que el cliente usa `/api/sigea`:

| Entorno | Configuración |
|---|---|
| Desarrollo | Vite proxy `/api/sigea/*` → `http://localhost:5005/api/*` |
| Producción | `location /api/sigea/ { proxy_pass http://127.0.0.1:5005/api/; }` |

### 4.3 Endpoints existentes

| Método | Ruta | Uso en el cliente |
|---|---|---|
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Restaurar sesión |
| PUT | `/api/auth/profile` | Edición del nombre propio (roles autorizados) |
| PUT | `/api/auth/password` | Cambio de contraseña del propio usuario |
| GET/POST/PUT/DELETE | `/api/entes` | Módulo Entes |
| GET/POST/PUT/DELETE | `/api/auditorias` | Módulo Expedientes |
| GET/POST | `/api/solicitudes` | Módulo Solicitudes |
| PUT | `/api/solicitudes/detalles/:id/responder` | Responder detalle |
| POST | `/api/solicitudes/detalles/:id/ratificar` | Ratificar detalle |

### 4.4 Endpoints de módulos y asignaciones

| Método | Ruta | Roles / uso |
|---|---|---|
| GET | `/api/users` | DIRECTOR, JEFE_DIVISION_GENERAL, SUPERVISOR |
| GET | `/api/users/options` | Autenticado; selector de equipo |
| POST | `/api/users` | DIRECTOR, JEFE_DIVISION_GENERAL |
| PUT | `/api/users/:id` | DIRECTOR, JEFE_DIVISION_GENERAL |
| PUT | `/api/users/:id/password` | DIRECTOR, JEFE_DIVISION_GENERAL |
| DELETE | `/api/users/:id` | DIRECTOR |
| GET | `/api/auditoria-types` | Autenticado |
| POST | `/api/auditoria-types` | DIRECTOR, JEFE_DIVISION_GENERAL |
| GET | `/api/auditorias?status=&entityId=&typeId=` | Autenticado; filtrado por asignación |
| GET | `/api/auditorias/mine?status=&entityId=&typeId=` | Autenticado; solo auditorías asignadas, con los mismos filtros |
| GET | `/api/auditorias/:id` | Autenticado; global o asignado |
| POST | `/api/auditorias` | DIRECTOR, JEFE_DIVISION_GENERAL, SUPERVISOR; acepta `team[]` |
| PUT | `/api/auditorias/:id` | Según matriz y acceso a la auditoría |
| DELETE | `/api/auditorias/:id` | DIRECTOR y JEFE_DIVISION_GENERAL; body `{ password }`; cascada total |
| GET | `/api/solicitudes?auditId=&status=` | Autenticado; filtrado por asignación |
| GET/POST/PUT/DELETE | `/api/cedulas?auditId=` | Según matriz y asignación |
| GET | `/api/cedulas/:id/file` | Descarga autenticada |
| GET/POST/DELETE | `/api/plantillas?typeId=` | Lectura autenticada; escritura global |
| GET | `/api/plantillas/:id/file` | Descarga autenticada |
| GET/POST/DELETE | `/api/formatos?auditId=` | Asignados cargan; autor o global elimina |
| GET | `/api/formatos/:id/file` | Descarga con acceso a la auditoría |
| GET | `/api/notifications` | Autenticado; `items` y `unread` |
| PATCH | `/api/notifications/:id/read` | Autenticado |
| PATCH | `/api/notifications/read-all` | Autenticado |
| PATCH | `/api/notifications/audit/:auditId/read` | Autenticado |
| GET | `/api/auditorias/:id/team` | Autenticado |
| POST/DELETE | `/api/auditorias/:id/team` | DIRECTOR, JEFE_DIVISION_GENERAL, SUPERVISOR |

`POST /api/auditorias` acepta `team: [{ idUser, rol }]` y solo está disponible para DIRECTOR,
JEFE_DIVISION_GENERAL y SUPERVISOR. Cada asignación genera una notificación persistente.

## 5. Matriz de roles

V = ver, C = crear, E = editar, X = eliminar, R = responder, T = ratificar, L = marcar leída.

| Módulo | DIRECTOR | JEFE_DIV | SUPERVISOR | ABOGADO | ANALISTA | AUDITOR | ASISTENTE | AUXILIAR |
|---|---|---|---|---|---|---|---|---|
| Usuarios | V·C·E·X | V·C·E | V | — | — | — | — | — |
| Entes | V·C·E·X | V·C·E·X | V·C·E | V | V·C·E | V | V | V |
| Expedientes | V·C·E·X | V·C·E·X | V·C·E | V·E | V·E | V·E | V | V |
| Solicitudes | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R·T | V·C·R | V·R | V·R | V |
| Cédulas | V·C·E·X | V·C·E·X | V·C·E·X | V·C·E | V·C·E | V·C·E | V·C·E | V·C·E |
| Plantillas | V·C·X | V·C·X | V·C·X | V | V | V | V | V |
| Formatos | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X | V·C·X |
| Notificaciones | V·L | V·L | V·L | V·L | V·L | V·L | V·L | V·L |

Reglas adicionales:

- Un usuario nunca puede eliminarse a sí mismo.
- Solo DIRECTOR y JEFE_DIVISION_GENERAL pueden crear o modificar usuarios.
- El registro público (`/api/auth/register`) sigue existiendo con rol fijo ASISTENTE_ADMINISTRATIVO,
  pero la UI no lo expone; la creación real se hace por `/api/users`.
- El backend aplica la matriz con el middleware `authorize(...roles)`; el frontend replica la
  matriz en `src/utils/permissions.js` para menú, rutas y botones.
- La matriz del backend vive en `server/src/config/permissions.js` y una prueba automatizada la
  compara contra `client/src/utils/permissions.js` para evitar desalineaciones.
- `DIRECTOR`, `JEFE_DIVISION_GENERAL` y `SUPERVISOR` tienen visibilidad global; el resto solo ve
  expedientes, solicitudes, cédulas y formatos de auditorías donde esté asignado. El frontend usa
  `GLOBAL_AUDIT_ROLES` y el backend vuelve a validar con `auditAccess.js`.

## 6. Estructura del cliente

```
modulos/SIGEA/client/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── .eslintrc.cjs
├── docs/plan_frontend.md
├── public/assets/                 # Sneat: css, vendor, fonts, img
└── src/
    ├── main.jsx                   # BrowserRouter basename="/SIGEA/"
    ├── App.jsx                    # AuthProvider + NotificationProvider + routes
    ├── index.css                  # ajustes sobre Sneat
    ├── api/
    │   ├── auth.js
    │   ├── users.js
    │   ├── entes.js
    │   ├── auditorias.js          # incluye equipo
    │   ├── types.js
    │   ├── solicitudes.js
    │   ├── cedulas.js
    │   ├── plantillas.js
    │   ├── formatos.js
    │   └── notifications.js
    ├── context/
    │   ├── AuthContext.jsx
    │   └── NotificationContext.jsx
    ├── hooks/useResource.js       # carga/refresco genérico de páginas
    ├── router/
    │   ├── AppRoutes.jsx
    │   └── ProtectedRoute.jsx
    ├── layouts/
    │   ├── DashboardLayout.jsx
    │   ├── Sidebar.jsx
    │   ├── Navbar.jsx
    │   └── Footer.jsx
    ├── components/
    │   ├── ChangePasswordModal.jsx
    │   ├── DataTable.jsx
    │   ├── StatusBadge.jsx
    │   ├── ConfirmModal.jsx
    │   ├── FormModal.jsx
    │   ├── PageHeader.jsx
    │   ├── EmptyState.jsx
    │   └── Loading.jsx
    ├── utils/
    │   ├── helpFetch.js
    │   ├── permissions.js         # matriz + NAV_SECTIONS + GLOBAL_AUDIT_ROLES
    │   ├── files.js               # validación de PDF/Word/Excel y 10 MB
    │   ├── format.js
    │   └── greeting.js
    └── pages/
        ├── authentication/AuthWrapper.jsx
        ├── authentication/LoginPage.jsx
        ├── authentication/page-auth.css
        ├── authentication/ForbiddenPage.jsx
        ├── dashboard/DashboardPage.jsx
        ├── configuracion/PerfilPage.jsx
        ├── usuarios/UsuariosPage.jsx
        ├── entes/EntesPage.jsx
        ├── expedientes/ExpedientesPage.jsx
        ├── expedientes/ExpedienteDetallePage.jsx
        ├── solicitudes/SolicitudesPage.jsx
        ├── cedulas/CedulasPage.jsx
        └── plantillas/PlantillasPage.jsx
```

**Diferencia con el diseño inicial:** los formularios se resuelven con `FormModal` embebido en cada
página y los permisos con `can(...)` de `AuthContext`. Las páginas de listado y el detalle de
expediente comparten `useResource` para carga, refresco y manejo de errores. El layout se separó en
`Sidebar`, `Navbar` y `Footer` para replicar el cliente RRHH sin importar sus scripts globales
legados (`jquery`, `menu.js`, `helpers.js`, `main.js`). `react-toastify` se mantiene global para
todas las notificaciones de SIGEA.

## 7. Diseño funcional por módulo

### 7.1 Sesión y layout

- Login con cédula y contraseña usando `AuthWrapper` y `page-auth.css` copiados del cliente RRHH;
  errores del backend se muestran en `Alert` dentro del formulario.
- Menú lateral data-driven con secciones y submenús filtrados por rol:
  - **Operación:** Expedientes, Solicitudes, Cédulas.
  - **Catálogos:** Entes.
  - **Sistema → Configuración:** Mi perfil y Usuarios (este último solo con `users:view`).
  - `Configuración` es un padre colapsable; se abre automáticamente si una de sus opciones está activa.
- Navbar con saludo, campana de notificaciones, avatar, menú de usuario, “Mi perfil”, cambio de
  contraseña y cierre de sesión; en móvil el menú lateral se controla desde React.
- Las notificaciones se calculan cada 60 s desde `GET /api/solicitudes`, se pausan con la pestaña
  oculta y se refrescan al crear, responder o ratificar una solicitud.
- Cualquier usuario autenticado puede cambiar su propia contraseña desde el menú de usuario o desde
  “Mi perfil”; el endpoint valida la contraseña actual (`PUT /api/auth/password`).
- Rutas protegidas por `allowedRoles`; acceso directo no permitido → página 403.

### 7.2 Usuarios

- Ruta `/configuracion/usuarios`; `/usuarios` redirige a la nueva ruta.
- Tabla: nombre, cédula, rol, fecha de creación, auditorías asignadas.
- Alta/edición en modal: nombre, cédula, rol, contraseña (solo alta).
- Cambio de contraseña de otro usuario en modal aparte (`PUT /api/users/:id/password`, permiso
  `users:update`); el cambio de la propia contraseña está disponible para todos en “Mi perfil” y en
  la navbar.
- El nombre propio se edita desde “Mi perfil” con `PUT /api/auth/profile`, sin pasar por la gestión
  administrativa de usuarios.
- Eliminar con confirmación; si tiene auditorías asignadas se muestra el 409 del backend.

### 7.3 Entes

- Tabla: nombre, RIF, siglas, autoridad, teléfono, nº de expedientes.
- Alta/edición: `name`, `rif`, `acronym`, `authority`, `phone`, `address`.
- Eliminar: si tiene auditorías, mostrar "No se puede eliminar porque tiene auditorías asociadas".

### 7.4 Expedientes (auditorías)

- Listado con filtros por ente, tipo y estado; badges EN_CURSO/CERRADA/SUSPENDIDA. La ruta
  `/expedientes` es única: los roles globales ven todas y los operativos solo las asignadas
  mediante `/api/auditorias/mine`. `/mis-auditorias` redirige a `/expedientes`.
- Alta: `auditNumber`, ente (select), tipo (select del catálogo), fechas, estado y equipo inicial
  (`team[]`) con selector de usuarios (`GET /api/users/options`). Solo DIRECTOR, JEFE_DIVISION_GENERAL
  y SUPERVISOR ven el alta; cada asignado recibe notificación.
- Eliminación: solo DIRECTOR y JEFE_DIVISION_GENERAL. El modal solicita la contraseña del usuario y
  advierte que se eliminarán en cascada solicitudes, cédulas, formatos, notificaciones y archivos.
- Detalle `/expedientes/:id` con pestañas:
  - **Datos:** edición de estado, fechas y relaciones.
  - **Equipo:** usuarios asignados con rol de auditoría (COORDINADOR/AUDITOR/ASISTENTE/SUPERVISOR).
  - **Solicitudes:** solicitudes del expediente con acceso a responder/ratificar.
  - **Cédulas:** cédulas del expediente con alta/edición/baja y archivo adjunto.
  - **Formatos:** carga, descarga y eliminación de formatos diligenciados; marca leídas las
    notificaciones del expediente al abrir el detalle.
- Roles operativos solo pueden abrir expedientes donde estén asignados; el 403 se muestra con el
  mismo patrón de errores del cliente.

### 7.5 Solicitudes y ratificación

- Listado agrupado por expediente, con estado y vencimiento (`dueDate`).
- Alta: expediente, días hábiles y lista dinámica de detalles; el `dueDate` lo calcula el backend.
- Responder: modal con textarea; el detalle pasa a RESPONDIDA.
- Ratificar: botón con feedback explícito:
  - 1.ª ratificación → número 1, detalle RATIFICADA.
  - 2.ª ratificación → número 2, detalle RATIFICADA.
  - 3.ª intento → no crea registro, detalle DERIVADA y mensaje informativo.
- Mostrar historial de respuestas y ratificaciones del detalle (texto, fecha y número).
- El estado de la solicitud se recalcula como agregado de sus detalles: EN_ESPERA/VENCIDA,
  RESPONDIDA, RATIFICADA o DERIVADA.

### 7.6 Cédulas

- Listado global y filtrado por expediente.
- Alta/edición: expediente, `code`, `description` y archivo PDF/Word/Excel de hasta 10 MB.
- Descarga autenticada por `GET /api/cedulas/:id/file`; se muestra el nombre original y el tamaño.
- Eliminar con confirmación.

### 7.7 Dashboard

- Banner de bienvenida con degradado y 5 tarjetas KPI con iconos `bg-label-*`: entes, expedientes
  en curso, solicitudes pendientes, solicitudes vencidas y cédulas.
- Tabla de próximos vencimientos y listados recientes con el mismo estilo Sneat del resto.
- Los cálculos se hacen en cliente a partir de los listados del MVP; los roles operativos usan
  `GET /api/auditorias/mine` para que todos los KPIs reflejen solo sus expedientes asignados.

### 7.8 Mi perfil

- Ruta `/configuracion/perfil`, accesible a cualquier usuario autenticado.
- Tarjeta **Datos personales:** muestra cédula, rol y fecha de alta; el nombre se puede editar solo
  si el rol es DIRECTOR, JEFE_DIVISION_GENERAL o SUPERVISOR. Para el resto el campo queda en solo
  lectura con nota explicativa.
- Tarjeta **Seguridad:** botón “Cambiar contraseña” que reutiliza `ChangePasswordModal` y
  `PUT /api/auth/password`.
- El guardado del nombre usa `PUT /api/auth/profile` y actualiza el usuario en `AuthContext`, por lo
  que el saludo de la navbar y el avatar reflejan el cambio al instante.
- No incluye carga de foto/avatar ni edición de cédula o rol en esta iteración.

### 7.9 Plantillas, formatos y notificaciones

- **Plantillas** (`/plantillas`): listado por tipo de auditoría, alta con nombre, tipo y archivo,
  descarga autenticada y eliminación. Solo DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR ven las
  acciones de escritura; el resto accede en lectura.
- **Formatos del expediente:** pestaña del detalle con formulario de carga (plantilla opcional del
  mismo tipo, nombre y archivo), tabla con autor/fecha/tamaño, descarga y eliminación para el autor o
  roles globales. La carga exige asignación a la auditoría.
- **Notificaciones:** `NotificationContext` combina las alertas de solicitudes con las notificaciones
  persistentes (`GET /api/notifications`, polling de 60 s). La campana muestra el total no leído,
  permite marcar una, todas o las de un expediente, y al hacer clic navega a `/expedientes/:id`.
- `utils/files.js` valida extensión MIME y tamaño antes de enviar; el backend repite la validación.

## 8. Flujos clave

### 8.1 Login

1. `POST /api/auth/login` con `{ ci, password }`.
2. Guardar `token` y `user` en el contexto y el token en `localStorage`.
3. Navegar a `/`; el layout carga el menú según `user.rol`.

### 8.2 Crear expediente

1. Solo DIRECTOR, JEFE_DIVISION_GENERAL y SUPERVISOR ven el botón y pueden enviar `POST /api/auditorias`; el resto recibe `403`.
2. Cargar entes (`GET /api/entes`) y tipos (`GET /api/auditoria-types`).
3. Enviar `POST /api/auditorias`.
4. Ante 409 por número duplicado, mostrar el mensaje y conservar el formulario.

### 8.3 Responder y ratificar

1. Desde la solicitud, abrir el detalle.
2. Responder → `PUT /api/solicitudes/detalles/:id/responder`.
3. Ratificar → `POST /api/solicitudes/detalles/:id/ratificar`; si la respuesta es 200 con
   `detalle.status = DERIVADA`, informar que ya no se crean más ratificaciones.
4. Refrescar la solicitud en la lista sin recargar la página, la campana y el detalle.

### 8.4 Cambio de contraseña propia

1. En la navbar, abrir el menú de usuario y elegir "Cambiar contraseña".
2. Completar contraseña actual, nueva y confirmación (mínimo 10 caracteres).
3. `PUT /api/auth/password` valida la actual con `bcrypt.compare`; si no coincide responde 400.
4. Al guardar, mostrar toast de éxito y cerrar el modal sin cerrar la sesión.

### 8.5 Editar el nombre propio

1. Entrar por “Mi perfil” (menú de usuario o `Sistema → Configuración`).
2. Si el rol está autorizado, editar el nombre y guardar; si no, el campo aparece deshabilitado.
3. `PUT /api/auth/profile` valida el nombre con Zod y actualiza solo `name`.
4. El frontend reemplaza el usuario en `AuthContext`; navbar y avatar se actualizan sin recargar.

## 9. Fases, entregables y estimación

| Fase | Entregable | Días | Estado |
|---|---|---|---|
| 0 | Backend: `authorize`, usuarios, tipos, cédulas, equipo, filtros, tests y smoke | 3–4 | Completada y verificada |
| 1 | Scaffold, assets Sneat, `helpFetch`, `AuthContext`, Login, layout, guard, 403/404 | 1.5 | Completada |
| 2 | Módulo Usuarios | 1.5 | Completada |
| 3 | Módulo Entes | 1.5 | Completada |
| 4 | Expedientes: listado, filtros, alta, detalle y equipo | 3 | Completada |
| 5 | Solicitudes y ratificación | 3 | Completada (agrupación, historial y estados sincronizados) |
| 6 | Cédulas | 1 | Completada (incluye archivo adjunto) |
| 7 | Dashboard, alineación visual con RRHH, notificaciones, contraseña y perfil propio | 2 | Completada (ajustes responsive aplicados; validación visual final pendiente) |
| 7b | Asignaciones, listado único de expedientes por rol, notificaciones persistentes, plantillas y formatos | 3 | Completada |
| 8 | QA por rol, lint, build, Nginx/PM2 y documentación | 2 | Parcial (lint/build, matriz y despliegue listos; QA manual pendiente) |
| **Total** | | **~21–22 días** | |

### Checklist por fase

**Fase 0 — Backend** ✅

- [x] `authorize(...roles)` con respuesta 403.
- [x] `user.schema.js`, `user.service.js`, `user.controller.js`, `user.routes.js` + test.
- [x] `auditoriaType` (GET/POST) con servicio y ruta.
- [x] `cedula.schema.js`, `cedula.service.js`, `cedula.controller.js`, `cedula.routes.js` + test.
- [x] Equipo de auditoría (GET/POST/DELETE).
- [x] Filtros de auditorías y solicitudes.
- [x] Guards aplicados a rutas de escritura existentes.
- [x] Smoke de integración actualizado (login DIRECTOR + casos 403); 62 verificaciones.
- [x] `docs/arquitectura.md`, `docs/plan_desarrollo.md`, `docs/agent.md` y README raíz.
- [x] `npm test` del backend en verde (81/81), incluyendo schemas, matriz de permisos, equipo y estados de solicitud.

**Fase 1 — Scaffold** ✅

- [x] Scaffold con Vite + React + SWC; dependencias instaladas.
- [x] Assets Sneat copiados y `index.html` configurado.
- [x] `vite.config.js` con `base: '/SIGEA/'` y proxy `/api/sigea`.
- [x] ESLint de RRHH (8.57.1) copiado y `npm run lint` operativo.
- [x] `AuthContext`, `helpFetch`, `permissions.js`, rutas, layout, login y 403.
- [x] Página 404 dedicada dentro del layout autenticado.

**Fases 2–6 — Módulos**

- [x] Cada página con carga, vacío, error y éxito.
- [x] Formularios con validación cliente alineada a Zod.
- [x] Acciones visibles solo si `permissions.js` lo permite.

**Fase 7 — Dashboard y pulido**

- [x] KPIs, conteo de vencidas, próximos vencimientos y listas recientes.
- [x] Layout alineado con RRHH: `AuthWrapper`, `Sidebar`, `Navbar`, `Footer`, avatar y campana.
- [x] Campana de notificaciones con polling de 60 s y refresco tras acciones.
- [x] Cambio de contraseña propia para todos los roles (`PUT /api/auth/password`).
- [x] Sidebar con secciones y `Sistema → Configuración` (Mi perfil / Usuarios).
- [x] Página “Mi perfil” con nombre editable para roles autorizados (`PUT /api/auth/profile`).
- [x] `useResource` compartido por páginas de listado y detalle de expediente.
- [x] Ajustes responsive para menú, cabeceras, tabs y tablas (validación visual final pendiente).
- [x] Mensajes de sesión expirada y errores de red.
- [x] Alta de expediente con selector de equipo y notificación a cada asignado.
- [x] Ruta `/plantillas`; `/mis-auditorias` redirige a `/expedientes` y el sidebar conserva una sola entrada de expedientes.
- [x] Campana con no leídas persistentes, marcar una/todas/por expediente y navegación.
- [x] Carga/descarga de cédulas, plantillas y formatos con validación de archivo.
- [x] KPIs del dashboard calculados sobre el alcance por rol/asignación.

**Fase 8 — QA y entrega**

- [ ] Recorrido completo por cada rol de la matriz.
- [x] `npm run lint` y `npm run build` sin errores; integración vía proxy verificada.
- [x] Configuración Nginx/PM2 documentada en README raíz y `modulos/SIGEA/README.md`.
- [x] Build del cliente documentado en el README raíz.
- [x] Matriz de permisos backend/frontend comparada automáticamente.

## 10. Criterios de aceptación

1. Login con cédula/contraseña y restauración de sesión tras recargar.
2. Token vencido o inválido → aviso y redirección a login.
3. Menú, rutas y botones coherentes con la matriz de roles; acceso directo no permitido → 403.
4. Errores `{ error }` del backend visibles en toast sin romper el formulario.
5. Flujo completo: ente → expediente → solicitud → respuesta → ratificación 1/2 → derivación.
6. Eliminar expediente exige contraseña y borra en cascada; otras eliminaciones con dependencias muestran el 409 correspondiente.
7. Campana de notificaciones y cambio de contraseña propia disponibles para todos los roles.
8. “Mi perfil” disponible para todos; el nombre solo es editable por DIRECTOR,
   JEFE_DIVISION_GENERAL y SUPERVISOR, y el backend rechaza al resto con 403.
9. Asignación de equipo y visibilidad por asignación funcionan; roles globales ven todo.
10. Cédulas, plantillas y formatos se cargan/descargan con validación de tipo y tamaño.
11. Notificaciones persistentes sobreviven a la recarga y se pueden marcar como leídas.
12. `npm run lint`, `npm run build` y el smoke de integración en verde.
13. Documentación del plan y del backend actualizada.

## 11. Pruebas manuales por rol

| Escenario | Rol | Resultado esperado |
|---|---|---|
| Gestionar usuarios | DIRECTOR | Ve el módulo y puede crear/editar/eliminar |
| Ver usuarios | SUPERVISOR | Ve el módulo en solo lectura (sin alta/edición/eliminar) |
| Intentar gestionar usuarios | ANALISTA | No ve el menú; URL directa → 403 |
| Crear ente | ANALISTA | Permitido |
| Eliminar ente con expedientes | DIRECTOR | 409 con mensaje claro |
| Crear expediente | DIRECTOR | Permitido |
| Crear expediente | ABOGADO | Botón oculto / 403 |
| Eliminar expediente | DIRECTOR, JEFE_DIVISION_GENERAL | Botón visible; modal exige contraseña y borra hijos/archivos |
| Eliminar expediente sin contraseña o con contraseña incorrecta | DIRECTOR, JEFE_DIVISION_GENERAL | 400; el expediente permanece intacto |
| Eliminar expediente | SUPERVISOR, AUDITOR | Botón oculto / 403 |
| Cambiar estado de expediente | AUDITOR | Permitido |
| Responder solicitud | ASISTENTE | Permitido |
| Ratificar solicitud | AUXILIAR | Botón oculto / 403 |
| Crear cédula | AUDITOR asignado | Permitido; en auditoría ajena → 403 |
| Eliminar cédula | ANALISTA | Permitido solo con acceso y según la matriz |
| Ver expedientes | AUDITOR asignado | Lista solo sus expedientes |
| Abrir expediente ajeno por URL | AUDITOR no asignado | 403 |
| Cargar formato | ASISTENTE asignado | Permitido; archivo PDF/Word/Excel ≤ 10 MB |
| Descargar plantilla | Cualquier rol autenticado | Descarga el archivo con el nombre original |
| Marcar notificación leída | Cualquier rol autenticado | Baja el contador y persiste al recargar |
| Cambiar contraseña propia | Cualquier rol autenticado | Modal valida la actual y muestra toast de éxito |
| Editar nombre propio | DIRECTOR, JEFE_DIVISION_GENERAL, SUPERVISOR | Guarda con `PUT /api/auth/profile` y actualiza navbar |
| Editar nombre propio | ABOGADO, ANALISTA, AUDITOR, ASISTENTE, AUXILIAR | Campo en solo lectura; intento directo a la API → 403 |
| Abrir “Mi perfil” | Cualquier rol autenticado | Muestra cédula, rol, fecha de alta y acceso a contraseña |
| Abrir campana de notificaciones | Cualquier rol autenticado | Muestra pendientes/vencidas y navega al expediente |
| Usar menú lateral en móvil | Cualquier rol autenticado | Sidebar controlado por React con overlay y cierre al navegar |
| Responder/ratificar solicitud | DIRECTOR | El listado agrupa por expediente, muestra el historial y actualiza el estado padre |
| Abrir URL inexistente | Cualquier rol autenticado | Muestra la página 404 con enlace a Inicio |

## 12. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Token sin refresh (8 h) | Manejo de 401 y aviso de re-login |
| `auditNumber` duplicado | Mensaje 409 y formulario conservado |
| Borrado accidental de expediente con datos | Confirmación con contraseña y advertencia de cascada irreversible |
| `/api` ocupado en Nginx | Namespace `/api/sigea` |
| Fechas en UTC | Formatear en `utils/format.js` a hora local |
| Listas grandes sin paginación server | Paginación local en `DataTable` |
| Cambios de guards rompen el smoke | Smoke autenticado como DIRECTOR + casos 403 |
| Datos MySQL compartidos | Reutilizar registros existentes; no borrar sin autorización |

## 13. Comandos

```bash
# Backend
cd modulos/SIGEA/server
npm install
npm run dev            # API en http://localhost:5005
npm test               # schemas, permisos y estados

# Frontend
cd modulos/SIGEA/client
npm install
npm run dev            # http://localhost:5175/SIGEA/
npm run lint
npm run build
npm run preview

# Atajos desde la raíz del repositorio
npm run devsigea       # API SIGEA
npm run startsigea     # cliente SIGEA
```

## 14. Convenciones

- Código, archivos y nombres de funciones/variables en inglés; textos de interfaz en español.
- Dominio y modelos Prisma conservan sus nombres en español (`Ente`, `Auditoria`, `Solicitud`,
  `DetalleSolicitud`, `Cedula`, `Usuario`, `UsuarioAuditoria`).
- Componentes funcionales con hooks; sin clases.
- Un archivo de API por módulo; sin lógica de negocio en las páginas.
- Errores centralizados en `helpFetch` y mostrados con `react-toastify`.

## 15. Estado de implementación y brechas

### 15.1 Verificado (2026-12-08)

- Backend: `npm test` 81/81 (schemas, matriz de permisos, equipo y agregación de estados).
- Cliente: `npm run lint` sin errores y `npm run build` correcto (394 módulos).
- Alineación visual con RRHH completada: `AuthWrapper`, `page-auth.css`, `Sidebar`, `Navbar`,
  `Footer`, avatar, campana de notificaciones y modal de cambio de contraseña.
- Sidebar con secciones y `Sistema → Configuración`; “Mi perfil” con edición de nombre por rol y
  cambio de contraseña; “Usuarios” movido a `/configuracion/usuarios` con redirección desde
  `/usuarios`; una sola entrada “Expedientes” y la entrada “Plantillas”.
- Integración real mediante Vite (5175) y proxy: login DIRECTOR, listados, CRUD de cédulas,
  alta/baja de equipo, carga de cédulas/plantillas/formatos, notificaciones y listado de
  expedientes filtrado por asignación.
- Smoke de API con asignación, notificación, descargas y limpieza de datos de prueba.
- Datos y procesos de prueba limpiados tras la verificación.

### 15.2 Implementado con diferencias respecto al diseño

| Tema | Plan original | Implementación actual |
|---|---|---|
| Formularios | Archivos `*Modal.jsx` por página | `FormModal` embebido en cada página |
| Permisos en UI | `RoleGate` | `can(...)` de `AuthContext` |
| Carga de datos | `hooks/useResource.js` | `useResource` compartido en listados y detalle |
| Notificaciones | Campana con datos | `NotificationContext` con polling de 60 s sobre solicitudes y notificaciones persistentes de asignación |
| Contraseña propia | No prevista | Modal en navbar/perfil + `PUT /api/auth/password` |
| Perfil propio | No previsto | `/configuracion/perfil`; nombre editable por 3 roles con `PUT /api/auth/profile` |
| Menú lateral | Lista plana por rol | Secciones (`Operación`, `Catálogos`, `Sistema`) con `Configuración` colapsable |
| Solicitudes | Listado agrupado por expediente | Agrupación visual por expediente, búsqueda, historial y filtro `?auditId=` |
| Estado de solicitud | Derivado de sus detalles | Se recalcula y persiste tras responder o ratificar |
| Detalle de expediente | Edición de relaciones | Solo estado y fechas; equipo en pestaña propia |
| Estilos | Propios del scaffold | Clases Sneat y `page-auth.css` de RRHH; sin scripts legados |
| ESLint | 9 | 8.57.1 |

### 15.3 Brechas pendientes

| # | Brecha | Impacto | Acción propuesta |
|---|---|---|---|
| 1 | El historial no muestra el autor de respuestas/ratificaciones | Bajo | Si el MVP lo exige, agregar `userId` a `Respuesta` y `Ratificacion` con migración |
| 2 | Solicitudes sin CRUD dentro del detalle del expediente | Bajo | Usar el enlace con `?auditId=` ya existente o abrir modales desde el detalle |
| 3 | QA manual por rol no ejecutada | Alto | Recorrer la tabla de §11, incluyendo contraseña y perfil propio |
| 4 | Sin pruebas automatizadas de UI | Bajo | Opcional: Playwright para login, 403 y flujo de solicitud |

### 15.4 Nota operativa

En la base de datos compartida existe un ente con id 11 ("Ministerio del Poder Popular para la
Ciencia y Tecnología") cuyo origen se desconoce. El frontend no lo elimina automáticamente; su
destino queda pendiente de decisión.

### 15.5 Fuera de alcance

Notificaciones por correo, reportes/exportación, recuperación de contraseña, bitácora de cambios,
edición en línea de documentos y carga de foto/avatar de perfil.
