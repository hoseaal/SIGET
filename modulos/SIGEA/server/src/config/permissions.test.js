import test from 'node:test';
import assert from 'node:assert/strict';
import { PERMISSIONS } from './permissions.js';
import { rolesFor } from '../../../client/src/utils/permissions.js';

const normalize = (roles) => [...roles].sort();

test('expedientes.create solo permite dirección y supervisión', () => {
  assert.deepEqual(
    normalize(PERMISSIONS.expedientes.create),
    normalize(['DIRECTOR', 'JEFE_DIVISION_GENERAL', 'SUPERVISOR']),
  );
});

test('expedientes.update conserva los roles operativos', () => {
  for (const rol of ['ABOGADO', 'ANALISTA_ADMINISTRATIVO', 'AUDITOR']) {
    assert.ok(PERMISSIONS.expedientes.update.includes(rol));
  }
});

test('expedientes.delete solo permite dirección', () => {
  assert.deepEqual(
    normalize(PERMISSIONS.expedientes.delete),
    normalize(['DIRECTOR', 'JEFE_DIVISION_GENERAL']),
  );
});

for (const [module, actions] of Object.entries(PERMISSIONS)) {
  for (const [action, roles] of Object.entries(actions)) {
    test(`${module}.${action} coincide entre backend y frontend`, () => {
      assert.deepEqual(normalize(roles), normalize(rolesFor(module, action)));
    });
  }
}
