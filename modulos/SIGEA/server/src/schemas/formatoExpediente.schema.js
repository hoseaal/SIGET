import { z } from 'zod';

const queryIdSchema = z.coerce.number()
  .int('El identificador debe ser un número entero positivo.')
  .min(1, 'El identificador debe ser un número entero positivo.')
  .max(2_147_483_647, 'El identificador excede el valor permitido.');

export const createFormatoExpedienteSchema = z.object({
  auditId: queryIdSchema,
  templateId: queryIdSchema.optional(),
  name: z.string()
    .trim()
    .min(1, 'El nombre es obligatorio.')
    .max(150, 'El nombre no puede superar 150 caracteres.'),
  description: z.string()
    .trim()
    .max(500, 'La descripción no puede superar 500 caracteres.')
    .optional(),
}).strict();

export const formatoExpedienteQuerySchema = z.object({
  auditId: queryIdSchema.optional(),
});
