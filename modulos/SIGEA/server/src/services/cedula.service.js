import { unlink } from 'node:fs/promises';
import { prisma } from '../config/prisma.js';
import {
  cedulaQuerySchema,
  createCedulaSchema,
  updateCedulaSchema,
} from '../schemas/cedula.schema.js';
import { assertAuditAccess, hasGlobalAuditAccess } from '../utils/auditAccess.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';
import { resolveStoredFile, toStoredFile } from '../middleware/upload.middleware.js';

async function assertAuditoriaExists(auditId) {
  const auditoria = await prisma.auditoria.findUnique({
    where: { id: auditId },
    select: { id: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría indicada.');
  }
}

function withFileData(data, file) {
  if (!file) return data;
  return { ...data, ...toStoredFile(file) };
}

async function removeFile(fileName) {
  if (!fileName) return;

  try {
    await unlink(resolveStoredFile('cedulas', fileName));
  } catch {
    // El archivo puede no existir ya; la eliminación del registro continua.
  }
}

export async function listCedulas(filters = {}, authUser) {
  const { auditId } = parseOrThrow(cedulaQuerySchema, filters);
  const where = {};

  if (auditId) where.auditId = auditId;
  if (!hasGlobalAuditAccess(authUser)) {
    where.auditoria = {
      ...(auditId ? { id: auditId } : {}),
      equipo: { some: { idUser: authUser.id } },
    };
    delete where.auditId;
  }

  return prisma.cedula.findMany({
    where,
    include: {
      auditoria: { include: { ente: true, tipo: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCedula(input, authUser, file) {
  try {
    const data = parseOrThrow(createCedulaSchema, input);
    await assertAuditoriaExists(data.auditId);
    await assertAuditAccess(authUser, data.auditId);

    return await prisma.cedula.create({
      data: withFileData({ ...data, uploadedById: authUser.id }, file),
      include: { uploadedBy: { select: { id: true, name: true } } },
    });
  } catch (error) {
    await removeFile(file?.filename);
    throw error;
  }
}

export async function updateCedula(id, input, authUser, file) {
  try {
    const data = parseOrThrow(updateCedulaSchema, input);

    if (Object.keys(data).length === 0 && !file) {
      throw new HttpError(400, 'Debe indicar al menos un campo para actualizar.');
    }

    const current = await prisma.cedula.findUnique({
      where: { id },
      select: { auditId: true, fileName: true },
    });

    if (!current) {
      throw new HttpError(404, 'No se encontró la cédula solicitada.');
    }

    await assertAuditAccess(authUser, current.auditId);

    if (data.auditId) {
      await assertAuditoriaExists(data.auditId);
      await assertAuditAccess(authUser, data.auditId);
    }

    const updated = await prisma.cedula.update({
      where: { id },
      data: withFileData(data, file),
      include: { uploadedBy: { select: { id: true, name: true } } },
    });

    if (file && current.fileName) {
      await removeFile(current.fileName);
    }

    return updated;
  } catch (error) {
    await removeFile(file?.filename);
    throw error;
  }
}

export async function deleteCedula(id, authUser) {
  const current = await prisma.cedula.findUnique({
    where: { id },
    select: { auditId: true, fileName: true },
  });

  if (!current) {
    throw new HttpError(404, 'No se encontró la cédula solicitada.');
  }

  await assertAuditAccess(authUser, current.auditId);

  try {
    await prisma.cedula.delete({ where: { id } });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró la cédula solicitada.');
    }

    throw error;
  }

  await removeFile(current.fileName);
  return { message: 'Cédula eliminada correctamente.' };
}

export async function getCedulaFile(id, authUser) {
  const cedula = await prisma.cedula.findUnique({
    where: { id },
    select: {
      auditId: true,
      fileName: true,
      originalName: true,
      mimeType: true,
    },
  });

  if (!cedula) {
    throw new HttpError(404, 'No se encontró la cédula solicitada.');
  }

  await assertAuditAccess(authUser, cedula.auditId);

  if (!cedula.fileName) {
    throw new HttpError(404, 'La cédula no tiene un archivo adjunto.');
  }

  return {
    path: resolveStoredFile('cedulas', cedula.fileName),
    fileName: cedula.originalName || cedula.fileName,
    mimeType: cedula.mimeType || 'application/octet-stream',
  };
}
