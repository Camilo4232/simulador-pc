// Capturas de vistas 3D para revisar a ojo (escritorio de frente y de atras, cables ordenados, chasis con y sin
// "ver a traves", arrastre sobre el 3D y volver de paso). Uso, despues de npm run build:
//   node pruebas-navegador/capturas-vistas.mjs . <carpeta de salida> [--solo-frente | --sin-escritorio | --gpu | --freezer | --placa | --perifericos | --ups]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , RAIZ, SALIDA] = process.argv;
mkdirSync(SALIDA, { recursive: true });
const ARCHIVO = pathToFileURL(resolve(RAIZ, 'dist/index.html')).href;
const NAVEGADOR = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const PUERTO = 9900 + Math.floor(Math.random() * 90);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), 'sim-ajustes-'));
const nav = spawn(NAVEGADOR, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-first-run',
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
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++n;
  pend.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const js = async (e) => (await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;
const captura = async (nombre) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SALIDA, `${nombre}.png`), Buffer.from(r.data, 'base64'));
  console.log('captura', nombre);
};
const raton = (type, x, y, b = 1) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: b, clickCount: 1, pointerType: 'mouse' });
async function clicEn(x, y) {
  await raton('mouseMoved', x, y, 0);
  await raton('mousePressed', x, y);
  await raton('mouseReleased', x, y, 0);
  await esperar(200);
}
async function centro(sel) {
  return js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({block:'nearest'}); const b = el.getBoundingClientRect(); return { x: b.x + b.width/2, y: b.y + b.height/2 }; })()`);
}
async function clic(sel) {
  const c = await centro(sel);
  if (!c) throw new Error(`no está ${sel}`);
  await clicEn(c.x, c.y);
}
async function zona(id) {
  await js(`document.querySelector('.escena-3d')?.scrollIntoView({ block: 'nearest' })`);
  return js(`window.__escena3d?.puntoDeZona(${JSON.stringify(id)})`);
}
/** Gira la cámara arrastrando sobre el lienzo (fracción de la altura del lienzo). */
async function girar(fx, fy = 0) {
  const r = await js(`(() => { const b = document.querySelector('.escena-3d').getBoundingClientRect(); return { x: b.x + b.width/2, y: b.y + b.height/2, h: b.height }; })()`);
  const pasos = 12;
  await raton('mouseMoved', r.x, r.y, 0);
  await raton('mousePressed', r.x, r.y);
  for (let i = 1; i <= pasos; i++) await raton('mouseMoved', r.x + (fx * r.h * i) / pasos, r.y + (fy * r.h * i) / pasos);
  await raton('mouseReleased', r.x + fx * r.h, r.y + fy * r.h, 0);
  await esperar(900);
}
const mensaje = () => js(`document.querySelector('.mensaje')?.textContent ?? ''`);
async function abrir(hash) {
  // Cambiar solo el "#" no recarga la página: primero se pasa por una en blanco
  await cdp('Page.navigate', { url: 'about:blank' });
  await esperar(300);
  await cdp('Page.navigate', { url: `${ARCHIVO}#${hash}` });
  await esperar(3200);
  await js(`document.querySelector('.escena-3d')?.scrollIntoView({ block: 'center' })`);
  await esperar(300);
}

try {
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });

  /** Lleva la cámara a un enfoque y acerca con la rueda del mouse. */
  async function acercarA(enfoque, pasosRueda) {
    await js(`window.__escena3d.enfocar(${JSON.stringify(enfoque)})`);
    await esperar(1400);
    const r = await js(`(() => { const b = document.querySelector('.escena-3d').getBoundingClientRect(); return { x: b.x + b.width/2, y: b.y + b.height/2 }; })()`);
    await raton('mouseMoved', r.x, r.y, 0);
    for (let i = 0; i < pasosRueda; i++) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x, y: r.y, deltaX: 0, deltaY: -240 });
      await esperar(120);
    }
    await esperar(900);
  }

  if (process.argv.includes('--gpu')) {
    // Tarjeta gráfica ya instalada (paso 11 con los cables ordenados), de cerca: desde el vidrio, desde abajo
    // (ventiladores) y desde arriba (canto con el conector de 8 pines)
    await abrir('armado-guiado-11');
    await clic('[data-accion="organizar"]');
    await esperar(800);
    await acercarA('gpu', 3);
    await captura('n-gpu-de-cerca');
    await girar(0, -0.22);
    await captura('o-gpu-desde-abajo');
    await girar(0.1, 0.45);
    await captura('p-gpu-desde-arriba');
    process.exit(0);
  }

  if (process.argv.includes('--placa')) {
    // La placa en cada paso donde se trabaja sobre ella (mesa), entera desde arriba y montada en el chasis
    const rueda = async (pasos) => {
      const r = await js(`(() => { const b = document.querySelector('.escena-3d').getBoundingClientRect(); return { x: b.x + b.width/2, y: b.y + b.height/2 }; })()`);
      await raton('mouseMoved', r.x, r.y, 0);
      for (let i = 0; i < Math.abs(pasos); i++) {
        await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x, y: r.y, deltaX: 0, deltaY: pasos > 0 ? -240 : 240 });
        await esperar(120);
      }
      await esperar(900);
    };
    await abrir('armado-guiado-2');
    await captura('pa-paso2-socket');
    await abrir('armado-guiado-3');
    await captura('pb-paso3-memorias');
    await rueda(-4);
    await captura('pc-placa-entera');
    await abrir('armado-guiado-4');
    await captura('pd-paso4-m2');
    // Sin el disipador de la M.2_1 (queda boca arriba en el tapete) y, en el paso 5, con el SSD fijado y el disipador puesto
    await clic('[data-accion="m2-disipador-fuera"]');
    await esperar(900);
    await acercarA('M2_1', 0);
    await captura('pd2-m2-sin-disipador');
    // El SSD metido en la ranura, todavía inclinado (sin fijar) y sin el disipador
    await clic('[data-accion="m2-plastico"]');
    await esperar(400);
    await clic('[data-pieza="ssd"]');
    const m2 = await zona('M2_1');
    await clicEn(m2.x, m2.y);
    await esperar(1500);
    console.log('ssd →', await mensaje());
    await acercarA('M2_1', 2);
    await captura('pd2b-ssd-inclinado');
    await abrir('armado-guiado-5');
    await acercarA('M2_1', 1);
    await captura('pd3-ssd-puesto');
    await acercarA('A2', 0);
    await captura('pd4-memorias-puestas');
    await abrir('armado-guiado-7');
    await captura('pe-paso7-chasis');
    await abrir('armado-guiado-11');
    await clic('[data-accion="organizar"]');
    await esperar(800);
    await captura('pf-paso11-cables');
    await acercarA('chasis-placa', 3);
    await captura('pg-chasis-de-cerca');
    // Borde derecho (24 pines y USB internos, con sus cables por el pasacables) y los puertos traseros en el escritorio
    await acercarA('frontal', 2);
    await captura('ph-cables-borde-derecho');
    await abrir('armado-guiado-12');
    await acercarA('puertos', 0);
    await captura('pi-escritorio-puertos');
    process.exit(0);
  }

  if (process.argv.includes('--freezer')) {
    // Paso 5 en la mesa: soportes metálicos puestos (captura), y luego el disipador montado, de cerca y desde dos
    // lados más
    await abrir('armado-guiado-5');
    for (const a of ['soportes-plastico', 'soportes-freezer', 'pasta']) {
      await clic(`[data-accion="${a}"]`);
      await esperar(500);
    }
    await acercarA('socket', 0);
    await captura('p-soportes-freezer');
    await clic('[data-pieza="cooler"]');
    const z = await zona('disipador');
    await clicEn(z.x, z.y);
    await esperar(1500);
    console.log('disipador →', await mensaje());
    await acercarA('disipador', 2);
    await captura('q-freezer-en-la-placa');
    await girar(0.35, 0.05);
    await captura('r-freezer-otro-lado');
    await girar(-0.7, -0.12);
    await captura('s-freezer-tercer-lado');
    // Y en el chasis, con la tarjeta gráfica debajo (paso 11)
    await abrir('armado-guiado-11');
    await clic('[data-accion="organizar"]');
    await esperar(800);
    await acercarA('gpu', 2);
    await captura('t-freezer-en-el-chasis');
    process.exit(0);
  }

  if (process.argv.includes('--fuente')) {
    // La fuente en la mano frente al chasis, puesta en su espacio (desde el vidrio y desde atrás) y con los cables
    await abrir('armado-guiado-8');
    await clic('[data-pieza="psu"]');
    await esperar(1200);
    await acercarA('fuente', 0);
    await captura('fa-fuente-en-la-mano');
    const f = await zona('chasis-fuente');
    await clicEn(f.x, f.y);
    await esperar(1500);
    console.log('fuente →', await mensaje());
    await acercarA('fuente', 1);
    await captura('fb-fuente-puesta');
    await acercarA('fuente-atras', 0);
    await captura('fc-fuente-atras');
    await abrir('armado-guiado-11');
    await acercarA('fuente', 0);
    await captura('fd-paso11-cables');
    process.exit(0);
  }

  if (process.argv.includes('--ups')) {
    // La UPS en el paso 12 con los cables conectados: de frente, desde atrás (suelto y ordenado) y encendida (paso 13)
    await abrir('armado-guiado-12');
    for (const [item, z] of [['cable-monitor', 'GPU_DP'], ['tablet', 'USB_TORRE'], ['combo', 'USB_TORRE'], ['cable-torre', 'UPS']]) {
      await clic(`[data-pieza="${item}"]`);
      const p = await zona(z);
      await clicEn(p.x, p.y);
    }
    await acercarA('ups', 0);
    await captura('ua-ups-frente');
    await acercarA('ups-atras', 0);
    await captura('ub-ups-atras');
    await clic('[data-accion="ordenar-escritorio"]');
    await esperar(900);
    await captura('uc-ups-atras-ordenado');
    await abrir('armado-guiado-13');
    await acercarA('ups', 2);
    await captura('ud-ups-encendida');
    process.exit(0);
  }

  if (process.argv.includes('--escritorio')) {
    // El monitor en el paso 12 con todo conectado: de frente, desde atrás (cables sueltos y ordenados) y de lado; luego
    // encendido en los pasos 13 y 14
    await abrir('armado-guiado-12');
    for (const [item, z] of [['cable-monitor', 'GPU_DP'], ['tablet', 'USB_TORRE'], ['combo', 'USB_TORRE'], ['cable-torre', 'UPS']]) {
      await clic(`[data-pieza="${item}"]`);
      const p = await zona(z);
      await clicEn(p.x, p.y);
      console.log(item, '→', await mensaje());
    }
    await acercarA('monitor', 0);
    await captura('ma-monitor-de-frente');
    await girar(0.4, 0.06);
    await captura('mb-monitor-atras');
    await clic('[data-accion="ordenar-escritorio"]');
    await esperar(900);
    await captura('mc-monitor-atras-ordenados');
    await girar(-0.17, -0.04);
    await captura('md-monitor-de-lado');
    await acercarA('monitor', 2);
    await girar(0.08, 0.1);
    await captura('me-monitor-abajo-de-cerca');
    await abrir('armado-guiado-13');
    await captura('mf-paso13');
    await abrir('armado-guiado-14');
    await captura('mg-paso14');
    process.exit(0);
  }

  if (process.argv.includes('--perifericos')) {
    // Teclado, mouse y tableta sobre la mesa en el paso 12, con los cables conectados (las zonas se ven desde la vista
    // inicial): de arriba, de cerca y la tableta desde atrás con su cable, suelto y ordenado
    await abrir('armado-guiado-12');
    for (const [item, z] of [['cable-monitor', 'GPU_DP'], ['tablet', 'USB_TORRE'], ['combo', 'USB_TORRE'], ['cable-torre', 'UPS']]) {
      await clic(`[data-pieza="${item}"]`);
      const p = await zona(z);
      await clicEn(p.x, p.y);
    }
    await acercarA('perifericos', 0);
    await captura('pa-perifericos');
    await acercarA('teclado', 0);
    await captura('pb-teclado-y-mouse');
    await girar(-0.3, -0.05);
    await captura('pc-teclado-de-lado');
    await acercarA('tableta', 0);
    await captura('pd-tableta-atras');
    await clic('[data-accion="ordenar-escritorio"]');
    await esperar(900);
    await captura('pe-tableta-atras-ordenado');
    process.exit(0);
  }

  if (process.argv.includes('--solo-frente')) {
    // Chasis del paso 10 visto de frente y desde el lado cerrado, con "ver a través"
    await abrir('armado-guiado-10');
    await girar(-0.27);
    await captura('k-chasis-de-frente');
    await girar(-0.27);
    await captura('l-chasis-lado-cerrado');
    await girar(0.54, -0.12);
    await captura('m-chasis-vidrio');
    process.exit(0);
  }

  // A. Escritorio: vista del paso 12, conectar todo, ordenar cables, y la torre de frente
  if (!process.argv.includes('--sin-escritorio')) {
  await abrir('armado-guiado-12');
  await captura('a-paso12');
  for (const [item, z] of [['cable-monitor', 'GPU_DP'], ['tablet', 'USB_TORRE'], ['combo', 'USB_TORRE'], ['cable-torre', 'UPS']]) {
    await clic(`[data-pieza="${item}"]`);
    const p = await zona(z);
    await clicEn(p.x, p.y);
    console.log(item, '→', await mensaje());
  }
  await esperar(600);
  await captura('b-paso12-conectado');
  await clic('[data-accion="ordenar-escritorio"]');
  await esperar(700);
  console.log('ordenar →', await mensaje());
  await captura('c-paso12-ordenados');
  await girar(0.5);
  await captura('d-escritorio-de-frente');
  }

  // B. Chasis visto desde el lado cerrado: con y sin "ver a través"
  await abrir('armado-guiado-9');
  await captura('e-chasis-paso9');
  await girar(0.5);
  await captura('f-chasis-lado-cerrado');
  await clic('.escena-3d-opcion');
  await esperar(900);
  await captura('g-chasis-lado-cerrado-sin-ver-a-traves');
  await clic('.escena-3d-opcion');

  // C. Arrastre hacia la vista 3D: el recuadro con el nombre no debe tapar la zona
  await abrir('armado-guiado-8');
  const psu = await zona('chasis-fuente');
  const ini = await centro('[data-pieza="psu"]');
  await raton('mouseMoved', ini.x, ini.y, 0);
  await raton('mousePressed', ini.x, ini.y);
  for (let i = 1; i <= 20; i++) await raton('mouseMoved', ini.x + ((psu.x - ini.x) * i) / 20, ini.y + ((psu.y - ini.y) * i) / 20);
  await esperar(400);
  await captura('h-arrastre-sobre-3d');
  await raton('mouseReleased', psu.x, psu.y, 0);
  await esperar(500);
  console.log('fuente →', await mensaje());

  // D. Volver al paso anterior deshace: del 8 al 7 la placa sale del chasis
  await clic('[data-nav="anterior"]');
  await esperar(1500);
  console.log('anterior →', await mensaje());
  await captura('i-volver-al-7');

  // E. El disipador en la mesa (paso 5 terminado)
  await abrir('armado-guiado-6');
  await clic('[data-nav="anterior"]');
  await esperar(1500);
  await captura('j-paso5-de-nuevo');
} finally {
  ws.close();
  nav.kill();
  await esperar(500);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* el navegador puede tardar en soltarlo */ }
}
