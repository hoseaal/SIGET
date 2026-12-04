import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateSolicitudStatus } from './solicitudStatus.js';

const detail = (status) => ({ status });

test('sin detalles mantiene la solicitud en espera', () => {
  assert.equal(aggregateSolicitudStatus([]), 'EN_ESPERA');
});

test('mantiene EN_ESPERA si queda algún detalle pendiente', () => {
  assert.equal(
    aggregateSolicitudStatus([detail('RESPONDIDA'), detail('EN_ESPERA')]),
    'EN_ESPERA',
  );
});

test('marca VENCIDA solo cuando todos los detalles vencieron', () => {
  assert.equal(
    aggregateSolicitudStatus([detail('VENCIDA'), detail('VENCIDA')]),
    'VENCIDA',
  );
  assert.equal(
    aggregateSolicitudStatus([detail('VENCIDA'), detail('RESPONDIDA')]),
    'EN_ESPERA',
  );
});

test('marca RESPONDIDA cuando ya no hay pendientes y alguno fue respondido', () => {
  assert.equal(
    aggregateSolicitudStatus([detail('RESPONDIDA'), detail('RATIFICADA')]),
    'RESPONDIDA',
  );
});

test('marca RATIFICADA cuando todos los detalles cerrados fueron ratificados', () => {
  assert.equal(
    aggregateSolicitudStatus([detail('RATIFICADA'), detail('RATIFICADA')]),
    'RATIFICADA',
  );
  assert.equal(
    aggregateSolicitudStatus([detail('RATIFICADA'), detail('DERIVADA')]),
    'RATIFICADA',
  );
});

test('marca DERIVADA cuando todos los detalles fueron derivados', () => {
  assert.equal(
    aggregateSolicitudStatus([detail('DERIVADA'), detail('DERIVADA')]),
    'DERIVADA',
  );
});
