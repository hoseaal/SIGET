export const ROLES = {
  DIRECTOR: 'DIRECTOR',
  JEFE_DIVISION_GENERAL: 'JEFE_DIVISION_GENERAL',
  SUPERVISOR: 'SUPERVISOR',
  ABOGADO: 'ABOGADO',
  ANALISTA_ADMINISTRATIVO: 'ANALISTA_ADMINISTRATIVO',
  AUDITOR: 'AUDITOR',
  ASISTENTE_ADMINISTRATIVO: 'ASISTENTE_ADMINISTRATIVO',
  AUXILIAR_OFICINA: 'AUXILIAR_OFICINA',
}

export const ROLE_OPTIONS = [
  { value: ROLES.DIRECTOR, label: 'Director' },
  { value: ROLES.JEFE_DIVISION_GENERAL, label: 'Jefe de División General' },
  { value: ROLES.SUPERVISOR, label: 'Supervisor' },
  { value: ROLES.ABOGADO, label: 'Abogado' },
  { value: ROLES.ANALISTA_ADMINISTRATIVO, label: 'Analista Administrativo' },
  { value: ROLES.AUDITOR, label: 'Auditor' },
  { value: ROLES.ASISTENTE_ADMINISTRATIVO, label: 'Asistente Administrativo' },
  { value: ROLES.AUXILIAR_OFICINA, label: 'Auxiliar de Oficina' },
]

export const ROLE_LABELS = Object.fromEntries(ROLE_OPTIONS.map((role) => [role.value, role.label]))

const ALL = Object.values(ROLES)

const MATRIX = {
  users: {
    view: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR],
    create: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL],
    update: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL],
    delete: [ROLES.DIRECTOR],
  },
  entes: {
    view: ALL,
    create: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR, ROLES.ANALISTA_ADMINISTRATIVO],
    update: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR, ROLES.ANALISTA_ADMINISTRATIVO],
    delete: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL],
  },
  expedientes: {
    view: ALL,
    create: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
      ROLES.AUDITOR,
    ],
    update: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
      ROLES.AUDITOR,
    ],
    delete: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL],
    team: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR],
  },
  solicitudes: {
    view: ALL,
    create: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
    ],
    answer: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
      ROLES.AUDITOR,
      ROLES.ASISTENTE_ADMINISTRATIVO,
    ],
    ratify: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR, ROLES.ABOGADO],
  },
  cedulas: {
    view: ALL,
    create: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
      ROLES.AUDITOR,
    ],
    update: [
      ROLES.DIRECTOR,
      ROLES.JEFE_DIVISION_GENERAL,
      ROLES.SUPERVISOR,
      ROLES.ABOGADO,
      ROLES.ANALISTA_ADMINISTRATIVO,
      ROLES.AUDITOR,
    ],
    delete: [ROLES.DIRECTOR, ROLES.JEFE_DIVISION_GENERAL, ROLES.SUPERVISOR],
  },
}

export function canAccess (role, module, action) {
  if (!role || !module || !action) return false
  return MATRIX[module]?.[action]?.includes(role) ?? false
}

export function rolesFor (module, action) {
  return MATRIX[module]?.[action] ?? []
}

export const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: 'bx bx-home-smile', end: true },
  { to: '/usuarios', label: 'Usuarios', icon: 'bx bx-user', module: 'users', action: 'view' },
  { to: '/entes', label: 'Entes', icon: 'bx bx-buildings', module: 'entes', action: 'view' },
  { to: '/expedientes', label: 'Expedientes', icon: 'bx bx-folder-open', module: 'expedientes', action: 'view' },
  { to: '/solicitudes', label: 'Solicitudes', icon: 'bx bx-file', module: 'solicitudes', action: 'view' },
  { to: '/cedulas', label: 'Cédulas', icon: 'bx bx-id-card', module: 'cedulas', action: 'view' },
]

export function visibleNavItems (role) {
  return NAV_ITEMS.filter((item) => !item.module || canAccess(role, item.module, item.action))
}
