import { prisma } from '../config/prisma.js';
import { createAuditoriaTypeSchema } from '../schemas/auditoriaType.schema.js';
import { HttpError, parseOrThrow } from '../utils/http-error.js';

export async function listAuditoriaTypes() {
  return prisma.auditoriaTipo.findMany({ orderBy: { nameType: 'asc' } });
}

export async function createAuditoriaType(input) {
  const data = parseOrThrow(createAuditoriaTypeSchema, input);

  return prisma.auditoriaTipo.create({ data });
}
