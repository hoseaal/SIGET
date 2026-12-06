import { unlink } from 'node:fs/promises';
import { prisma } from '../config/prisma.js';
import {
  createPlantillaFormatoSchema,
  plantillaFormatoQuerySchema,
} from '../schemas/plantillaFormato.schema.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';
import { resolveStoredFile, toStoredFile } from '../middleware/upload.middleware.js';

async function assertTipoExists(typeId) {
  const tipo = await prisma.auditoriaTipo.findUnique({
    where: { id: typeId },
    select: { id: true },
  });

  if (!tipo) {
    throw new HttpError(404, 'No se encontró el tipo de auditoría indicado.');
  }
}

async function removeFile(fileName) {
  if (!fileName) return;

  try {
    await unlink(resolveStoredFile('plantillas', fileName));
  } catch {
    // El archivo puede no existir ya; la eliminación del registro continua.
  }
}

export async function listPlantillas(filters = {}) {
  const { typeId } = parseOrThrow(plantillaFormatoQuerySchema, filters);

  return prisma.plantillaFormato.findMany({
    where: typeId ? { typeId } : undefined,
    include: {
      tipo: { select: { id: true, nameType: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createPlantilla(input, authUser, file) {
  if (!file) {
    throw new HttpError(400, 'Debe adjuntar un archivo PDF, Word o Excel.');
  }

  try {
    const data = parseOrThrow(createPlantillaFormatoSchema, input);
    await assertTipoExists(data.typeId);

    return await prisma.plantillaFormato.create({
      data: {
        ...data,
        ...toStoredFile(file),
        uploadedById: authUser.id,
      },
      include: {
        tipo: { select: { id: true, nameType: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
    });
  } catch (error) {
    await removeFile(file.filename);
    throw error;
  }
}

export async function deletePlantilla(id) {
  const plantilla = await prisma.plantillaFormato.findUnique({
    where: { id },
    select: { id: true, fileName: true },
  });

  if (!plantilla) {
    throw new HttpError(404, 'No se encontró la plantilla solicitada.');
  }

  await prisma.plantillaFormato.delete({ where: { id } });
  await removeFile(plantilla.fileName);
  return { message: 'Plantilla eliminada correctamente.' };
}

export async function getPlantillaFile(id) {
  const plantilla = await prisma.plantillaFormato.findUnique({
    where: { id },
    select: { fileName: true, originalName: true, mimeType: true },
  });

  if (!plantilla) {
    throw new HttpError(404, 'No se encontró la plantilla solicitada.');
  }

  return {
    path: resolveStoredFile('plantillas', plantilla.fileName),
    fileName: plantilla.originalName || plantilla.fileName,
    mimeType: plantilla.mimeType || 'application/octet-stream',
  };
}
