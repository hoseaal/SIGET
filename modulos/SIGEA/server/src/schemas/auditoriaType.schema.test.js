import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuditoriaTypeSchema } from './auditoriaType.schema.js';

test('accepts and trims a valid type name', () => {
  const result = createAuditoriaTypeSchema.safeParse({ nameType: '  Auditoría financiera  ' });

  assert.equal(result.success, true);
  assert.equal(result.data.nameType, 'Auditoría financiera');
});

test('rejects missing, short or long names', () => {
  assert.equal(createAuditoriaTypeSchema.safeParse({}).success, false);
  assert.equal(createAuditoriaTypeSchema.safeParse({ nameType: 'A' }).success, false);
  assert.equal(createAuditoriaTypeSchema.safeParse({ nameType: 'X'.repeat(101) }).success, false);
});

test('rejects unknown fields with strict mode', () => {
  assert.equal(
    createAuditoriaTypeSchema.safeParse({ nameType: 'Financiera', extra: true }).success,
    false,
  );
});
