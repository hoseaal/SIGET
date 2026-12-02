import { z } from 'zod';

export const createAuditoriaTypeSchema = z.object({
  nameType: z.string()
    .trim()
    .min(2, 'El nombre del tipo debe tener entre 2 y 100 caracteres.')
    .max(100, 'El nombre del tipo debe tener entre 2 y 100 caracteres.'),
}).strict();
