import { z } from 'zod';

const idSchema = z.number()
  .int('El identificador debe ser un número entero positivo.')
  .min(1, 'El identificador debe ser un número entero positivo.')
  .max(2_147_483_647, 'El identificador excede el valor permitido.');

const queryIdSchema = z.coerce.number()
  .int('El identificador debe ser un número entero positivo.')
  .min(1, 'El identificador debe ser un número entero positivo.')
  .max(2_147_483_647, 'El identificador excede el valor permitido.');

export const createCedulaSchema = z.object({
  auditId: idSchema,
  code: z.string()
    .trim()
    .min(1, 'El código es obligatorio.')
    .max(50, 'El código no puede superar 50 caracteres.'),
  description: z.string()
    .trim()
    .max(500, 'La descripción no puede superar 500 caracteres.')
    .optional(),
  pdfPath: z.string()
    .trim()
    .max(500, 'La ruta del PDF no puede superar 500 caracteres.')
    .optional(),
}).strict();

export const updateCedulaSchema = createCedulaSchema.partial().strict();

export const cedulaQuerySchema = z.object({
  auditId: queryIdSchema.optional(),
});
