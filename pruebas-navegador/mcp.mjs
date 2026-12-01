// Prueba del servidor MCP (mcp/servidor.mjs): lo arranca sin ventana, habla con él como lo haría Claude Code
// (initialize, tools/list, tools/call) y arma los primeros pasos con las herramientas. Sale con código 1 si algo falla.
//
//   npm run build
//   node pruebas-navegador/mcp.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';

const servidor = spawn(process.execPath, [resolve('mcp/servidor.mjs'), '--sin-ventana'], { stdio: ['pipe', 'pipe', 'inherit'] });
const pendientes = new Map();
let n = 0;
createInterface({ input: servidor.stdout }).on('line', (l) => {
  const m = JSON.parse(l);
  if (pendientes.has(m.id)) {
    pendientes.get(m.id)(m);
    pendientes.delete(m.id);
  }
});
const pedir = (method, params) => new Promise((res) => {
  const id = ++n;
  pendientes.set(id, res);
  servidor.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});
let fallas = 0;
const anotar = (ok, texto) => {
  if (!ok) fallas++;
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${texto}`);
};
const herramienta = async (name, args = {}) => (await pedir('tools/call', { name, arguments: args })).result;
const texto = (r) => r?.content?.[0]?.text ?? '';

try {
  const ini = await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } });
  anotar(ini.result?.serverInfo?.name === 'simulador-pc', `initialize → ${ini.result?.serverInfo?.name}`);
  servidor.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const lista = await pedir('tools/list', {});
  const nombres = (lista.result?.tools ?? []).map((t) => t.name);
  anotar(nombres.includes('colocar') && nombres.includes('captura_pantalla'), `tools/list → ${nombres.length} herramientas: ${nombres.join(', ')}`);

  const estado = JSON.parse(texto(await herramienta('ver_estado')));
  anotar(estado.paso?.numero === 1, `ver_estado → paso ${estado.paso?.numero}`);

  const bolsa = await herramienta('colocar', { fuente: 'board', objetivo: 'bolsa' });
  anotar(bolsa.isError === true, `colocar placa en la bolsa → rechazado: ${JSON.parse(texto(bolsa)).mensaje?.texto}`);

  const caja = await herramienta('colocar', { fuente: 'board', objetivo: 'caja' });
  anotar(caja.isError === false, `colocar placa en la caja → ${JSON.parse(texto(caja)).mensaje?.texto}`);

  await herramienta('siguiente_paso');
  for (let i = 0; i < 3; i++) await herramienta('completar_tarea');
  const tras = JSON.parse(texto(await herramienta('ver_estado')));
  anotar(tras.piezas?.socket === 'cpu' && tras.palancaArriba === false, `completar_tarea ×3 → CPU en el socket, palanca abajo`);

  await new Promise((r) => setTimeout(r, 1500));
  const foto = await herramienta('captura_pantalla');
  const img = foto.content?.[0];
  anotar(img?.type === 'image' && img.data.length > 10000, `captura_pantalla → PNG de ${Math.round((img?.data.length ?? 0) * 0.75 / 1024)} KB`);
  if (img?.data) {
    mkdirSync('pruebas-navegador/capturas', { recursive: true });
    writeFileSync('pruebas-navegador/capturas/mcp-paso02.png', Buffer.from(img.data, 'base64'));
  }

  const desconocida = await herramienta('no_existe');
  anotar(desconocida.isError === true, 'herramienta desconocida → error');
} catch (err) {
  anotar(false, `Se detuvo: ${err.message}`);
} finally {
  servidor.stdin.end();
}
await new Promise((r) => setTimeout(r, 1500));
console.log(`\n${fallas === 0 ? 'TODO OK' : `${fallas} FALLA(S)`} · servidor MCP`);
process.exit(fallas === 0 ? 0 : 1);
