import assert from 'node:assert/strict';
import test from 'node:test';
import { UserRol } from '@prisma/client';
import {
  changeOwnPasswordSchema,
  changePasswordSchema,
  createUserSchema,
  updateOwnProfileSchema,
  updateUserSchema,
} from './user.schema.js';

const validUser = {
  name: 'Ana Pérez',
  ci: 12345678,
  password: 'clave-segura-123',
  rol: UserRol.ABOGADO,
};

test('accepts a valid user payload and coerces the cédula', () => {
  const result = createUserSchema.safeParse({ ...validUser, ci: '12345678' });

  assert.equal(result.success, true);
  assert.equal(result.data.ci, 12345678);
  assert.equal(result.data.rol, UserRol.ABOGADO);
});

test('trims the name', () => {
  const result = createUserSchema.safeParse({ ...validUser, name: '  Ana Pérez  ' });

  assert.equal(result.success, true);
  assert.equal(result.data.name, 'Ana Pérez');
});

test('rejects missing required fields', () => {
  assert.equal(createUserSchema.safeParse({ ...validUser, name: undefined }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, ci: undefined }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, password: undefined }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, rol: undefined }).success, false);
});

test('rejects invalid values', () => {
  assert.equal(createUserSchema.safeParse({ ...validUser, ci: -1 }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, ci: 'abc' }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, rol: 'GERENTE' }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, password: 'corta' }).success, false);
  assert.equal(createUserSchema.safeParse({ ...validUser, name: 'A' }).success, false);
});

test('rejects unknown fields with strict mode', () => {
  assert.equal(createUserSchema.safeParse({ ...validUser, extra: true }).success, false);
});

test('update schema accepts name, rol or both', () => {
  assert.equal(updateUserSchema.safeParse({ name: 'Luis Gómez' }).success, true);
  assert.equal(updateUserSchema.safeParse({ rol: UserRol.SUPERVISOR }).success, true);
  assert.equal(updateUserSchema.safeParse({}).success, true);
  assert.equal(updateUserSchema.safeParse({ ci: 12345678 }).success, false);
});

test('password schema requires 10 to 72 bytes', () => {
  assert.equal(changePasswordSchema.safeParse({ password: 'clave-segura-123' }).success, true);
  assert.equal(changePasswordSchema.safeParse({ password: 'corta' }).success, false);
  assert.equal(changePasswordSchema.safeParse({ password: 'x'.repeat(73) }).success, false);
});

test('own profile schema accepts only a valid name', () => {
  assert.equal(updateOwnProfileSchema.safeParse({ name: 'Luis Gómez' }).success, true);
  assert.equal(updateOwnProfileSchema.safeParse({ name: '  Luis Gómez  ' }).success, true);
  assert.equal(updateOwnProfileSchema.safeParse({ name: 'A' }).success, false);
  assert.equal(updateOwnProfileSchema.safeParse({ name: 'x'.repeat(101) }).success, false);
  assert.equal(updateOwnProfileSchema.safeParse({}).success, false);
  assert.equal(updateOwnProfileSchema.safeParse({ name: 'Luis', rol: UserRol.DIRECTOR }).success, false);
});

test('own password schema requires current and new password', () => {
  const valid = { currentPassword: 'clave-vieja-123', password: 'clave-nueva-123' };

  assert.equal(changeOwnPasswordSchema.safeParse(valid).success, true);
  assert.equal(changeOwnPasswordSchema.safeParse({ ...valid, currentPassword: '' }).success, false);
  assert.equal(changeOwnPasswordSchema.safeParse({ ...valid, password: 'corta' }).success, false);
  assert.equal(changeOwnPasswordSchema.safeParse({ password: valid.password }).success, false);
  assert.equal(changeOwnPasswordSchema.safeParse({ ...valid, extra: true }).success, false);
});
