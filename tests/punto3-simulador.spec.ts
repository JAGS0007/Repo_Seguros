import { test, expect } from '@playwright/test';

test('Calcular cuota de financiación', async ({ page }) => {
  await page.goto('/financiacion/simulador');

  await page.getByLabel('Prima').fill('1200000');
  await page.getByRole('button', { name: 'Calcular cuotas' }).click();

  // Espera hasta que aparezca un valor en pesos mayor que cero.
  // Rechaza vacío, "$0", "$NaN" y "$undefined".
  await expect(page.getByTestId('valor-cuota')).toHaveText(
    /^\s*\$\s?[1-9]\d{0,2}(\.\d{3})*\s*$/,
    { timeout: 10_000 },
  );
});
