# Prueba técnica QA: financiación de pólizas

Las respuestas a los cuatro puntos están en [Prueba_Tecnica_QA_Resuelta.pdf](Prueba_Tecnica_QA_Resuelta.pdf).
El código corresponde a los puntos 2 y 3 y usa Playwright para API y web.

## Ejecutar

```
npm install
npx playwright install chromium
npm test
```

El servidor de prueba (`mock/servidor.js`) arranca solo en el puerto 4010.

## Qué hay

| Archivo | Contenido |
|---|---|
| `Prueba_Tecnica_QA_Resuelta.pdf` | Respuestas a los cuatro puntos |
| `tests/punto2-snippet.spec.ts` | Snippet pedido en el punto 2 (caso CP-02) |
| `tests/punto2-casos.spec.ts` | Los otros cuatro casos de la tabla |
| `tests/punto3-simulador.spec.ts` | Test del simulador corregido |
| `tests/punto3-diagnostico.spec.ts` | Demuestra dos de los errores del test original |
| `tests/datos/solicitud.ts` | Generador de datos sintéticos |
| `mock/servidor.js` | API y simulador locales |

## Para usarlo contra un ambiente real

1. Definir `BASE_URL` con la dirección del ambiente.
2. Reemplazar las llamadas a `/__mock/registros` y `/__mock/fallos` por la consulta
   real a Salesforce y al ERP. Esas rutas solo existen en el mock.
3. Confirmar que el simulador tenga la etiqueta "Prima" y `data-testid="valor-cuota"`.

No se usan datos reales de clientes: cada prueba genera los suyos.
