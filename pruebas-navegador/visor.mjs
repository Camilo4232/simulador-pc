// Capturas del visor de piezas (solo desarrollo). Con el servidor de Vite prendido (npx vite --port 5199):
//   node pruebas-navegador/visor.mjs http://localhost:5199/visor.html <carpeta> "gpu" "gpu&solo=3&zoom=2.2" ...
// Cada argumento después de la carpeta es un "#" del visor; la captura se llama como él (sin símbolos).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , BASE, SALIDA, ...HASHES] = process.argv;
mkdirSync(SALIDA, { recursive: true });
const NAVEGADOR = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const PUERTO = 9700 + Math.floor(Math.random() * 90);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), 'visor-'));
const nav = spawn(NAVEGADOR, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run',
  `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });

async function conectar() {
  for (let i = 0; i < 50; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const p = lista.find((t) => t.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch { /* arrancando */ }
    await esperar(200);
  }
  throw new Error('sin navegador');
}
const ws = new WebSocket(await conectar());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let n = 0;
const pend = new Map();
const errores = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++n;
  pend.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const js = async (e) => (await cdp('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;

try {
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  for (const hash of HASHES) {
    await cdp('Page.navigate', { url: 'about:blank' });
    await esperar(200);
    await cdp('Page.navigate', { url: `${BASE}#${hash}` });
    let listo = false;
    for (let i = 0; i < 100 && !listo; i++) {
      await esperar(200);
      listo = await js('window.__visorListo === true');
    }
    if (!listo) throw new Error(`el visor no terminó (${hash}): ${errores.join(' | ')}`);
    await esperar(400);
    const r = await cdp('Page.captureScreenshot', { format: 'png' });
    const nombre = hash.replace(/[^a-z0-9.,-]+/gi, '_');
    writeFileSync(join(SALIDA, `${nombre}.png`), Buffer.from(r.data, 'base64'));
    console.log('captura', join(SALIDA, `${nombre}.png`));
  }
  if (errores.length) console.log('ERRORES EN LA PÁGINA:', errores.join(' | '));
} finally {
  ws.close();
  nav.kill();
  await esperar(500);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* el navegador puede tardar en soltarlo */ }
}
