// Herramientas para un agente de IA (WebMCP): las mismas acciones que hace una persona en el simulador, sobre el mismo
// reductor. Son funciones puras sobre un contexto (estado actual + despachar), así se prueban con Vitest. La página
// las registra en `document.modelContext` cuando el navegador lo ofrece (src/agente.ts).
import { componente, type IdComponente } from '../data/componentes';
import { PASOS } from '../data/pasos';
import { evaluar } from './compatibilidad';
import {
  ACCIONES_SIMPLES, CABLES, MODULOS_RAM, NOMBRE_OBJETIVO, accionesCorrectas, montajeDe, pasoCompleto, pasosCompletos,
  siguienteTarea, tareasDelPaso, type Accion, type ArmadoEstado, type Modo,
} from './armado';

/** Pestañas a las que el agente puede ir (las mismas de la barra superior). */
export const PESTANAS = ['inicio', 'armado', 'ensamblado', 'componentes', 'compatibilidad', 'consumo', 'presupuesto', 'encendido'] as const;
export type Pestana = (typeof PESTANAS)[number];

export interface Contexto {
  estado: () => ArmadoEstado;
  /** Aplica la acción y devuelve el estado que resulta. */
  despachar: (a: Accion) => ArmadoEstado;
  irAPestana?: (p: Pestana) => void;
  /** Vista 3D: mueve la cámara a una zona (si la vista 3D está abierta). */
  enfocar?: (zona: string) => boolean;
}

export interface Herramienta {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, unknown>; required?: string[]; additionalProperties?: boolean };
  /** Solo lee: no cambia el armado. */
  soloLectura: boolean;
  ejecutar: (ctx: Contexto, entrada: Record<string, unknown>) => unknown;
}

/** Piezas y cables que se pueden colocar (fuentes) con su nombre. */
export function fuentes(e: ArmadoEstado): { id: string; nombre: string; puestoEn: string | null }[] {
  const piezas = ['board', 'cpu', 'ram-1', 'ram-2', 'ssd', 'cooler', 'psu', 'gpu'];
  const prueba = ['test-cpu-intel', 'test-ram-ddr4-1', 'test-ram-ddr4-2', 'test-cooler-alto', 'test-psu-450'];
  const lugar = (f: string) => Object.entries(e.piezas).find(([, v]) => v === f)?.[0] ?? e.cables[f] ?? null;
  const nombre = (f: string) => CABLES[f]?.texto ?? componente((MODULOS_RAM[f] ?? f) as IdComponente).referencia;
  return [...piezas, ...(e.modo === 'libre' ? prueba : []), ...Object.keys(CABLES)].map((id) => ({ id, nombre: nombre(id), puestoEn: lugar(id) }));
}

function resumen(e: ArmadoEstado) {
  const paso = PASOS[e.paso - 1];
  const sig = siguienteTarea(e);
  return {
    modo: e.modo,
    paso: { numero: e.paso, titulo: paso?.titulo, escena: paso?.escena, completo: pasoCompleto(e, e.paso) },
    tareas: tareasDelPaso(e.paso).map((t) => ({ id: t.id, texto: t.texto, hecha: t.hecha(e) })),
    siguienteTarea: sig ? { id: sig.id, texto: sig.texto, zonas: sig.zonas } : null,
    pasosCompletos: pasosCompletos(e),
    piezas: e.piezas,
    cables: e.cables,
    palancaArriba: e.palancaArriba,
    cpuRotacion: e.cpuRotacion,
    seleccion: e.seleccion,
    mensaje: e.mensaje,
  };
}

/** Resultado de una herramienta que cambia el armado: si salió bien, el mensaje del simulador y el estado nuevo. */
function resultado(e: ArmadoEstado) {
  return { ok: e.mensaje?.tipo !== 'error', mensaje: e.mensaje, estado: resumen(e) };
}

const sinEntrada = { type: 'object' as const, properties: {}, additionalProperties: false };

export const HERRAMIENTAS: Herramienta[] = [
  {
    name: 'ver_estado',
    description: 'Estado del armado: paso actual (1 a 15) y sus tareas, la siguiente tarea con sus zonas, piezas colocadas, cables, palanca del socket, rotación del procesador y el último mensaje del simulador.',
    inputSchema: sinEntrada,
    soloLectura: true,
    ejecutar: (ctx) => resumen(ctx.estado()),
  },
  {
    name: 'ver_piezas',
    description: 'Piezas y cables que se pueden colocar (id, nombre y dónde están) y las zonas de destino válidas (id y nombre). Úsalo antes de "colocar".',
    inputSchema: sinEntrada,
    soloLectura: true,
    ejecutar: (ctx) => ({
      fuentes: fuentes(ctx.estado()),
      zonas: Object.entries(NOMBRE_OBJETIVO).map(([id, nombre]) => ({ id, nombre })),
      acciones: ACCIONES_SIMPLES,
    }),
  },
  {
    name: 'colocar',
    description: 'Coloca una pieza o un cable en una zona, como arrastrarlo con el mouse. Ejemplos: {"fuente":"cpu","objetivo":"socket"}, {"fuente":"ram-1","objetivo":"A2"}, {"fuente":"cable-24","objetivo":"ATX24"}. Si el simulador lo rechaza, ok es false y el mensaje explica por qué.',
    inputSchema: {
      type: 'object',
      properties: { fuente: { type: 'string', minLength: 1 }, objetivo: { type: 'string', minLength: 1 } },
      required: ['fuente', 'objetivo'],
      additionalProperties: false,
    },
    soloLectura: false,
    ejecutar: (ctx, x) => resultado(ctx.despachar({ tipo: 'soltar', fuente: String(x.fuente), objetivo: String(x.objetivo) })),
  },
  {
    name: 'accion',
    description: 'Hace una acción de un clic: levantar o bajar la palanca, rotar el procesador 90°, retirar el disipador M.2, aplicar pasta, atornillar la GPU, encender, activar EXPO, etc.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', enum: ACCIONES_SIMPLES } },
      required: ['id'],
      additionalProperties: false,
    },
    soloLectura: false,
    ejecutar: (ctx, x) => resultado(ctx.despachar({ tipo: 'hacer', id: String(x.id) })),
  },
  {
    name: 'completar_tarea',
    description: 'Hace la siguiente tarea del paso actual de la forma correcta (lo mismo que "Completar automáticamente", pero una sola tarea).',
    inputSchema: sinEntrada,
    soloLectura: false,
    ejecutar: (ctx) => {
      const t = siguienteTarea(ctx.estado());
      if (!t) return { ok: false, mensaje: { tipo: 'info', texto: 'No hay tareas pendientes en este paso: usa "siguiente_paso".' }, estado: resumen(ctx.estado()) };
      let e = ctx.estado();
      for (const a of accionesCorrectas(t.id, e)) e = ctx.despachar(a);
      return resultado(e);
    },
  },
  {
    name: 'siguiente_paso',
    description: 'Pasa al siguiente paso. En el modo guiado solo deja avanzar con el paso actual completo.',
    inputSchema: sinEntrada,
    soloLectura: false,
    ejecutar: (ctx) => resultado(ctx.despachar({ tipo: 'siguiente' })),
  },
  {
    name: 'paso_anterior',
    description: 'Vuelve al paso anterior y deshace lo hecho desde ese paso (en el modo guiado hay que repetirlo).',
    inputSchema: sinEntrada,
    soloLectura: false,
    ejecutar: (ctx) => resultado(ctx.despachar({ tipo: 'anterior' })),
  },
  {
    name: 'revisar_compatibilidad',
    description: 'Evalúa las 10 reglas de compatibilidad con lo que está instalado ahora: requisito, valor, estado (cumple, advertencia, incompatible, pendiente) y explicación.',
    inputSchema: sinEntrada,
    soloLectura: true,
    ejecutar: (ctx) => evaluar(montajeDe(ctx.estado())),
  },
  {
    name: 'reiniciar',
    description: 'Reinicia el armado desde cero. modo "guiado" (15 pasos en orden) o "libre" (cualquier orden, con las piezas de prueba).',
    inputSchema: {
      type: 'object',
      properties: { modo: { type: 'string', enum: ['guiado', 'libre'] } },
      additionalProperties: false,
    },
    soloLectura: false,
    ejecutar: (ctx, x) => resultado(ctx.despachar({ tipo: 'reiniciar', modo: x.modo as Modo | undefined })),
  },
  {
    name: 'ir_a_pestana',
    description: 'Muestra una pestaña del simulador: inicio, armado, componentes, compatibilidad, consumo, presupuesto o encendido.',
    inputSchema: {
      type: 'object',
      properties: { pestana: { type: 'string', enum: [...PESTANAS] } },
      required: ['pestana'],
      additionalProperties: false,
    },
    soloLectura: false,
    ejecutar: (ctx, x) => {
      const p = String(x.pestana) as Pestana;
      if (!PESTANAS.includes(p)) return { ok: false, mensaje: `Pestaña desconocida: ${p}` };
      ctx.irAPestana?.(p);
      return { ok: true, pestana: p };
    },
  },
  {
    name: 'enfocar_camara',
    description: 'Vista 3D: acerca la cámara a una zona (por ejemplo "socket", "A2", "M2_1", "caja") o a "todo".',
    inputSchema: {
      type: 'object',
      properties: { zona: { type: 'string', minLength: 1 } },
      required: ['zona'],
      additionalProperties: false,
    },
    soloLectura: false,
    ejecutar: (ctx, x) => {
      const ok = ctx.enfocar?.(String(x.zona)) ?? false;
      return ok ? { ok: true } : { ok: false, mensaje: 'La vista 3D no está abierta o la zona no existe en ella.' };
    },
  },
];

/** Ejecuta una herramienta por nombre (para pruebas y para el registro en la página). */
export function ejecutarHerramienta(ctx: Contexto, nombre: string, entrada: Record<string, unknown> = {}): unknown {
  const h = HERRAMIENTAS.find((x) => x.name === nombre);
  if (!h) throw new Error(`Herramienta desconocida: ${nombre}`);
  return h.ejecutar(ctx, entrada);
}
