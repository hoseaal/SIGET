import { z } from 'zod';
import { ciSchema, passwordSchema, userRolSchema } from './auth.schema.js';

const nameSchema = z.string()
  .trim()
  .min(2, 'El nombre debe tener entre 2 y 100 caracteres.')
  .max(100, 'El nombre debe tener entre 2 y 100 caracteres.');

export const createUserSchema = z.object({
  name: nameSchema,
  ci: ciSchema,
  password: passwordSchema,
  rol: userRolSchema,
}).strict();

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  rol: userRolSchema.optional(),
}).strict();

export const updateOwnProfileSchema = z.object({
  name: nameSchema,
}).strict();

export const changePasswordSchema = z.object({
  password: passwordSchema,
}).strict();

export const changeOwnPasswordSchema = z.object({
  currentPassword: z.string()
    .min(1, 'La contraseña actual es obligatoria.')
    .refine(
      (password) => Buffer.byteLength(password, 'utf8') <= 72,
      'La contraseña actual no puede superar 72 bytes.',
    ),
  password: passwordSchema,
}).strict();
