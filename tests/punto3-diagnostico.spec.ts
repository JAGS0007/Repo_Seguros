import { test, expect, Page } from '@playwright/test';

// Evidencia del diagnóstico: reproduce los pasos del test original
// y muestra en qué condiciones se equivoca.
async function leerCuotaComoElOriginal(page: Page) {
  await page.goto('/financiacion/simulador');
  await page.fill('#prima', '1200000');
  await page.click('button:has-text("Calcular cuotas")');
  await page.waitForTimeout(3000);
  return page.textContent('.valor-cuota');
}

test('el original lee vacío cuando el cálculo tarda más de 3 segundos', async ({ page }) => {
  await page.route('**/__mock/cuota*', async (ruta) => {
    await new Promise((listo) => setTimeout(listo, 4000));
    await ruta.continue();
  });
  expect(await leerCuotaComoElOriginal(page)).toBe('');

  // La aserción con espera propia sí alcanza a ver el valor.
  await expect(page.getByTestId('valor-cuota')).toHaveText(/\$[1-9]/, { timeout: 10_000 });
});

test('el original da por bueno un valor roto como $NaN', async ({ page }) => {
  await page.route('**/__mock/cuota*', (ruta) => ruta.fulfill({ json: { cuota: 'error' } }));
  const cuota = await leerCuotaComoElOriginal(page);
  expect(cuota).toBe('$NaN');
  expect(cuota).toContain('$'); // la validación original pasa aunque el dato esté mal
});
