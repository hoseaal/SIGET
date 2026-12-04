import test from 'node:test';
import assert from 'node:assert/strict';
import { PERMISSIONS } from './permissions.js';
import { rolesFor } from '../../../client/src/utils/permissions.js';

const normalize = (roles) => [...roles].sort();

for (const [module, actions] of Object.entries(PERMISSIONS)) {
  for (const [action, roles] of Object.entries(actions)) {
    test(`${module}.${action} coincide entre backend y frontend`, () => {
      assert.deepEqual(normalize(roles), normalize(rolesFor(module, action)));
    });
  }
}
