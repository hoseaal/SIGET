import bcrypt from 'bcryptjs';
import { unlink } from 'node:fs/promises';
import { prisma } from '../config/prisma.js';
import {
  addTeamMemberSchema,
  auditoriaQuerySchema,
  createAuditoriaSchema,
  deleteAuditoriaSchema,
  updateAuditoriaSchema,
} from '../schemas/auditoria.schema.js';
import { assertAuditAccess, findAuditAssignment, hasGlobalAuditAccess } from '../utils/auditAccess.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';
import { resolveStoredFile } from '../middleware/upload.middleware.js';
import { createAssignmentNotification } from './notificacion.service.js';

async function assertRelationsExist(entityId, typeId) {
  const [ente, tipo] = await Promise.all([
    prisma.ente.findUnique({ where: { id: entityId }, select: { id: true } }),
    prisma.auditoriaTipo.findUnique({ where: { id: typeId }, select: { id: true } }),
  ]);

  if (!ente) {
    throw new HttpError(404, 'No se encontró el ente indicado.');
  }

  if (!tipo) {
    throw new HttpError(404, 'No se encontró el tipo de auditoría indicado.');
  }
}

function auditInclude(authUser) {
  const include = {
    ente: true,
    tipo: true,
    _count: { select: { solicitudes: true, cedulas: true, formatos: true } },
  };

  if (authUser) {
    include.equipo = {
      where: { idUser: authUser.id },
      select: { id: true, rol: true, createdAt: true },
    };
  }

  return include;
}

async function resolveTeamMembers(tx, team, authUser) {
  const members = new Map((team || []).map((member) => [member.idUser, member]));

  if (!hasGlobalAuditAccess(authUser) && !members.has(authUser.id)) {
    members.set(authUser.id, { idUser: authUser.id, rol: 'COORDINADOR' });
  }

  const ids = [...members.keys()];
  if (ids.length === 0) return [];

  const users = await tx.usuario.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  });

  if (users.length !== ids.length) {
    throw new HttpError(404, 'No se encontró uno de los usuarios indicados.');
  }

  return [...members.values()];
}

export async function createAuditoria(input, authUser) {
  const { team = [], ...data } = parseOrThrow(createAuditoriaSchema, input);
  await assertRelationsExist(data.entityId, data.typeId);

  try {
    return await prisma.$transaction(async (tx) => {
      const auditoria = await tx.auditoria.create({
        data,
        include: { ente: true, tipo: true },
      });

      const members = await resolveTeamMembers(tx, team, authUser);

      for (const member of members) {
        const assignment = await tx.usuarioAuditoria.create({
          data: {
            idAudit: auditoria.id,
            idUser: member.idUser,
            rol: member.rol,
          },
        });

        await createAssignmentNotification(tx, {
          idUser: member.idUser,
          audit: auditoria,
          teamId: assignment.id,
          rol: member.rol,
        });
      }

      return auditoria;
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new HttpError(409, 'Ya existe una auditoría con ese número o el usuario ya está asignado.');
    }

    throw error;
  }
}

async function assertAuditoriaExists(id) {
  const auditoria = await prisma.auditoria.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría solicitada.');
  }
}

export async function listAuditorias(filters = {}, authUser) {
  const { status, entityId, typeId } = parseOrThrow(auditoriaQuerySchema, filters);
  const where = {};

  if (status) where.status = status;
  if (entityId) where.entityId = entityId;
  if (typeId) where.typeId = typeId;
  if (!hasGlobalAuditAccess(authUser)) {
    where.equipo = { some: { idUser: authUser.id } };
  }

  return prisma.auditoria.findMany({
    where,
    include: auditInclude(authUser),
    orderBy: { createdAt: 'desc' },
  });
}

export async function listMyAuditorias(filters = {}, authUser) {
  const { status, entityId, typeId } = parseOrThrow(auditoriaQuerySchema, filters);
  const where = { equipo: { some: { idUser: authUser.id } } };

  if (status) where.status = status;
  if (entityId) where.entityId = entityId;
  if (typeId) where.typeId = typeId;

  return prisma.auditoria.findMany({
    where,
    include: auditInclude(authUser),
    orderBy: { createdAt: 'desc' },
  });
}

export async function getAuditoria(id, authUser) {
  const auditoria = await prisma.auditoria.findUnique({
    where: { id },
    include: { ente: true, tipo: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría solicitada.');
  }

  const assignment = await findAuditAssignment(authUser, id);
  return { ...auditoria, miRol: assignment?.rol || null };
}

export async function updateAuditoria(id, input, authUser) {
  const data = parseOrThrow(updateAuditoriaSchema, input);

  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Debe indicar al menos un campo para actualizar.');
  }

  const current = await prisma.auditoria.findUnique({
    where: { id },
    select: { startDate: true, endDate: true, entityId: true, typeId: true },
  });

  if (!current) {
    throw new HttpError(404, 'No se encontró la auditoría solicitada.');
  }

  await assertAuditAccess(authUser, id);

  const startDate = data.startDate ?? current.startDate;
  const endDate = data.endDate ?? current.endDate;

  if (startDate && endDate && endDate < startDate) {
    throw new HttpError(400, 'La fecha de cierre no puede ser anterior a la fecha de inicio.');
  }

  await assertRelationsExist(data.entityId ?? current.entityId, data.typeId ?? current.typeId);

  try {
    return await prisma.auditoria.update({ where: { id }, data });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró la auditoría solicitada.');
    }

    throw error;
  }
}

export async function listTeam(auditId, authUser) {
  await assertAuditoriaExists(auditId);
  await assertAuditAccess(authUser, auditId);

  return prisma.usuarioAuditoria.findMany({
    where: { idAudit: auditId },
    include: {
      usuario: { select: { id: true, name: true, ci: true, rol: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function addTeamMember(auditId, input, authUser) {
  const data = parseOrThrow(addTeamMemberSchema, input);
  await assertAuditoriaExists(auditId);
  await assertAuditAccess(authUser, auditId);

  const [usuario, auditoria] = await Promise.all([
    prisma.usuario.findUnique({
      where: { id: data.idUser },
      select: { id: true },
    }),
    prisma.auditoria.findUnique({
      where: { id: auditId },
      select: { id: true, auditNumber: true, ente: { select: { name: true } } },
    }),
  ]);

  if (!usuario) {
    throw new HttpError(404, 'No se encontró el usuario indicado.');
  }

  const existing = await prisma.usuarioAuditoria.findFirst({
    where: { idAudit: auditId, idUser: data.idUser },
    select: { id: true },
  });

  if (existing) {
    throw new HttpError(409, 'El usuario ya está asignado a esta auditoría.');
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const assignment = await tx.usuarioAuditoria.create({
        data: { idAudit: auditId, idUser: data.idUser, rol: data.rol },
        include: {
          usuario: { select: { id: true, name: true, ci: true, rol: true } },
        },
      });

      await createAssignmentNotification(tx, {
        idUser: data.idUser,
        audit: auditoria,
        teamId: assignment.id,
        rol: data.rol,
      });

      return assignment;
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new HttpError(409, 'El usuario ya está asignado a esta auditoría.');
    }

    throw error;
  }
}

export async function removeTeamMember(auditId, teamId, authUser) {
  await assertAuditAccess(authUser, auditId);

  const member = await prisma.usuarioAuditoria.findFirst({
    where: { id: teamId, idAudit: auditId },
    select: { id: true },
  });

  if (!member) {
    throw new HttpError(404, 'No se encontró el miembro del equipo solicitado.');
  }

  await prisma.usuarioAuditoria.delete({ where: { id: teamId } });
  return { message: 'Miembro del equipo eliminado correctamente.' };
}

async function assertCurrentUserPassword(userId, password) {
  const user = await prisma.usuario.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) {
    throw new HttpError(404, 'No se encontró el usuario autenticado.');
  }

  const passwordIsValid = await bcrypt.compare(password, user.password);

  if (!passwordIsValid) {
    throw new HttpError(400, 'La contraseña ingresada no es correcta.');
  }
}

async function removeStoredFile(folder, fileName) {
  if (!fileName) return;

  try {
    await unlink(resolveStoredFile(folder, fileName));
  } catch {
    // El archivo puede no existir ya; la eliminación del registro continúa.
  }
}

export async function deleteAuditoria(id, input, authUser) {
  const { password } = parseOrThrow(deleteAuditoriaSchema, input);
  await assertAuditAccess(authUser, id);
  await assertCurrentUserPassword(authUser.id, password);

  const auditoria = await prisma.auditoria.findUnique({
    where: { id },
    select: {
      id: true,
      cedulas: { select: { fileName: true } },
      formatos: { select: { fileName: true } },
    },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría solicitada.');
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.respuesta.deleteMany({
        where: { detalle: { solicitud: { auditId: id } } },
      });
      await tx.ratificacion.deleteMany({
        where: { detalle: { solicitud: { auditId: id } } },
      });
      await tx.detalleSolicitud.deleteMany({
        where: { solicitud: { auditId: id } },
      });
      await tx.solicitud.deleteMany({ where: { auditId: id } });
      await tx.cedula.deleteMany({ where: { auditId: id } });
      await tx.formatoExpediente.deleteMany({ where: { auditId: id } });
      await tx.notificacion.deleteMany({ where: { idAudit: id } });
      await tx.usuarioAuditoria.deleteMany({ where: { idAudit: id } });
      await tx.auditoria.delete({ where: { id } });
    });
  } catch (error) {
    if (error.code === 'P2003') {
      throw new HttpError(409, 'No se puede eliminar porque tiene registros asociados.');
    }

    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró la auditoría solicitada.');
    }

    throw error;
  }

  await Promise.all([
    ...auditoria.cedulas.map((cedula) => removeStoredFile('cedulas', cedula.fileName)),
    ...auditoria.formatos.map((formato) => removeStoredFile('formatos', formato.fileName)),
  ]);

  return { message: 'Auditoría eliminada correctamente.' };
}
