import { prisma } from '../config/prisma.js';
import {
  createSolicitudSchema,
  answerDetailSchema,
  solicitudQuerySchema,
} from '../schemas/solicitud.schema.js';
import { addBusinessDays } from './businessDays.service.js';
import { assertAuditAccess, hasGlobalAuditAccess } from '../utils/auditAccess.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';
import { aggregateSolicitudStatus } from '../utils/solicitudStatus.js';

async function findDetail(id) {
  const detail = await prisma.detalleSolicitud.findUnique({
    where: { id },
    include: { ratificaciones: { orderBy: { ratificationNumber: 'asc' } } },
  });

  if (!detail) {
    throw new HttpError(404, 'No se encontró el detalle de solicitud solicitado.');
  }

  return detail;
}

async function assertDetailAccess(detail, authUser) {
  const solicitud = await prisma.solicitud.findUnique({
    where: { id: detail.idRequest },
    select: { auditId: true },
  });

  if (!solicitud) {
    throw new HttpError(404, 'No se encontró la solicitud asociada.');
  }

  await assertAuditAccess(authUser, solicitud.auditId);
}

async function syncSolicitudStatus(tx, solicitudId) {
  const details = await tx.detalleSolicitud.findMany({
    where: { idRequest: solicitudId },
    select: { status: true },
  });

  await tx.solicitud.update({
    where: { id: solicitudId },
    data: { status: aggregateSolicitudStatus(details) },
  });
}

export async function createSolicitud(input, authUser) {
  const data = parseOrThrow(createSolicitudSchema, input);

  const auditoria = await prisma.auditoria.findUnique({
    where: { id: data.auditId },
    select: { id: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría indicada.');
  }

  await assertAuditAccess(authUser, data.auditId);

  const dueDate = addBusinessDays(new Date(), data.businessDays);

  return prisma.solicitud.create({
    data: {
      auditId: data.auditId,
      businessDays: data.businessDays,
      dueDate,
      detalles: {
        create: data.detalles.map((detailRequest) => ({
          detailRequest,
          dueDate,
        })),
      },
    },
    include: { detalles: true },
  });
}

export async function listSolicitudes(filters = {}, authUser) {
  const { auditId, status } = parseOrThrow(solicitudQuerySchema, filters);
  const where = {};

  if (auditId) where.auditId = auditId;
  if (status) where.status = status;
  if (!hasGlobalAuditAccess(authUser)) {
    where.auditoria = {
      ...(auditId ? { id: auditId } : {}),
      equipo: { some: { idUser: authUser.id } },
    };
    delete where.auditId;
  }

  return prisma.solicitud.findMany({
    where,
    include: {
      auditoria: { include: { ente: true, tipo: true } },
      detalles: {
        include: { respuestas: true, ratificaciones: true },
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function answerDetail(id, input, authUser) {
  const { responseText } = parseOrThrow(answerDetailSchema, input);
  const detail = await findDetail(id);
  await assertDetailAccess(detail, authUser);

  return prisma.$transaction(async (tx) => {
    const respuesta = await tx.respuesta.create({ data: { detailId: id, responseText } });
    const detalle = await tx.detalleSolicitud.update({
      where: { id },
      data: { status: 'RESPONDIDA' },
    });

    await syncSolicitudStatus(tx, detail.idRequest);

    return { detalle, respuesta };
  });
}

export async function ratifyDetail(id, authUser) {
  const detail = await findDetail(id);
  await assertDetailAccess(detail, authUser);
  const totalRatifications = detail.ratificaciones.length;

  if (totalRatifications >= 2) {
    const detalle = await prisma.$transaction(async (tx) => {
      const updated = await tx.detalleSolicitud.update({
        where: { id },
        data: { status: 'DERIVADA' },
      });

      await syncSolicitudStatus(tx, detail.idRequest);

      return updated;
    });

    return {
      created: false,
      body: {
        message: 'El detalle ya fue ratificado dos veces; se derivó para su tratamiento.',
        detalle,
        ratificaciones: detail.ratificaciones,
      },
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const ratificacion = await tx.ratificacion.create({
        data: {
          detailId: id,
          ratificationNumber: totalRatifications + 1,
        },
      });

      const detalle = await tx.detalleSolicitud.update({
        where: { id },
        data: { status: 'RATIFICADA' },
      });

      await syncSolicitudStatus(tx, detail.idRequest);

      return { ratificacion, detalle };
    });

    return {
      created: true,
      body: {
        message: `Ratificación número ${result.ratificacion.ratificationNumber} registrada.`,
        ...result,
      },
    };
  } catch (error) {
    if (error.code === 'P2002') {
      throw new HttpError(409, 'La ratificación indicada ya existe para este detalle.');
    }

    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró el detalle de solicitud solicitado.');
    }

    throw error;
  }
}