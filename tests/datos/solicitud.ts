import { randomUUID } from 'node:crypto';

// Datos sintéticos: cada llamada genera un cliente, una cotización y una llave nuevos.
// La estructura y los valores base son los del ejemplo del enunciado.
export function nuevaSolicitud(cambios: Record<string, unknown> = {}) {
  const sufijo = randomUUID().slice(0, 8);
  return {
    customerId: `CLI-TEST-${sufijo}`,
    insurerCode: 'ALLIANZ_CO',
    policyQuoteId: `QT-TEST-${sufijo}`,
    totalPremium: 1200000,
    installments: 6,
    idempotencyKey: randomUUID() as string,
    ...cambios,
  };
}
