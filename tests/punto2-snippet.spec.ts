import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('un reintento con la misma idempotencyKey no duplica la financiación', async ({ request }) => {
  const idempotencyKey = randomUUID();
  const solicitud = {
    customerId: `CLI-TEST-${idempotencyKey.slice(0, 8)}`,
    insurerCode: 'ALLIANZ_CO',
    policyQuoteId: `QT-TEST-${idempotencyKey.slice(0, 8)}`,
    totalPremium: 1200000,
    installments: 6,
    idempotencyKey,
  };

  // Primer envío: crea la solicitud
  const primero = await request.post('/api/v1/financing/applications', { data: solicitud });
  expect(primero.status()).toBe(201);
  expect((await primero.json()).status).toBe('PENDING_DISBURSEMENT');

  // Segundo envío idéntico: simula el reintento de n8n
  const segundo = await request.post('/api/v1/financing/applications', { data: solicitud });
  expect(segundo.status()).toBe(409);

  // Lo que importa al negocio: un solo registro en cada sistema
  const consulta = await request.get('/__mock/registros', { params: { idempotencyKey } });
  const { erp, salesforce } = await consulta.json();
  expect(erp).toHaveLength(1);
  expect(salesforce).toHaveLength(1);
});
