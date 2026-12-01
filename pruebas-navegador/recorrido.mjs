// Recorrido completo del armado guiado en un navegador real (Edge o Chrome sin ventana), con arrastres de mouse de
// verdad, solo clics o solo teclado. No usa paquetes: habla con el navegador por el protocolo de depuración (CDP).
//
//   npm run build
//   node pruebas-navegador/recorrido.mjs              (arrastrar y soltar con el mouse)
//   node pruebas-navegador/recorrido.mjs --clic       (clic en la pieza y clic en la zona)
//   node pruebas-navegador/recorrido.mjs --teclado    (Tab/Enter: foco en la pieza, Enter, foco en la zona, Enter)
//   node pruebas-navegador/recorrido.mjs --3d         (la mesa de trabajo en 3D; se combina con --clic)
//
// Sin --3d abre la vista 2D. Con --3d usa la tarjeta gráfica (WebGL) y suelta las piezas sobre las zonas 3D, en el
// punto de la pantalla donde las dibuja la cámara. Guarda capturas en pruebas-navegador/capturas/. Sale con código 1
// si algo falla.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const MODO = process.argv.includes('--clic') ? 'clic' : process.argv.includes('--teclado') ? 'teclado' : 'arrastre';
const EN_3D = process.argv.includes('--3d');
if (EN_3D && MODO === 'teclado') throw new Error('La vista 3D se prueba con arrastre o con --clic (el teclado usa la vista 2D)');
const PREFIJO = `${EN_3D ? '3d-' : ''}${MODO}`;
const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const NAVEGADOR = NAVEGADORES.find(existsSync);
if (!NAVEGADOR) throw new Error('No encontré Edge ni Chrome');
const PUERTO = 9300 + Math.floor(Math.random() * 500);
const CAPTURAS = resolve('pruebas-navegador/capturas');
mkdirSync(CAPTURAS, { recursive: true });
const ARCHIVO = pathToFileURL(resolve('dist/index.html')).href;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const perfil = mkdtempSync(join(tmpdir(), 'simulador-'));
const GRAFICOS = EN_3D ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] : ['--disable-gpu'];
const nav = spawn(NAVEGADOR, ['--headless=new', ...GRAFICOS, '--no-first-run', `--remote-debugging-port=${PUERTO}`,
  `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });

let fallas = 0;
const registro = [];
function anotar(ok, texto) {
  registro.push(`${ok ? 'OK   ' : 'FALLA'} ${texto}`);
  if (!ok) fallas++;
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${texto}`);
}

async function conectar() {
  for (let i = 0; i < 50; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const pagina = lista.find((t) => t.type === 'page');
      if (pagina) return pagina.webSocketDebuggerUrl;
    } catch {
      // el navegador todavía arranca
    }
    await esperar(200);
  }
  throw new Error('El navegador no respondió');
}

const ws = new WebSocket(await conectar());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let siguienteId = 0;
const pendientes = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pendientes.has(m.id)) {
    pendientes.get(m.id)(m);
    pendientes.delete(m.id);
  }
});
function cdp(method, params = {}) {
  return new Promise((res, rej) => {
    const id = ++siguienteId;
    pendientes.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function js(expresion) {
  const r = await cdp('Runtime.evaluate', { expression: expresion, returnByValue: true, awaitPromise: true });
  return r.result.value;
}
async function captura(nombre) {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(CAPTURAS, `${PREFIJO}-${nombre}.png`), Buffer.from(r.data, 'base64'));
}

// Pantalla de proyector típica.
await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `${ARCHIVO}#armado-guiado${EN_3D ? '' : '-2d'}` });
await esperar(EN_3D ? 3000 : 1200);
if (EN_3D) {
  const listo = await js(`!!window.__escena3d`);
  anotar(listo, 'Vista 3D cargada (WebGL disponible)');
}

/** Centro del elemento en pantalla (lo trae a la vista primero). */
async function centro(selector) {
  const r = await js(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, deshabilitado: !!el.disabled };
  })()`);
  if (!r) throw new Error(`No encontré ${selector}`);
  if (r.deshabilitado) throw new Error(`Está deshabilitado: ${selector}`);
  return r;
}
const raton = (type, x, y, botones = 1) =>
  cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: botones, clickCount: 1, pointerType: 'mouse' });

async function clic(selector) {
  const c = await centro(selector);
  await raton('mouseMoved', c.x, c.y, 0);
  await raton('mousePressed', c.x, c.y);
  await raton('mouseReleased', c.x, c.y, 0);
  await esperar(150);
}

async function tecla(selector) {
  // Equivale a llegar con Tab y pulsar Enter.
  const ok = await js(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.focus(); return document.activeElement === el; })()`);
  if (!ok) throw new Error(`No pude enfocar ${selector}`);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await esperar(150);
}

/** Centro de una zona: el botón del dibujo 2D o, en la vista 3D, el punto donde la cámara dibuja la zona. */
async function puntoZona(zona) {
  if (await js(`!!document.querySelector('[data-zona="${zona}"]')`)) return centro(`[data-zona="${zona}"]`);
  await js(`document.querySelector('.escena-3d')?.scrollIntoView({ block: 'nearest' })`);
  const p = await js(`window.__escena3d ? window.__escena3d.puntoDeZona(${JSON.stringify(zona)}) : null`);
  if (!p) throw new Error(`No encontré la zona ${zona} (ni en 2D ni en 3D)`);
  return p;
}

async function arrastrar(desde, zona) {
  const a = await centro(desde);
  const b = await puntoZona(zona);
  const a2 = await centro(desde); // por si traer el destino a la vista movió el origen
  await raton('mouseMoved', a2.x, a2.y, 0);
  await raton('mousePressed', a2.x, a2.y);
  const pasos = 14;
  for (let i = 1; i <= pasos; i++) {
    await raton('mouseMoved', a2.x + ((b.x - a2.x) * i) / pasos, a2.y + ((b.y - a2.y) * i) / pasos);
    await esperar(16);
  }
  await raton('mouseReleased', b.x, b.y, 0);
  await esperar(350);
  void a;
}

/** Usa una pieza: arrastre, clic-clic o teclado según el modo. */
async function usar(pieza, zona) {
  const p = `[data-pieza="${pieza}"]`;
  const z = `[data-zona="${zona}"]`;
  if (MODO === 'arrastre') await arrastrar(p, zona);
  else if (MODO === 'clic') {
    await clic(p);
    const c = await puntoZona(zona);
    await raton('mouseMoved', c.x, c.y, 0);
    await raton('mousePressed', c.x, c.y);
    await raton('mouseReleased', c.x, c.y, 0);
    await esperar(150);
  } else {
    await tecla(p);
    await tecla(z);
  }
}
async function accion(id) {
  const s = `[data-accion="${id}"]`;
  if (MODO === 'teclado') await tecla(s);
  else await clic(s);
}
async function mensaje() {
  return js(`(() => { const m = document.querySelector('.mensaje'); return m ? m.className.replace('mensaje mensaje-', '') + ': ' + m.textContent : ''; })()`);
}
async function siguiente(paso) {
  const hechos = await js(`document.querySelectorAll('.progreso-paso.hecho').length`);
  anotar(hechos >= paso, `Paso ${paso} completo (${hechos} pasos marcados) · último mensaje: ${await mensaje()}`);
  if (MODO === 'teclado') await tecla('[data-nav="siguiente"]');
  else await clic('[data-nav="siguiente"]');
  if (EN_3D) await esperar(1400); // la cámara viaja al enfoque del paso
}
async function esperarSelector(selector, ms) {
  for (let t = 0; t < ms; t += 250) {
    if (await js(`!!document.querySelector(${JSON.stringify(selector)})`)) return true;
    await esperar(250);
  }
  return false;
}

try {
  // Paso 1
  await usar('board', 'bolsa');
  anotar((await mensaje()).startsWith('error'), `Placa sobre la bolsa antiestática → error: ${await mensaje()}`);
  await usar('board', 'caja');
  await siguiente(1);
  // Paso 2
  await accion('palanca');
  await usar('cpu', 'socket');
  anotar((await mensaje()).includes('triángulo'), `CPU sin alinear → no entra: ${await mensaje()}`);
  await accion('rotar-cpu');
  await usar('cpu', 'socket');
  await accion('palanca');
  await captura('paso02');
  await siguiente(2);
  // Paso 3: el caso reportado (segundo módulo a B1), después moverlos a A2 y B2
  await usar('ram-2', 'B1');
  anotar((await mensaje()).includes('B1'), `Módulo 2 en B1: ${await mensaje()}`);
  await usar('ram-1', 'A1');
  anotar((await mensaje()).includes('A1') && (await mensaje()).includes('B1'), `Módulo 1 en A1 (advertencia A1/B1): ${await mensaje()}`);
  await captura('paso03-a1b1');
  await usar('ram-1', 'A2');
  await usar('ram-2', 'B2');
  anotar((await mensaje()).startsWith('exito') && (await mensaje()).includes('A2 y B2'), `Movidos a A2 y B2: ${await mensaje()}`);
  await captura('paso03-a2b2');
  await siguiente(3);
  // Paso 4
  await accion('m2-disipador-fuera');
  await accion('m2-plastico');
  await usar('ssd', 'M2_1');
  await accion('m2-fijar');
  await siguiente(4);
  // Paso 5
  await accion('soportes-plastico');
  await accion('soportes-freezer');
  await accion('pasta');
  await usar('cooler', 'disipador');
  await usar('cable-cooler-fan', 'CHA_FAN');
  anotar((await mensaje()).includes('CPU_FAN'), `Ventilador a CHA_FAN → error: ${await mensaje()}`);
  await usar('cable-cooler-fan', 'CPU_FAN');
  await captura('paso05');
  await siguiente(5);
  // Paso 6 y 7
  await accion('paneles');
  await accion('separadores');
  await siguiente(6);
  await usar('board', 'chasis-placa');
  await siguiente(7);
  // Paso 8
  await usar('psu', 'chasis-fuente');
  await usar('cable-24', 'ATX24');
  await usar('cable-eps', 'EPS8');
  await siguiente(8);
  // Paso 9
  await usar('cable-power', 'PANEL');
  await usar('cable-usb3', 'USB3');
  await usar('cable-usbc', 'USBC');
  await usar('cable-audio', 'AUDIO');
  await usar('cable-fans', 'CHA_FAN');
  await siguiente(9);
  // Paso 10: GPU abajo (advertencia) y luego arriba
  await accion('tapas');
  await usar('gpu', 'PCIE_INF');
  anotar((await mensaje()).startsWith('advertencia'), `GPU en la ranura inferior → advertencia: ${await mensaje()}`);
  await usar('gpu', 'PCIE_SUP');
  await accion('tornillos');
  await usar('cable-pcie8', 'GPU8');
  await accion('brazo');
  await captura('paso10');
  await siguiente(10);
  // Paso 11
  await accion('organizar');
  await accion('cerrar');
  await siguiente(11);
  // Paso 12
  await usar('cable-monitor', 'GPU_DP');
  await usar('tablet', 'USB_TORRE');
  await usar('combo', 'USB_TORRE');
  await usar('cable-torre', 'UPS');
  await captura('paso12');
  await accion('encender');
  // Paso 13: POST (unos 7 s) y BIOS
  const bios = await esperarSelector('[data-accion="expo"]', 15000);
  anotar(bios, 'Pantalla de BIOS tras el POST y el entrenamiento de memoria');
  await captura('paso13-bios');
  await accion('expo');
  await accion('guardar');
  anotar(await js(`document.body.textContent.includes('Sistema listo')`), 'Pantalla "Sistema listo"');
  await siguiente(13);
  // Pasos 14 y 15: checklists
  for (const paso of [14, 15]) {
    const n = await js(`document.querySelectorAll('.checklist input[type=checkbox]').length`);
    for (let i = 0; i < n; i++) {
      const sel = `.checklist li:nth-child(${i + 1}) input`;
      if (MODO === 'teclado') {
        await js(`document.querySelector(${JSON.stringify(sel)}).focus()`);
        await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' });
        await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
        await esperar(80);
      } else await clic(sel);
    }
    if (paso === 14) await siguiente(14);
  }
  const hechos = await js(`document.querySelectorAll('.progreso-paso.hecho').length`);
  anotar(hechos === 15, `Los 15 pasos completos (${hechos})`);
  await captura('paso15');
  // Compatibilidad en vivo: las 10 reglas cumplen
  await js(`[...document.querySelectorAll('.pestana')].find((b) => b.textContent === 'Compatibilidad').click()`);
  await esperar(300);
  const cumplen = await js(`document.querySelectorAll('.estado-cumple').length`);
  anotar(cumplen === 10, `Compatibilidad: ${cumplen} de 10 reglas en "cumple"`);
} catch (err) {
  anotar(false, `Se detuvo: ${err.message} · último mensaje: ${await mensaje().catch(() => '')}`);
  await captura('error').catch(() => {});
} finally {
  ws.close();
  nav.kill();
  await esperar(500);
  try {
    rmSync(perfil, { recursive: true, force: true });
  } catch {
    // Edge a veces tarda en soltar la carpeta
  }
}
writeFileSync(join(CAPTURAS, `${PREFIJO}-registro.txt`), registro.join('\n') + '\n');
console.log(`\n${fallas === 0 ? 'TODO OK' : `${fallas} FALLA(S)`} · modo ${MODO}${EN_3D ? ' · vista 3D' : ''}`);
process.exit(fallas === 0 ? 0 : 1);
