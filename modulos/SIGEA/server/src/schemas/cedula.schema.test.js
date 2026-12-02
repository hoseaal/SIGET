import assert from 'node:assert/strict';
import test from 'node:test';
import { cedulaQuerySchema, createCedulaSchema, updateCedulaSchema } from './cedula.schema.js';

test('accepts a minimal cédula with auditId and code', () => {
  const result = createCedulaSchema.safeParse({ auditId: 1, code: 'CED-001' });

  assert.equal(result.success, true);
  assert.deepEqual(result.data, { auditId: 1, code: 'CED-001' });
});

test('trims code and description', () => {
  const result = createCedulaSchema.safeParse({
    auditId: 2,
    code: '  CED-002  ',
    description: '  Observación  ',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.code, 'CED-002');
  assert.equal(result.data.description, 'Observación');
});

test('rejects missing or invalid fields', () => {
  assert.equal(createCedulaSchema.safeParse({ code: 'CED-001' }).success, false);
  assert.equal(createCedulaSchema.safeParse({ auditId: 1 }).success, false);
  assert.equal(createCedulaSchema.safeParse({ auditId: 0, code: 'CED-001' }).success, false);
  assert.equal(createCedulaSchema.safeParse({ auditId: 1, code: '  ' }).success, false);
  assert.equal(createCedulaSchema.safeParse({ auditId: 1, code: 'X'.repeat(51) }).success, false);
  assert.equal(
    createCedulaSchema.safeParse({ auditId: 1, code: 'CED-001', description: 'X'.repeat(501) })
      .success,
    false,
  );
});

test('rejects unknown fields with strict mode', () => {
  assert.equal(
    createCedulaSchema.safeParse({ auditId: 1, code: 'CED-001', extra: true }).success,
    false,
  );
});

test('update schema accepts partial data', () => {
  assert.equal(updateCedulaSchema.safeParse({ code: 'CED-003' }).success, true);
  assert.equal(updateCedulaSchema.safeParse({ auditId: 2 }).success, true);
  assert.equal(updateCedulaSchema.safeParse({}).success, true);
});

test('query schema coerces auditId from string', () => {
  const result = cedulaQuerySchema.safeParse({ auditId: '7' });

  assert.equal(result.success, true);
  assert.equal(result.data.auditId, 7);
  assert.equal(cedulaQuerySchema.safeParse({}).success, true);
  assert.equal(cedulaQuerySchema.safeParse({ auditId: 'abc' }).success, false);
});
