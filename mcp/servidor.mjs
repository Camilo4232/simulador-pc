// Servidor MCP del simulador (stdio, sin paquetes). Abre el simulador en Edge o Chrome con WebMCP activado y le
// ofrece a un cliente MCP (Claude Code, Claude Desktop...) las herramientas que la página registra en
// document.modelContext, más "captura_pantalla" para ver la escena.
//
//   npm run build
//   claude mcp add simulador-pc -- node mcp/servidor.mjs            (o usa el .mcp.json del proyecto)
//   node mcp/servidor.mjs --sin-ventana                               (navegador sin ventana, para pruebas)
//
// Habla JSON-RPC 2.0 por stdin/stdout, un mensaje por línea (transporte stdio de MCP). Los avisos van a stderr.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAGINA = pathToFileURL(join(RAIZ, 'dist', 'index.html')).href + '#armado-guiado';
const SIN_VENTANA = process.argv.includes('--sin-ventana');
const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const aviso = (...t) => process.stderr.write(`[simulador-pc] ${t.join(' ')}\n`);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Navegador (se abre en la primera llamada) -------------------------------------------------------------------

let sesion = null;

async function abrirNavegador() {
  const exe = NAVEGADORES.find(existsSync);
  if (!exe) throw new Error('No encontré Edge ni Chrome.');
  if (!existsSync(join(RAIZ, 'dist', 'index.html'))) throw new Error('Falta dist/index.html: corre "npm run build" primero.');
  const puerto = 9500 + Math.floor(Math.random() * 400);
  const perfil = mkdtempSync(join(tmpdir(), 'simulador-mcp-'));
  const args = [
    '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`,
    '--enable-features=WebMCP,WebMCPTesting', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--window-size=1366,860',
  ];
  if (SIN_VENTANA) args.push('--headless=new');
  args.push(`--app=${PAGINA}`);
  const proceso = spawn(exe, args, { stdio: 'ignore' });
  let url = null;
  for (let i = 0; i < 75 && !url; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
      url = lista.find((t) => t.type === 'page' && t.url.startsWith('file:'))?.webSocketDebuggerUrl ?? null;
    } catch {
      // todavía arranca
    }
    if (!url) await esperar(200);
  }
  if (!url) throw new Error('El navegador no respondió por el protocolo de depuración.');
  const ws = new WebSocket(url);
  await new Promise((r, f) => {
    ws.addEventListener('open', r, { once: true });
    ws.addEventListener('error', () => f(new Error('No pude conectarme a la página.')), { once: true });
  });
  let n = 0;
  const pendientes = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendientes.has(m.id)) {
      pendientes.get(m.id)(m);
      pendientes.delete(m.id);
    }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++n;
    const t = setTimeout(() => {
      pendientes.delete(id);
      rej(new Error(`El navegador no respondió a ${method}`));
    }, 30000);
    pendientes.set(id, (m) => {
      clearTimeout(t);
      if (m.error) rej(new Error(m.error.message));
      else res(m.result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const js = async (expresion) => {
    const r = await cdp('Runtime.evaluate', { expression: expresion, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'Error en la página');
    return r.result.value;
  };
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  // Espera a que la página registre sus herramientas
  for (let i = 0; i < 60; i++) {
    const cuantas = await js(`(async () => { const mc = document.modelContext || navigator.modelContext; return mc && mc.getTools ? (await mc.getTools()).length : -1; })()`).catch(() => 0);
    if (cuantas === -1) throw new Error('Este navegador no tiene WebMCP (document.modelContext).');
    if (cuantas > 0) break;
    await esperar(250);
  }
  aviso('simulador abierto en', exe);
  return {
    proceso, perfil, cdp, js,
    cerrar() {
      try { ws.close(); } catch { /* ya cerrado */ }
      try { proceso.kill(); } catch { /* ya cerrado */ }
      setTimeout(() => { try { rmSync(perfil, { recursive: true, force: true }); } catch { /* el navegador tarda en soltarlo */ } }, 800);
    },
  };
}

async function navegador() {
  if (!sesion) sesion = await abrirNavegador();
  return sesion;
}

// --- Herramientas -------------------------------------------------------------------------------------------------

const CAPTURA = {
  name: 'captura_pantalla',
  description: 'Toma una captura del simulador tal como se ve ahora (PNG). Sirve para revisar la escena 3D después de cada acción.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
};

async function listarHerramientas() {
  const s = await navegador();
  const desdePagina = await s.js(`(async () => {
    const mc = document.modelContext || navigator.modelContext;
    return [...(await mc.getTools())].map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema }));
  })()`);
  return [...desdePagina, CAPTURA];
}

async function llamarHerramienta(nombre, args) {
  const s = await navegador();
  if (nombre === CAPTURA.name) {
    const r = await s.cdp('Page.captureScreenshot', { format: 'png' });
    return { content: [{ type: 'image', data: r.data, mimeType: 'image/png' }] };
  }
  const texto = await s.js(`(async () => {
    const mc = document.modelContext || navigator.modelContext;
    const h = [...(await mc.getTools())].find((t) => t.name === ${JSON.stringify(nombre)});
    if (!h) return JSON.stringify({ ok: false, error: 'Herramienta desconocida: ' + ${JSON.stringify(nombre)} });
    const r = await mc.executeTool(h, ${JSON.stringify(args ?? {})});
    return typeof r === 'string' ? r : JSON.stringify(r);
  })()`);
  let esError = false;
  try {
    esError = JSON.parse(texto)?.ok === false;
  } catch {
    // respuesta en texto plano
  }
  return { content: [{ type: 'text', text: texto }], isError: esError };
}

// --- JSON-RPC por stdio ---------------------------------------------------------------------------------------------

const enviar = (m) => process.stdout.write(JSON.stringify(m) + '\n');
const responder = (id, result) => enviar({ jsonrpc: '2.0', id, result });
const fallar = (id, code, message) => enviar({ jsonrpc: '2.0', id, error: { code, message } });

async function atender(m) {
  const { id, method, params } = m;
  if (id === undefined || id === null) return; // notificaciones (initialized, cancelled...)
  try {
    switch (method) {
      case 'initialize':
        return responder(id, {
          protocolVersion: params?.protocolVersion ?? '2025-06-18',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'simulador-pc', version: '1.0.0' },
          instructions: 'Simulador de armado de PC (15 pasos). Empieza con ver_estado; usa colocar/accion para armar y captura_pantalla para ver la escena 3D.',
        });
      case 'ping':
        return responder(id, {});
      case 'tools/list':
        return responder(id, { tools: await listarHerramientas() });
      case 'tools/call':
        return responder(id, await llamarHerramienta(params?.name, params?.arguments));
      default:
        return fallar(id, -32601, `Método no soportado: ${method}`);
    }
  } catch (err) {
    if (method === 'tools/call') return responder(id, { content: [{ type: 'text', text: String(err.message ?? err) }], isError: true });
    return fallar(id, -32603, String(err.message ?? err));
  }
}

const lineas = createInterface({ input: process.stdin });
lineas.on('line', (linea) => {
  if (!linea.trim()) return;
  let m;
  try {
    m = JSON.parse(linea);
  } catch {
    return fallar(null, -32700, 'JSON inválido');
  }
  void atender(m);
});
lineas.on('close', () => {
  sesion?.cerrar();
  setTimeout(() => process.exit(0), 1000);
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { sesion?.cerrar(); process.exit(0); });
