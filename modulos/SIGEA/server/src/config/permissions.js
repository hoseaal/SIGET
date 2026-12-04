import { UserRol } from '@prisma/client';

const ALL = Object.values(UserRol);

export const PERMISSIONS = {
  profile: {
    view: ALL,
    updateName: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
    ],
  },
  users: {
    view: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
    ],
    create: [UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL],
    update: [UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL],
    delete: [UserRol.DIRECTOR],
  },
  entes: {
    view: ALL,
    create: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ANALISTA_ADMINISTRATIVO,
    ],
    update: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ANALISTA_ADMINISTRATIVO,
    ],
    delete: [UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL],
  },
  expedientes: {
    view: ALL,
    create: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
      UserRol.AUDITOR,
    ],
    update: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
      UserRol.AUDITOR,
    ],
    delete: [UserRol.DIRECTOR, UserRol.JEFE_DIVISION_GENERAL],
    team: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
    ],
  },
  solicitudes: {
    view: ALL,
    create: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
    ],
    answer: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
      UserRol.AUDITOR,
      UserRol.ASISTENTE_ADMINISTRATIVO,
    ],
    ratify: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
    ],
  },
  cedulas: {
    view: ALL,
    create: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
      UserRol.AUDITOR,
    ],
    update: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
      UserRol.ABOGADO,
      UserRol.ANALISTA_ADMINISTRATIVO,
      UserRol.AUDITOR,
    ],
    delete: [
      UserRol.DIRECTOR,
      UserRol.JEFE_DIVISION_GENERAL,
      UserRol.SUPERVISOR,
    ],
  },
};
