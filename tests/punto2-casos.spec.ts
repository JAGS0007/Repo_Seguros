import { test, expect, APIRequestContext } from '@playwright/test';
import { nuevaSolicitud } from './datos/solicitud';

const RUTA = '/api/v1/financing/applications';

async function registrosDe(request: APIRequestContext, idempotencyKey: string) {
  const respuesta = await request.get('/__mock/registros', { params: { idempotencyKey } });
  return respuesta.json();
}

// CP-02 (reintento con la misma llave) está en punto2-snippet.spec.ts

test('CP-01 solicitud válida queda creada y sincronizada', async ({ request }) => {
  const solicitud = nuevaSolicitud();
  const respuesta = await request.post(RUTA, { data: solicitud });

  expect(respuesta.status()).toBe(201);
  expect((await respuesta.json()).status).toBe('PENDING_DISBURSEMENT');

  const { salesforce, erp } = await registrosDe(request, solicitud.idempotencyKey);
  expect(salesforce).toHaveLength(1);
  expect(erp).toHaveLength(1);
  expect(erp[0]).toMatchObject(solicitud);
});

test('CP-03 dos envíos simultáneos con la misma llave crean un solo registro', async ({ request }) => {
  const solicitud = nuevaSolicitud();
  const respuestas = await Promise.all([
    request.post(RUTA, { data: solicitud }),
    request.post(RUTA, { data: solicitud }),
  ]);

  expect(respuestas.map((r) => r.status()).sort()).toEqual([201, 409]);
  const { salesforce, erp } = await registrosDe(request, solicitud.idempotencyKey);
  expect(salesforce).toHaveLength(1);
  expect(erp).toHaveLength(1);
});

test('CP-04 si falla el ERP no queda nada registrado y el reintento funciona', async ({ request }) => {
  const solicitud = nuevaSolicitud();
  await request.post('/__mock/fallos', {
    data: { idempotencyKey: solicitud.idempotencyKey, sistema: 'erp' },
  });

  const fallida = await request.post(RUTA, { data: solicitud });
  expect(fallida.status()).toBeGreaterThanOrEqual(500);
  expect(await registrosDe(request, solicitud.idempotencyKey)).toEqual({ salesforce: [], erp: [] });

  const reintento = await request.post(RUTA, { data: solicitud });
  expect(reintento.status()).toBe(201);
  const { salesforce, erp } = await registrosDe(request, solicitud.idempotencyKey);
  expect(salesforce).toHaveLength(1);
  expect(erp).toHaveLength(1);
});

for (const cambio of [{ totalPremium: 0 }, { totalPremium: -1200000 }, { installments: 0 }]) {
  test(`CP-05 rechaza dato financiero inválido ${JSON.stringify(cambio)}`, async ({ request }) => {
    const solicitud = nuevaSolicitud(cambio);
    const respuesta = await request.post(RUTA, { data: solicitud });

    expect(respuesta.status()).toBeGreaterThanOrEqual(400);
    expect(respuesta.status()).toBeLessThan(500);
    expect(await registrosDe(request, solicitud.idempotencyKey)).toEqual({ salesforce: [], erp: [] });
  });
}
