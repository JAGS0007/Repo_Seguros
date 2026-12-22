// API y simulador de prueba. Reemplaza en local a los sistemas reales, que no
// están disponibles para este ejercicio. Todo vive en memoria.
//
// Las rutas /__mock/* existen solo aquí: sirven para consultar qué quedó
// registrado y para provocar fallos. No hacen parte del API de financiación.
const http = require('node:http');
const { randomUUID } = require('node:crypto');

const PUERTO = Number(process.env.PORT ?? 4010);

const llaves = new Set(); // idempotencyKey en proceso o ya registradas
const registros = { salesforce: [], erp: [] };
const fallos = new Map(); // idempotencyKey -> sistema que debe fallar una vez

const espera = (ms) => new Promise((listo) => setTimeout(listo, ms));

function responder(res, estado, cuerpo) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(cuerpo));
}

async function leerJson(req) {
  let texto = '';
  for await (const parte of req) texto += parte;
  return JSON.parse(texto);
}

function errorDeDatos(s) {
  for (const campo of ['customerId', 'insurerCode', 'policyQuoteId', 'idempotencyKey']) {
    if (typeof s[campo] !== 'string' || !s[campo]) return `${campo} es obligatorio`;
  }
  // El enunciado no define topes. Solo se rechaza lo que no puede ser válido.
  if (typeof s.totalPremium !== 'number' || s.totalPremium <= 0) return 'totalPremium debe ser mayor que 0';
  if (!Number.isInteger(s.installments) || s.installments <= 0) return 'installments debe ser un entero mayor que 0';
  return null;
}

async function sincronizar(sistema, solicitud) {
  await espera(50);
  if (fallos.get(solicitud.idempotencyKey) === sistema) {
    fallos.delete(solicitud.idempotencyKey);
    throw new Error(`Falla simulada en ${sistema}`);
  }
  registros[sistema].push(solicitud);
}

function deshacer(idempotencyKey) {
  for (const sistema of Object.keys(registros)) {
    registros[sistema] = registros[sistema].filter((r) => r.idempotencyKey !== idempotencyKey);
  }
}

async function crearSolicitud(req, res) {
  let datos;
  try {
    datos = await leerJson(req);
  } catch {
    return responder(res, 400, { error: 'JSON inválido' });
  }

  const error = errorDeDatos(datos);
  if (error) return responder(res, 400, { error });

  // La llave se reserva antes de sincronizar: así dos envíos simultáneos no pasan juntos.
  if (llaves.has(datos.idempotencyKey)) {
    return responder(res, 409, { error: 'idempotencyKey ya utilizada' });
  }
  llaves.add(datos.idempotencyKey);

  const solicitud = { applicationId: randomUUID(), status: 'PENDING_DISBURSEMENT', ...datos };
  try {
    await sincronizar('salesforce', solicitud);
    await sincronizar('erp', solicitud);
  } catch (e) {
    // Sin registros parciales, y con la llave libre para que n8n pueda reintentar.
    deshacer(datos.idempotencyKey);
    llaves.delete(datos.idempotencyKey);
    return responder(res, 503, { error: e.message });
  }
  return responder(res, 201, solicitud);
}

const PAGINA = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Simulador de prueba</title></head>
<body>
  <h1>Simulador de financiación</h1>
  <label for="prima">Prima</label>
  <input id="prima" inputmode="numeric">
  <button type="button">Calcular cuotas</button>
  <p class="valor-cuota" data-testid="valor-cuota"></p>
  <script>
    document.querySelector('button').addEventListener('click', async () => {
      const prima = document.querySelector('#prima').value;
      const r = await fetch('/__mock/cuota?prima=' + encodeURIComponent(prima));
      const { cuota } = await r.json();
      document.querySelector('.valor-cuota').textContent = '$' + Number(cuota).toLocaleString('es-CO');
    });
  </script>
</body></html>`;

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  const ruta = `${req.method} ${url.pathname}`;

  if (ruta === 'POST /api/v1/financing/applications') return crearSolicitud(req, res);

  if (ruta === 'GET /financiacion/simulador') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(PAGINA);
  }

  if (ruta === 'GET /__mock/registros') {
    const llave = url.searchParams.get('idempotencyKey');
    const filtrar = (lista) => lista.filter((r) => r.idempotencyKey === llave);
    return responder(res, 200, {
      salesforce: filtrar(registros.salesforce),
      erp: filtrar(registros.erp),
    });
  }

  if (ruta === 'POST /__mock/fallos') {
    const { idempotencyKey, sistema } = await leerJson(req);
    fallos.set(idempotencyKey, sistema);
    return responder(res, 200, { idempotencyKey, sistema });
  }

  if (ruta === 'GET /__mock/cuota') {
    // El enunciado no entrega la tasa: se divide en 6 cuotas, sin intereses,
    // solo para que la pantalla tenga un valor que mostrar.
    return responder(res, 200, { cuota: Math.round(Number(url.searchParams.get('prima')) / 6) });
  }

  return responder(res, 404, { error: 'Ruta no encontrada' });
});

servidor.listen(PUERTO, () => console.log(`Mock escuchando en http://localhost:${PUERTO}`));
