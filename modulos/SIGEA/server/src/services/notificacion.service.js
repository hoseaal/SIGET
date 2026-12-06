import { prisma } from '../config/prisma.js';

const AUDIT_ROLE_LABELS = {
  COORDINADOR: 'Coordinador',
  AUDITOR: 'Auditor',
  ASISTENTE: 'Asistente',
  SUPERVISOR: 'Supervisor',
};

function auditTitle(audit) {
  return `Expediente ${audit.auditNumber}${audit.ente?.name ? ` · ${audit.ente.name}` : ''}`;
}

export async function createAssignmentNotification(tx, { idUser, audit, teamId, rol }) {
  const client = tx || prisma;
  const roleLabel = AUDIT_ROLE_LABELS[rol] || rol;

  return client.notificacion.create({
    data: {
      idUser,
      idAudit: audit.id,
      teamId,
      tipo: 'ASIGNACION_AUDITORIA',
      titulo: 'Nuevo expediente asignado',
      mensaje: `Se te asignó el ${auditTitle(audit)} como ${roleLabel}.`,
    },
  });
}

export async function listNotifications(userId) {
  const [items, unread] = await Promise.all([
    prisma.notificacion.findMany({
      where: { idUser: userId },
      include: {
        auditoria: {
          select: {
            id: true,
            auditNumber: true,
            status: true,
            ente: { select: { name: true } },
          },
        },
        equipo: { select: { rol: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notificacion.count({ where: { idUser: userId, leidaAt: null } }),
  ]);

  return { items, unread };
}

export async function markNotificationRead(userId, id) {
  await prisma.notificacion.updateMany({
    where: { id, idUser: userId, leidaAt: null },
    data: { leidaAt: new Date() },
  });

  return { message: 'Notificación marcada como leída.' };
}

export async function markAuditNotificationsRead(userId, auditId) {
  await prisma.notificacion.updateMany({
    where: { idUser: userId, idAudit: auditId, leidaAt: null },
    data: { leidaAt: new Date() },
  });

  return { message: 'Notificaciones del expediente marcadas como leídas.' };
}

export async function markAllNotificationsRead(userId) {
  await prisma.notificacion.updateMany({
    where: { idUser: userId, leidaAt: null },
    data: { leidaAt: new Date() },
  });

  return { message: 'Notificaciones marcadas como leídas.' };
}
