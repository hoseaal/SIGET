import { z } from 'zod';
import { AuditoriaRol, StatusAuditoria } from '@prisma/client';

export const statusAuditoriaSchema = z.enum(StatusAuditoria, {
  error: 'El estado indicado no es válido.',
});

export const auditoriaRolSchema = z.enum(AuditoriaRol, {
  error: 'El rol de auditoría indicado no es válido.',
});

const idSchema = z.number()
  .int('El identificador debe ser un número entero positivo.')
  .min(1, 'El identificador debe ser un número entero positivo.')
  .max(2_147_483_647, 'El identificador excede el valor permitido.');

const auditNumberSchema = z.number()
  .int('El número de auditoría debe ser un número entero positivo.')
  .min(1, 'El número de auditoría debe ser un número entero positivo.')
  .max(2_147_483_647, 'El número de auditoría excede el valor permitido.');

const dateSchema = z.coerce.date({
  error: 'La fecha indicada no es válida.',
});

const teamMemberSchema = z.object({
  idUser: idSchema,
  rol: auditoriaRolSchema,
}).strict();

const auditoriaBaseSchema = z.object({
  auditNumber: auditNumberSchema,
  entityId: idSchema,
  typeId: idSchema,
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
  status: statusAuditoriaSchema.optional(),
}).strict();

export const createAuditoriaSchema = auditoriaBaseSchema
  .extend({
    team: z.array(teamMemberSchema).max(50, 'El equipo no puede superar 50 integrantes.').optional(),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    { path: ['endDate'], message: 'La fecha de cierre no puede ser anterior a la fecha de inicio.' },
  )
  .refine(
    (data) => new Set((data.team || []).map((member) => member.idUser)).size === (data.team || []).length,
    { path: ['team'], message: 'No se puede asignar dos veces al mismo usuario.' },
  );

export const updateAuditoriaSchema = auditoriaBaseSchema.partial();

export const deleteAuditoriaSchema = z.object({
  password: z.string()
    .min(1, 'La contraseña es obligatoria.')
    .refine(
      (password) => Buffer.byteLength(password, 'utf8') <= 72,
      'La contraseña no puede superar 72 bytes.',
    ),
}).strict();

export const addTeamMemberSchema = teamMemberSchema;

const queryIdSchema = z.coerce.number()
  .int('El identificador debe ser un número entero positivo.')
  .min(1, 'El identificador debe ser un número entero positivo.')
  .max(2_147_483_647, 'El identificador excede el valor permitido.');

export const auditoriaQuerySchema = z.object({
  status: statusAuditoriaSchema.optional(),
  entityId: queryIdSchema.optional(),
  typeId: queryIdSchema.optional(),
});
