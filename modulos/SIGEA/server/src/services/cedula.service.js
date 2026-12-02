import { prisma } from '../config/prisma.js';
import {
  cedulaQuerySchema,
  createCedulaSchema,
  updateCedulaSchema,
} from '../schemas/cedula.schema.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';

async function assertAuditoriaExists(auditId) {
  const auditoria = await prisma.auditoria.findUnique({
    where: { id: auditId },
    select: { id: true },
  });

  if (!auditoria) {
    throw new HttpError(404, 'No se encontró la auditoría indicada.');
  }
}

export async function listCedulas(filters = {}) {
  const { auditId } = parseOrThrow(cedulaQuerySchema, filters);

  return prisma.cedula.findMany({
    where: auditId ? { auditId } : undefined,
    include: { auditoria: { include: { ente: true, tipo: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCedula(input) {
  const data = parseOrThrow(createCedulaSchema, input);
  await assertAuditoriaExists(data.auditId);

  return prisma.cedula.create({ data });
}

export async function updateCedula(id, input) {
  const data = parseOrThrow(updateCedulaSchema, input);

  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Debe indicar al menos un campo para actualizar.');
  }

  if (data.auditId) {
    await assertAuditoriaExists(data.auditId);
  }

  try {
    return await prisma.cedula.update({ where: { id }, data });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró la cédula solicitada.');
    }

    throw error;
  }
}

export async function deleteCedula(id) {
  try {
    await prisma.cedula.delete({ where: { id } });
    return { message: 'Cédula eliminada correctamente.' };
  } catch (error) {
    if (error.code === 'P2025') {
      throw new HttpError(404, 'No se encontró la cédula solicitada.');
    }

    throw error;
  }
}
