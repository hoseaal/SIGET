import { prisma } from '../config/prisma.js';
import { GLOBAL_AUDIT_ROLES } from '../config/permissions.js';
import { HttpError } from './http-error.js';

export function hasGlobalAuditAccess(authUser) {
  return Boolean(authUser && GLOBAL_AUDIT_ROLES.includes(authUser.rol));
}

export async function findAuditAssignment(authUser, auditId) {
  if (!authUser) {
    throw new HttpError(401, 'Se requiere una sesión válida.');
  }

  if (hasGlobalAuditAccess(authUser)) {
    return null;
  }

  const assignment = await prisma.usuarioAuditoria.findFirst({
    where: { idUser: authUser.id, idAudit: auditId },
    select: { id: true, rol: true, createdAt: true },
  });

  if (!assignment) {
    throw new HttpError(403, 'No tienes acceso a esta auditoría.');
  }

  return assignment;
}

export async function assertAuditAccess(authUser, auditId) {
  await findAuditAssignment(authUser, auditId);
}
