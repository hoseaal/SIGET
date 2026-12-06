import { unlink } from 'node:fs/promises';
import { prisma } from '../config/prisma.js';
import {
  createFormatoExpedienteSchema,
  formatoExpedienteQuerySchema,
} from '../schemas/formatoExpediente.schema.js';
import { assertAuditAccess, hasGlobalAuditAccess } from '../utils/auditAccess.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';
import { resolveStoredFile, toStoredFile } from '../middleware/upload.middleware.js';

async function assertAuditoriaExists(auditId) {
  const auditoria = await prisma.auditoria.findUnique({
    where: { id: auditId },
    select: { id: true, typeId: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría indicada.');
  }

  return auditoria;
}

async function removeFile(fileName) {
  if (!fileName) return;

  try {
    await unlink(resolveStoredFile('formatos', fileName));
  } catch {
    // El archivo puede no existir ya; la eliminación del registro continua.
  }
}

export async function listFormatos(filters = {}, authUser) {
  const { auditId } = parseOrThrow(formatoExpedienteQuerySchema, filters);
  const where = {};

  if (auditId) where.auditId = auditId;
  if (!hasGlobalAuditAccess(authUser)) {
    where.auditoria = {
      ...(auditId ? { id: auditId } : {}),
      equipo: { some: { idUser: authUser.id } },
    };
    delete where.auditId;
  }

  return prisma.formatoExpediente.findMany({
    where,
    include: {
      auditoria: { include: { ente: true, tipo: true } },
      plantilla: { select: { id: true, name: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createFormato(input, authUser, file) {
  if (!file) {
    throw new HttpError(400, 'Debe adjuntar un archivo PDF, Word o Excel.');
  }

  try {
    const data = parseOrThrow(createFormatoExpedienteSchema, input);
    const auditoria = await assertAuditoriaExists(data.auditId);
    await assertAuditAccess(authUser, data.auditId);

    if (data.templateId) {
      const plantilla = await prisma.plantillaFormato.findUnique({
        where: { id: data.templateId },
        select: { id: true, typeId: true },
      });

      if (!plantilla) {
        throw new HttpError(404, 'No se encontró la plantilla indicada.');
      }

      if (plantilla.typeId !== auditoria.typeId) {
        throw new HttpError(400, 'La plantilla no corresponde al tipo de auditoría del expediente.');
      }
    }

    return await prisma.formatoExpediente.create({
      data: {
        auditId: data.auditId,
        templateId: data.templateId,
        name: data.name,
        description: data.description,
        ...toStoredFile(file),
        uploadedById: authUser.id,
      },
      include: {
        auditoria: { include: { ente: true, tipo: true } },
        plantilla: { select: { id: true, name: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
    });
  } catch (error) {
    await removeFile(file.filename);
    throw error;
  }
}

export async function deleteFormato(id, authUser) {
  const formato = await prisma.formatoExpediente.findUnique({
    where: { id },
    select: { id: true, auditId: true, fileName: true, uploadedById: true },
  });

  if (!formato) {
    throw new HttpError(404, 'No se encontró el formato solicitado.');
  }

  await assertAuditAccess(authUser, formato.auditId);

  if (!hasGlobalAuditAccess(authUser) && formato.uploadedById !== authUser.id) {
    throw new HttpError(403, 'Solo quien subió el formato o la dirección puede eliminarlo.');
  }

  await prisma.formatoExpediente.delete({ where: { id } });
  await removeFile(formato.fileName);
  return { message: 'Formato eliminado correctamente.' };
}

export async function getFormatoFile(id, authUser) {
  const formato = await prisma.formatoExpediente.findUnique({
    where: { id },
    select: {
      auditId: true,
      fileName: true,
      originalName: true,
      mimeType: true,
    },
  });

  if (!formato) {
    throw new HttpError(404, 'No se encontró el formato solicitado.');
  }

  await assertAuditAccess(authUser, formato.auditId);

  return {
    path: resolveStoredFile('formatos', formato.fileName),
    fileName: formato.originalName || formato.fileName,
    mimeType: formato.mimeType || 'application/octet-stream',
  };
}
