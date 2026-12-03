// Lógica del simulador de armado (SIMULADOR_SPEC.md, sección 6): estado, tareas de cada paso, validaciones y la
// secuencia de "Completar automáticamente". Es un reductor puro (sin React), así se prueba con Vitest.
import { componente, type IdComponente } from '../data/componentes';
import { CHECKLIST_MONITOR, CHECKLIST_WINDOWS, PASOS } from '../data/pasos';
import { evaluar, type Montaje, type RanuraM2, type RanuraRam } from './compatibilidad';

export type Modo = 'guiado' | 'libre';
export type TipoMensaje = 'error' | 'advertencia' | 'info' | 'exito';

export interface Mensaje {
  tipo: TipoMensaje;
  texto: string;
}

/** Lugares donde queda una pieza (zonas de destino de las piezas). */
export type Lugar =
  | 'caja' | 'chasis-placa' | 'socket' | 'disipador' | RanuraRam | RanuraM2
  | 'chasis-fuente' | 'PCIE_SUP' | 'PCIE_INF';

export interface ArmadoEstado {
  modo: Modo;
  /** Paso actual (1 a 15). */
  paso: number;
  piezas: Partial<Record<Lugar, string>>;
  /** Cable o periférico → conector donde quedó. */
  cables: Record<string, string>;
  /** Acciones hechas (palanca subida, disipador M.2 fuera, pasta...). */
  flags: Record<string, boolean>;
  palancaArriba: boolean;
  /** Rotación del procesador en grados: 0 = triángulo alineado. */
  cpuRotacion: number;
  /** Fuente u objeto seleccionado para la interacción de clic (clic en la pieza → clic en la zona). */
  seleccion: string | null;
  mensaje: Mensaje | null;
  checks: string[];
  /**
   * Modo guiado: cómo estaba el armado al empezar cada paso. Al volver a un paso se restaura esa foto, así se deshace
   * lo hecho desde ese paso (no solo se cambia el número).
   */
  inicios?: Record<number, ArmadoEstado>;
}

// --- Fuentes (lo que se arrastra o se selecciona) y objetivos (zonas) -------------------------------------------

export const MODULOS_RAM: Record<string, IdComponente> = {
  'ram-1': 'ram', 'ram-2': 'ram', 'test-ram-ddr4-1': 'test-ram-ddr4', 'test-ram-ddr4-2': 'test-ram-ddr4',
};

export const RANURAS_RAM: RanuraRam[] = ['A1', 'A2', 'B1', 'B2'];
export const RANURAS_M2: RanuraM2[] = ['M2_1', 'M2_2', 'M2_3'];

/** Cables: origen → conector correcto (y conectores equivocados con su consecuencia). */
export const CABLES: Record<string, { texto: string; correcto: string; otros?: string[] }> = {
  'cable-cooler-fan': { texto: 'Cable del ventilador del disipador', correcto: 'CPU_FAN', otros: ['CHA_FAN'] },
  'cable-24': { texto: 'Cable de 24 pines de la fuente', correcto: 'ATX24' },
  'cable-eps': { texto: 'Cable EPS de 8 pines (CPU) de la fuente', correcto: 'EPS8' },
  'cable-power': { texto: 'Botón de encendido y LED del chasis', correcto: 'PANEL' },
  'cable-usb3': { texto: 'Cable USB 3 frontal', correcto: 'USB3' },
  'cable-usbc': { texto: 'Cable USB-C frontal', correcto: 'USBC' },
  'cable-audio': { texto: 'Cable de audio HD frontal', correcto: 'AUDIO' },
  'cable-fans': { texto: 'Los 3 ventiladores del chasis', correcto: 'CHA_FAN', otros: ['CPU_FAN'] },
  'cable-pcie8': { texto: 'Cable PCIe de 8 pines de la fuente', correcto: 'GPU8' },
  'cable-monitor': { texto: 'Cable DisplayPort del monitor', correcto: 'GPU_DP', otros: ['PLACA_VIDEO'] },
  tablet: { texto: 'Tableta Wacom One M', correcto: 'USB_TORRE' },
  combo: { texto: 'Receptor del teclado y mouse MK540', correcto: 'USB_TORRE' },
  'cable-torre': { texto: 'Cable de poder de la torre', correcto: 'UPS' },
};

export const NOMBRE_OBJETIVO: Record<string, string> = {
  caja: 'la caja de la placa', bolsa: 'la bolsa antiestática', socket: 'el socket AM5', disipador: 'el procesador (disipador)',
  A1: 'la ranura A1', A2: 'la ranura A2', B1: 'la ranura B1', B2: 'la ranura B2',
  M2_1: 'la ranura M.2_1', M2_2: 'la ranura M.2_2', M2_3: 'la ranura M.2_3',
  'chasis-placa': 'los separadores del chasis', 'chasis-fuente': 'el espacio de la fuente (abajo)',
  PCIE_SUP: 'la ranura PCIe 5.0 ×16 superior', PCIE_INF: 'la ranura PCIe inferior',
  CPU_FAN: 'el conector CPU_FAN', CHA_FAN: 'el conector CHA_FAN', ATX24: 'el conector ATX de 24 pines',
  EPS8: 'el conector EPS de 8 pines', PANEL: 'el conector del panel frontal', USB3: 'el conector USB 3',
  USBC: 'el conector USB-C frontal', AUDIO: 'el conector de audio HD', GPU8: 'el conector de 8 pines de la GPU',
  GPU_DP: 'un DisplayPort de la tarjeta gráfica', PLACA_VIDEO: 'la salida de video de la placa',
  USB_TORRE: 'un puerto USB de la torre', UPS: 'la UPS',
};

// --- Tareas de cada paso --------------------------------------------------------------------------------------

export interface Tarea {
  id: string;
  paso: number;
  texto: string;
  /** Zonas o botones que se resaltan cuando esta tarea es la siguiente. */
  zonas: string[];
  hecha: (e: ArmadoEstado) => boolean;
}

const enRanura = (e: ArmadoEstado, modulo: string) => RANURAS_RAM.some((r) => e.piezas[r] === modulo);
/** Cuántos módulos de memoria hay puestos (de cualquier kit). */
export const modulosPuestos = (e: ArmadoEstado) => Object.keys(MODULOS_RAM).filter((m) => enRanura(e, m)).length;
const cable = (e: ArmadoEstado, c: string, destino: string) => e.cables[c] === destino;

export const TAREAS: Tarea[] = [
  { id: 'placa-caja', paso: 1, texto: 'Colocar la placa sobre su caja', zonas: ['caja', 'bolsa'],
    hecha: (e) => e.piezas.caja === 'board' || e.piezas['chasis-placa'] === 'board' },

  { id: 'palanca-arriba', paso: 2, texto: 'Levantar la palanca del socket', zonas: ['palanca'], hecha: (e) => !!e.flags['palanca-subida'] },
  { id: 'cpu-socket', paso: 2, texto: 'Alinear el triángulo dorado y soltar la CPU en el socket', zonas: ['socket', 'rotar-cpu'],
    hecha: (e) => !!e.piezas.socket },
  { id: 'palanca-abajo', paso: 2, texto: 'Bajar la palanca', zonas: ['palanca'], hecha: (e) => !!e.piezas.socket && !e.palancaArriba },

  // Los dos módulos son iguales: cualquiera puede ir primero y en cualquier ranura (fuera de A2/B2, con advertencia).
  { id: 'ram-1', paso: 3, texto: 'Primer módulo de memoria (el manual indica A2)', zonas: ['A2', 'A1', 'B1', 'B2'], hecha: (e) => modulosPuestos(e) >= 1 },
  { id: 'ram-2', paso: 3, texto: 'Segundo módulo de memoria (el manual indica B2)', zonas: ['B2', 'A1', 'B1', 'A2'], hecha: (e) => modulosPuestos(e) >= 2 },

  { id: 'm2-disipador-fuera', paso: 4, texto: 'Retirar el disipador de la M.2_1', zonas: ['m2-disipador-fuera'], hecha: (e) => !!e.flags['m2-disipador-fuera'] },
  { id: 'm2-plastico', paso: 4, texto: 'Quitar el plástico de la almohadilla térmica', zonas: ['m2-plastico'], hecha: (e) => !!e.flags['m2-plastico'] },
  { id: 'ssd', paso: 4, texto: 'Insertar el SSD en ángulo en la M.2_1', zonas: ['M2_1', 'M2_2', 'M2_3'], hecha: (e) => RANURAS_M2.some((r) => !!e.piezas[r]) },
  { id: 'm2-fijar', paso: 4, texto: 'Fijar el SSD y volver a poner el disipador', zonas: ['m2-fijar'], hecha: (e) => !!e.flags['m2-fijar'] },

  { id: 'soportes-plastico', paso: 5, texto: 'Retirar los soportes de plástico de AM5 (conservar la placa trasera metálica)', zonas: ['soportes-plastico'], hecha: (e) => !!e.flags['soportes-plastico'] },
  { id: 'soportes-freezer', paso: 5, texto: 'Instalar los soportes del Freezer 36', zonas: ['soportes-freezer'], hecha: (e) => !!e.flags['soportes-freezer'] },
  { id: 'pasta', paso: 5, texto: 'Aplicar pasta térmica (gota del tamaño de un grano de arroz)', zonas: ['pasta'], hecha: (e) => !!e.flags.pasta },
  { id: 'cooler', paso: 5, texto: 'Asentar el disipador sobre el procesador', zonas: ['disipador'], hecha: (e) => !!e.piezas.disipador },
  { id: 'cpu-fan', paso: 5, texto: 'Conectar el ventilador a CPU_FAN', zonas: ['cable-cooler-fan', 'CPU_FAN', 'CHA_FAN'], hecha: (e) => cable(e, 'cable-cooler-fan', 'CPU_FAN') },

  { id: 'paneles', paso: 6, texto: 'Retirar los paneles del chasis', zonas: ['paneles'], hecha: (e) => !!e.flags.paneles },
  { id: 'separadores', paso: 6, texto: 'Verificar los separadores para micro-ATX', zonas: ['separadores'], hecha: (e) => !!e.flags.separadores },

  { id: 'placa-chasis', paso: 7, texto: 'Montar la placa en el chasis', zonas: ['chasis-placa'], hecha: (e) => e.piezas['chasis-placa'] === 'board' },

  { id: 'fuente', paso: 8, texto: 'Instalar la fuente abajo (ventilador hacia abajo)', zonas: ['chasis-fuente'], hecha: (e) => !!e.piezas['chasis-fuente'] },
  { id: 'cable-24', paso: 8, texto: 'Conectar 24 pines → placa', zonas: ['cable-24', 'ATX24'], hecha: (e) => cable(e, 'cable-24', 'ATX24') },
  { id: 'cable-eps', paso: 8, texto: 'Conectar 8 pines EPS → CPU', zonas: ['cable-eps', 'EPS8'], hecha: (e) => cable(e, 'cable-eps', 'EPS8') },

  { id: 'cable-power', paso: 9, texto: 'Botón de encendido y LED → panel frontal', zonas: ['cable-power', 'PANEL'], hecha: (e) => cable(e, 'cable-power', 'PANEL') },
  { id: 'cable-usb3', paso: 9, texto: 'USB 3 frontal', zonas: ['cable-usb3', 'USB3'], hecha: (e) => cable(e, 'cable-usb3', 'USB3') },
  { id: 'cable-usbc', paso: 9, texto: 'USB-C frontal', zonas: ['cable-usbc', 'USBC'], hecha: (e) => cable(e, 'cable-usbc', 'USBC') },
  { id: 'cable-audio', paso: 9, texto: 'Audio HD', zonas: ['cable-audio', 'AUDIO'], hecha: (e) => cable(e, 'cable-audio', 'AUDIO') },
  { id: 'cable-fans', paso: 9, texto: 'Los 3 ventiladores → CHA_FAN', zonas: ['cable-fans', 'CHA_FAN'], hecha: (e) => cable(e, 'cable-fans', 'CHA_FAN') },

  { id: 'tapas', paso: 10, texto: 'Retirar las tapas de los slots', zonas: ['tapas'], hecha: (e) => !!e.flags.tapas },
  { id: 'gpu', paso: 10, texto: 'Insertar la GPU en la ranura PCIe ×16 superior', zonas: ['PCIE_SUP', 'PCIE_INF'], hecha: (e) => !!e.piezas.PCIE_SUP || !!e.piezas.PCIE_INF },
  { id: 'tornillos', paso: 10, texto: 'Atornillar la tarjeta', zonas: ['tornillos'], hecha: (e) => !!e.flags.tornillos },
  { id: 'cable-pcie8', paso: 10, texto: 'Conectar el cable PCIe de 8 pines', zonas: ['cable-pcie8', 'GPU8'], hecha: (e) => cable(e, 'cable-pcie8', 'GPU8') },
  { id: 'brazo', paso: 10, texto: 'Ajustar el brazo antipandeo', zonas: ['brazo'], hecha: (e) => !!e.flags.brazo },

  { id: 'organizar', paso: 11, texto: 'Organizar cables', zonas: ['organizar'], hecha: (e) => !!e.flags.organizar },
  { id: 'cerrar', paso: 11, texto: 'Cerrar paneles', zonas: ['cerrar'], hecha: (e) => !!e.flags.cerrar },

  { id: 'monitor', paso: 12, texto: 'Monitor → DisplayPort de la GPU', zonas: ['cable-monitor', 'GPU_DP', 'PLACA_VIDEO'], hecha: (e) => !!e.cables['cable-monitor'] },
  { id: 'tablet', paso: 12, texto: 'Tableta → USB de la torre', zonas: ['tablet', 'USB_TORRE'], hecha: (e) => cable(e, 'tablet', 'USB_TORRE') },
  { id: 'combo', paso: 12, texto: 'Receptor del teclado y mouse → USB de la torre', zonas: ['combo', 'USB_TORRE'], hecha: (e) => cable(e, 'combo', 'USB_TORRE') },
  { id: 'ups', paso: 12, texto: 'Torre → UPS', zonas: ['cable-torre', 'UPS'], hecha: (e) => cable(e, 'cable-torre', 'UPS') },
  { id: 'encender', paso: 12, texto: 'Pulsar el botón de encendido', zonas: ['encender'], hecha: (e) => !!e.flags.encendido },

  { id: 'post', paso: 13, texto: 'Esperar el POST y el entrenamiento de memoria', zonas: [], hecha: (e) => !!e.flags.post },
  { id: 'expo', paso: 13, texto: 'Activar EXPO', zonas: ['expo'], hecha: (e) => !!e.flags.expo },
  { id: 'guardar', paso: 13, texto: 'Guardar y salir', zonas: ['guardar'], hecha: (e) => !!e.flags.guardar },

  { id: 'windows', paso: 14, texto: 'Completar el checklist de Windows y controladores', zonas: [],
    hecha: (e) => CHECKLIST_WINDOWS.every((c) => e.checks.includes(c)) },
  { id: 'pruebas', paso: 15, texto: 'Completar el checklist del monitor y las pruebas', zonas: [],
    hecha: (e) => CHECKLIST_MONITOR.every((c) => e.checks.includes(c)) },
];

export function tareasDelPaso(paso: number): Tarea[] {
  return TAREAS.filter((t) => t.paso === paso);
}

export function pasoCompleto(e: ArmadoEstado, paso: number): boolean {
  return tareasDelPaso(paso).every((t) => t.hecha(e));
}

/** La siguiente tarea pendiente del paso (en el modo guiado, las tareas de un paso van en orden). */
export function siguienteTarea(e: ArmadoEstado, paso = e.paso): Tarea | undefined {
  return tareasDelPaso(paso).find((t) => !t.hecha(e));
}

export function pasosCompletos(e: ArmadoEstado): number {
  return PASOS.filter((p) => pasoCompleto(e, p.numero)).length;
}

// --- Montaje (para las reglas de compatibilidad) ---------------------------------------------------------------

export function montajeDe(e: ArmadoEstado): Montaje {
  const m: Montaje = {};
  const libre = e.modo === 'libre';
  if (libre || e.piezas.caja === 'board' || e.piezas['chasis-placa'] === 'board') m.board = 'board';
  if (e.piezas.socket) m.cpu = e.piezas.socket as IdComponente;
  if (e.piezas.disipador) m.cooler = e.piezas.disipador as IdComponente;
  const ranuras = RANURAS_RAM.filter((r) => e.piezas[r]);
  if (ranuras.length) {
    const kit = MODULOS_RAM[e.piezas[ranuras[0] as RanuraRam] ?? ''] ?? 'ram';
    m.ram = { id: kit, ranuras };
  }
  const m2 = RANURAS_M2.find((r) => e.piezas[r]);
  if (m2) m.ssd = { id: e.piezas[m2] as IdComponente, ranura: m2 };
  if (e.piezas.PCIE_SUP) m.gpu = { id: e.piezas.PCIE_SUP as IdComponente, ranura: 'superior' };
  else if (e.piezas.PCIE_INF) m.gpu = { id: e.piezas.PCIE_INF as IdComponente, ranura: 'inferior' };
  if (e.piezas['chasis-fuente']) m.psu = e.piezas['chasis-fuente'] as IdComponente;
  if (libre || e.flags.paneles) m.case = 'case';
  const mon = e.cables['cable-monitor'];
  if (mon) m.monitor = { id: 'monitor', salida: mon === 'GPU_DP' ? 'gpu' : 'placa' };
  return m;
}

// --- Estado inicial y acciones ------------------------------------------------------------------------------------

export function estadoInicial(modo: Modo): ArmadoEstado {
  const e: ArmadoEstado = {
    // En el modo libre la placa ya está sobre su caja (se arma en cualquier orden).
    modo, paso: 1, piezas: modo === 'libre' ? { caja: 'board' } : {}, cables: {}, flags: {}, palancaArriba: false,
    // El procesador llega girado: hay que rotarlo una vez para alinear el triángulo dorado.
    cpuRotacion: 270, seleccion: null, mensaje: null, checks: [],
  };
  return modo === 'guiado' ? conInicio(e) : e;
}

/** Guarda cómo empieza el paso actual (sin las fotos anteriores, sin mensaje ni selección). */
function conInicio(e: ArmadoEstado): ArmadoEstado {
  const { inicios, ...foto } = e;
  return { ...e, inicios: { ...inicios, [e.paso]: { ...foto, seleccion: null, mensaje: null } } };
}

/**
 * Cambia de paso. Hacia adelante guarda cómo empieza el paso nuevo. Hacia atrás, en el modo guiado, vuelve a como
 * empezaba ese paso: se deshace lo hecho desde ahí y hay que repetirlo.
 */
function irA(e: ArmadoEstado, paso: number): ArmadoEstado {
  const destino = Math.max(1, Math.min(PASOS.length, paso));
  if (e.modo !== 'guiado' || destino === e.paso) return con(e, { paso: destino, seleccion: null, mensaje: null });
  if (destino > e.paso) return conInicio(con(e, { paso: destino, seleccion: null, mensaje: null }));
  const inicios = e.inicios ?? {};
  // La foto de ese paso (o la más cercana antes de él, si se llegó saltando)
  const clave = Object.keys(inicios).map(Number).filter((k) => k <= destino).sort((a, b) => b - a)[0];
  const base = clave !== undefined ? inicios[clave]! : estadoInicial('guiado');
  const quedan = Object.fromEntries(Object.entries(inicios).filter(([k]) => Number(k) <= destino));
  return conInicio({ ...base, paso: destino, inicios: quedan, seleccion: null,
    mensaje: { tipo: 'info', texto: `Volviste al paso ${destino}: se deshizo lo que se había hecho desde ese paso.` } });
}

export type Accion =
  | { tipo: 'soltar'; fuente: string; objetivo: string }
  | { tipo: 'seleccionar'; fuente: string }
  | { tipo: 'zona'; objetivo: string }
  | { tipo: 'cancelar' }
  | { tipo: 'hacer'; id: string }
  | { tipo: 'check'; item: string }
  | { tipo: 'irPaso'; paso: number }
  | { tipo: 'siguiente' }
  | { tipo: 'anterior' }
  | { tipo: 'reiniciar'; modo?: Modo };

/** Acciones de un clic (botones o zonas sin pieza). */
export const ACCIONES_SIMPLES = ['palanca', 'rotar-cpu', 'm2-disipador-fuera', 'm2-plastico', 'm2-fijar', 'soportes-plastico',
  'soportes-freezer', 'pasta', 'paneles', 'separadores', 'tapas', 'tornillos', 'brazo', 'organizar', 'cerrar', 'encender',
  'post', 'expo', 'guardar', 'ordenar-escritorio'];

/** Lo que se conecta en el escritorio. Con todo conectado se pueden ordenar sus cables (opcional, no es una tarea). */
export const CABLES_ESCRITORIO = ['cable-monitor', 'tablet', 'combo', 'cable-torre'];

function con(e: ArmadoEstado, cambio: Partial<ArmadoEstado>): ArmadoEstado {
  return { ...e, ...cambio };
}

function error(e: ArmadoEstado, texto: string): ArmadoEstado {
  return con(e, { mensaje: { tipo: 'error', texto }, seleccion: null });
}

/** En el modo guiado solo vale la siguiente tarea del paso actual. Devuelve un texto si la acción no toca ahora. */
function fueraDeTurno(e: ArmadoEstado, tareaId: string): string | null {
  if (e.modo === 'libre') return null;
  const t = TAREAS.find((x) => x.id === tareaId);
  if (!t) return null;
  if (t.paso !== e.paso) return `Eso corresponde al paso ${t.paso}. Ahora estás en el paso ${e.paso}.`;
  const sig = siguienteTarea(e);
  if (sig && sig.id !== tareaId) return `Primero: ${sig.texto.toLowerCase()}.`;
  if (!sig) return 'Este paso ya está completo: pasa al siguiente.';
  return null;
}

/**
 * Piezas que se pueden cambiar de lugar dentro de su paso (tienen ranura correcta y ranuras con advertencia): así el
 * usuario corrige sin reiniciar. La GPU solo hasta atornillarla y el SSD solo hasta fijarlo.
 */
export function reubicable(e: ArmadoEstado, fuente: string): boolean {
  const puesta = Object.values(e.piezas).includes(fuente) || !!e.cables[fuente];
  if (!puesta) return false;
  if (fuente in MODULOS_RAM) return e.modo === 'libre' || e.paso === 3;
  if (fuente === 'ssd') return e.modo === 'libre' || (e.paso === 4 && !e.flags['m2-fijar']);
  if (fuente === 'gpu') return e.modo === 'libre' || (e.paso === 10 && !e.flags.tornillos);
  if (fuente === 'cable-monitor') return e.modo === 'libre' || (e.paso === 12 && !e.flags.encendido);
  return e.modo === 'libre';
}

/** Tarea a la que corresponde soltar `fuente` en `objetivo` (para el control de turno del modo guiado). */
function tareaDeSoltar(e: ArmadoEstado, fuente: string, objetivo: string): string | null {
  if (fuente === 'board') return objetivo === 'chasis-placa' ? 'placa-chasis' : 'placa-caja';
  if (fuente === 'cpu' || fuente === 'test-cpu-intel') return 'cpu-socket';
  if (fuente in MODULOS_RAM) return modulosPuestos(e) === 0 ? 'ram-1' : 'ram-2';
  if (fuente === 'ssd') return 'ssd';
  if (fuente === 'cooler' || fuente === 'test-cooler-alto') return 'cooler';
  if (fuente === 'psu' || fuente === 'test-psu-450') return 'fuente';
  if (fuente === 'gpu') return 'gpu';
  const mapa: Record<string, string> = {
    'cable-cooler-fan': 'cpu-fan', 'cable-24': 'cable-24', 'cable-eps': 'cable-eps', 'cable-power': 'cable-power',
    'cable-usb3': 'cable-usb3', 'cable-usbc': 'cable-usbc', 'cable-audio': 'cable-audio', 'cable-fans': 'cable-fans',
    'cable-pcie8': 'cable-pcie8', 'cable-monitor': 'monitor', tablet: 'tablet', combo: 'combo', 'cable-torre': 'ups',
  };
  return mapa[fuente] ?? null;
}

function rol(fuente: string): string {
  if (fuente in MODULOS_RAM) return 'ram';
  try {
    return componente(fuente as IdComponente).rol;
  } catch {
    return fuente;
  }
}

function soltar(e: ArmadoEstado, fuente: string, objetivo: string): ArmadoEstado {
  // Mover una pieza ya puesta (corrección dentro de su paso) no pasa por el control de turno.
  const moviendo = reubicable(e, fuente);
  const tarea = tareaDeSoltar(e, fuente, objetivo);
  const turno = tarea && !moviendo ? fueraDeTurno(e, tarea) : null;
  if (turno) return error(e, turno);
  const libre = e.modo === 'libre';
  const lugarDe = (f: string) => (Object.keys(e.piezas) as Lugar[]).find((l) => e.piezas[l] === f);
  const poner = (lugar: Lugar, mensaje: Mensaje | null): ArmadoEstado => {
    const piezas = { ...e.piezas };
    const antes = lugarDe(fuente);
    if (antes) delete piezas[antes];
    piezas[lugar] = fuente;
    return con(e, { piezas, mensaje, seleccion: null });
  };
  const aviso = (texto: string): Mensaje => ({ tipo: 'advertencia', texto });
  const prueba = (f: string): Mensaje | null => {
    try {
      const c = componente((MODULOS_RAM[f] ?? f) as IdComponente);
      return c.prueba ? { tipo: 'error', texto: `Pieza de prueba: ${c.motivoPrueba}. Revisa la pestaña Compatibilidad.` } : null;
    } catch {
      return null;
    }
  };
  const r = rol(fuente);

  // Placa base
  if (fuente === 'board') {
    if (objetivo === 'bolsa') return error(e, 'Nunca sobre la bolsa antiestática: por fuera es conductora. Ponla sobre su caja.');
    if (objetivo === 'caja') return poner('caja', { tipo: 'exito', texto: 'Placa sobre su caja. Usa pulsera antiestática o toca metal sin pintura del chasis.' });
    if (objetivo === 'chasis-placa') {
      if (!libre && !(e.flags.paneles && e.flags.separadores)) return error(e, 'Primero prepara el chasis (paso 6).');
      return poner('chasis-placa', { tipo: 'exito', texto: 'Placa montada: los puertos traseros calzan con el protector preinstalado.' });
    }
  }

  // Procesador
  if (r === 'cpu' && objetivo === 'socket') {
    if (!libre && !e.palancaArriba) return error(e, 'Primero levanta la palanca del socket.');
    if (!libre && e.cpuRotacion !== 0) return error(e, 'El triángulo dorado no está alineado con el del socket: rota el procesador.');
    return poner('socket', prueba(fuente) ?? { tipo: 'exito', texto: 'Procesador asentado. En AM5 los pines están en el socket: no se tocan.' });
  }

  // Memoria
  if (r === 'ram' && (RANURAS_RAM as string[]).includes(objetivo)) {
    const ocupada = e.piezas[objetivo as RanuraRam];
    if (ocupada && ocupada !== fuente) {
      return error(e, `La ranura ${objetivo} ya tiene un módulo. Elige otra ranura (el manual indica A2 y B2).`);
    }
    // Ranuras ocupadas después de poner este módulo (si se movía, deja libre la anterior).
    const antes = lugarDe(fuente);
    const ocupadas = RANURAS_RAM.filter((x) => x === objetivo || (!!e.piezas[x] && x !== antes));
    let msg: Mensaje | null = prueba(fuente);
    if (!msg) {
      if (ocupadas.length >= 4) msg = aviso('Con cuatro módulos DDR5 la memoria suele bajar de velocidad.');
      else if (ocupadas.length === 2) {
        msg = ocupadas.join('') === 'A2B2'
          ? { tipo: 'exito', texto: 'Módulos en A2 y B2: doble canal, como indica el manual.' }
          : aviso(`Módulos en ${ocupadas.join(' y ')}: funciona, pero con dos módulos el manual indica las ranuras A2 y B2. Puedes moverlos arrastrándolos otra vez.`);
      } else {
        msg = objetivo === 'A2' || objetivo === 'B2'
          ? { tipo: 'info', texto: `Módulo en ${objetivo}. Falta el otro módulo.` }
          : aviso(`Módulo en ${objetivo}: entra, pero con dos módulos el manual indica A2 y B2.`);
      }
    }
    return poner(objetivo as RanuraRam, msg);
  }

  // SSD
  if (r === 'ssd' && (RANURAS_M2 as string[]).includes(objetivo)) {
    if (!libre && objetivo === 'M2_1' && !e.flags['m2-disipador-fuera']) return error(e, 'Primero retira el disipador de la M.2_1.');
    const msg = objetivo === 'M2_1'
      ? { tipo: 'exito' as const, texto: 'SSD en la M.2_1: ranura PCIe 5.0 conectada al procesador.' }
      : aviso('Funciona, pero el diseño usa la M.2_1 (PCIe 5.0, conectada al procesador).');
    return poner(objetivo as RanuraM2, msg);
  }

  // Disipador
  if (r === 'cooler' && (objetivo === 'disipador' || objetivo === 'socket')) {
    if (!e.piezas.socket) return error(e, 'Primero instala el procesador.');
    return poner('disipador', prueba(fuente) ?? { tipo: 'exito', texto: 'Disipador asentado. Falta conectar su ventilador a CPU_FAN.' });
  }

  // Fuente
  if (r === 'psu' && objetivo === 'chasis-fuente') {
    return poner('chasis-fuente', prueba(fuente) ?? { tipo: 'exito', texto: 'Fuente abajo, con el ventilador hacia abajo. Ahora los cables: 24 pines y EPS de 8 pines.' });
  }

  // Tarjeta gráfica
  if (r === 'gpu' && (objetivo === 'PCIE_SUP' || objetivo === 'PCIE_INF')) {
    if (!libre && !e.flags.tapas) return error(e, 'Primero retira las tapas de los slots.');
    return poner(objetivo, objetivo === 'PCIE_SUP'
      ? { tipo: 'exito', texto: 'Tarjeta en la ranura PCIe 5.0 ×16 superior.' }
      : aviso('Usa la ranura superior PCIe 5.0 ×16.'));
  }

  // Cables y periféricos
  const c = CABLES[fuente];
  if (c) {
    if (fuente === 'cable-cooler-fan' && objetivo === 'CHA_FAN') {
      return error(e, 'El disipador va a CPU_FAN: si no, la placa avisaría error de ventilador.');
    }
    if (fuente === 'cable-fans' && objetivo === 'CPU_FAN') return error(e, 'CPU_FAN es para el disipador. Los ventiladores del chasis van a CHA_FAN.');
    if (fuente === 'cable-monitor' && objetivo === 'PLACA_VIDEO') {
      return con(e, { cables: { ...e.cables, [fuente]: objetivo }, seleccion: null,
        mensaje: aviso('Se usarían los gráficos integrados del procesador; la RTX 5060 no trabajaría.') });
    }
    if (objetivo !== c.correcto) return error(e, `${c.texto} no va en ${NOMBRE_OBJETIVO[objetivo] ?? objetivo}.`);
    const extra: Record<string, string> = {
      'cable-usbc': 'El USB-C frontal del chasis es de 20 Gbps, pero con esta placa funciona a 5 Gbps.',
      'cable-24': '24 pines conectado a la placa.',
      'cable-eps': 'EPS de 8 pines conectado: alimenta el procesador.',
      'cable-monitor': 'Monitor conectado al DisplayPort de la RTX 5060.',
    };
    return con(e, { cables: { ...e.cables, [fuente]: objetivo }, seleccion: null,
      mensaje: { tipo: 'exito', texto: extra[fuente] ?? `${c.texto}: conectado.` } });
  }

  return error(e, `Esa pieza no va en ${NOMBRE_OBJETIVO[objetivo] ?? objetivo}.`);
}

const TEXTO_ACCION: Record<string, string> = {
  'm2-disipador-fuera': 'Disipador de la M.2_1 retirado.',
  'm2-plastico': 'Plástico de la almohadilla retirado.',
  'm2-fijar': 'SSD fijado y disipador de la M.2 de vuelta en su lugar.',
  'soportes-plastico': 'Soportes de plástico retirados; la placa trasera metálica se conserva.',
  'soportes-freezer': 'Soportes del Freezer 36 instalados.',
  pasta: 'Pasta aplicada: una gota del tamaño de un grano de arroz.',
  paneles: 'Paneles retirados. Pasa desde ahora los cables del panel frontal por detrás de la bandeja.',
  separadores: 'Separadores verificados para micro-ATX.',
  tapas: 'Tapas de los slots retiradas.',
  tornillos: 'Tarjeta atornillada.',
  brazo: 'Brazo antipandeo ajustado.',
  organizar: 'Cables organizados: ninguno toca las aspas de los ventiladores.',
  cerrar: 'Paneles cerrados.',
  expo: 'EXPO activado: DDR5-6000, relación UCLK:MCLK 1:1.',
  guardar: 'Configuración guardada. Sistema listo.',
  post: 'POST completado y memoria entrenada.',
  'ordenar-escritorio': 'Cables del escritorio ordenados: van juntos por el borde de atrás, con amarres de velcro.',
};

function hacer(e: ArmadoEstado, id: string): ArmadoEstado {
  const libre = e.modo === 'libre';
  if (id === 'palanca') {
    if (!e.palancaArriba) {
      const t = fueraDeTurno(e, 'palanca-arriba');
      if (t && !(e.paso === 2 && e.flags['palanca-subida'])) return error(e, t);
      return con(e, { palancaArriba: true, flags: { ...e.flags, 'palanca-subida': true }, seleccion: null,
        mensaje: { tipo: 'info', texto: 'Palanca arriba: el socket está abierto.' } });
    }
    if (!e.piezas.socket && !libre) return error(e, 'Primero coloca el procesador; luego baja la palanca.');
    return con(e, { palancaArriba: false, seleccion: null, mensaje: { tipo: 'exito', texto: 'Palanca abajo: el procesador queda fijo.' } });
  }
  if (id === 'rotar-cpu') {
    const rot = (e.cpuRotacion + 90) % 360;
    return con(e, { cpuRotacion: rot, mensaje: { tipo: 'info', texto: rot === 0 ? 'Triángulo dorado alineado con el del socket.' : `Procesador girado ${rot}°: el triángulo no coincide.` } });
  }
  const tarea = id === 'encender' ? 'encender' : id;
  const turno = fueraDeTurno(e, tarea);
  if (turno) return error(e, turno);
  if (id === 'm2-fijar' && !RANURAS_M2.some((r) => e.piezas[r])) return error(e, 'Primero inserta el SSD.');
  if (id === 'ordenar-escritorio' && !CABLES_ESCRITORIO.every((c) => e.cables[c])) {
    return error(e, 'Primero conecta el monitor, la tableta, el receptor del teclado y la torre a la UPS.');
  }
  if (id === 'encender') return encender(e);
  if (id === 'expo' && !e.flags.post) return error(e, 'Espera a que termine el POST.');
  if (id === 'guardar' && !libre && !e.flags.expo) return error(e, 'Activa EXPO antes de guardar.');
  return con(e, { flags: { ...e.flags, [id]: true }, seleccion: null,
    mensaje: { tipo: 'exito', texto: TEXTO_ACCION[id] ?? 'Hecho.' } });
}

/** El encendido solo se permite con el armado completo y las reglas sin incompatibles ni pendientes (sección 9). */
export function puedeEncender(e: ArmadoEstado): { ok: boolean; motivo?: string; aviso?: string } {
  if (e.modo === 'guiado') {
    const falta = TAREAS.find((t) => t.paso <= 12 && t.id !== 'encender' && !t.hecha(e));
    if (falta) return { ok: false, motivo: `Falta: ${falta.texto.toLowerCase()} (paso ${falta.paso}).` };
  }
  const reglas = evaluar(montajeDe(e));
  const mala = reglas.find((r) => r.estado === 'incompatible');
  if (mala) return { ok: false, motivo: `No enciende: regla ${mala.id} (${mala.nombre}) incompatible. ${mala.explicacion}` };
  const pend = reglas.find((r) => r.estado === 'pendiente');
  if (pend) return { ok: false, motivo: `No enciende: regla ${pend.id} (${pend.nombre}) pendiente. ${pend.explicacion}` };
  const adv = reglas.find((r) => r.id === 10 && r.estado === 'advertencia');
  return { ok: true, aviso: adv ? adv.explicacion : undefined };
}

function encender(e: ArmadoEstado): ArmadoEstado {
  const p = puedeEncender(e);
  if (!p.ok) return error(e, p.motivo ?? 'No se puede encender todavía.');
  const encendida = con(e, { flags: { ...e.flags, encendido: true }, seleccion: null, paso: e.modo === 'guiado' ? 13 : e.paso,
    mensaje: p.aviso ? { tipo: 'advertencia', texto: `Advertencia antes de continuar: ${p.aviso}` }
      : { tipo: 'exito', texto: 'Encendiendo. El primer arranque con DDR5 puede tardar unos minutos por el entrenamiento de memoria: no se debe apagar.' } });
  // Encender pasa al paso 13: se guarda cómo empieza, para poder volver a él
  return encendida.paso !== e.paso ? { ...conInicio(encendida), mensaje: encendida.mensaje } : encendida;
}

export function reducir(e: ArmadoEstado, a: Accion): ArmadoEstado {
  switch (a.tipo) {
    case 'soltar':
      return soltar(e, a.fuente, a.objetivo);
    case 'seleccionar':
      return con(e, { seleccion: e.seleccion === a.fuente ? null : a.fuente, mensaje: null });
    case 'zona':
      if (e.seleccion) return soltar(e, e.seleccion, a.objetivo);
      if (ACCIONES_SIMPLES.includes(a.objetivo)) return hacer(e, a.objetivo);
      return con(e, { mensaje: { tipo: 'info', texto: 'Primero elige una pieza o un cable (clic), luego haz clic aquí.' } });
    case 'cancelar':
      return con(e, { seleccion: null, mensaje: null });
    case 'hacer':
      return hacer(e, a.id);
    case 'check': {
      const checks = e.checks.includes(a.item) ? e.checks.filter((c) => c !== a.item) : [...e.checks, a.item];
      return con(e, { checks });
    }
    case 'irPaso':
      return irA(e, a.paso);
    case 'siguiente':
      if (e.modo === 'guiado' && !pasoCompleto(e, e.paso)) {
        const t = siguienteTarea(e);
        return con(e, { mensaje: { tipo: 'info', texto: `Para seguir, completa el paso: ${t?.texto.toLowerCase() ?? ''}.` } });
      }
      return irA(e, e.paso + 1);
    case 'anterior':
      return irA(e, e.paso - 1);
    case 'reiniciar':
      return estadoInicial(a.modo ?? e.modo);
  }
}

// --- Completar automáticamente ----------------------------------------------------------------------------------

/** Las acciones correctas de cada tarea, en orden (para "Completar automáticamente" y las pruebas). */
export function accionesCorrectas(tareaId: string, e: ArmadoEstado): Accion[] {
  const s = (fuente: string, objetivo: string): Accion => ({ tipo: 'soltar', fuente, objetivo });
  const h = (id: string): Accion => ({ tipo: 'hacer', id });
  switch (tareaId) {
    case 'placa-caja': return [s('board', 'caja')];
    case 'palanca-arriba': return [h('palanca')];
    case 'cpu-socket': {
      const giros = ((360 - e.cpuRotacion) % 360) / 90;
      return [...Array.from({ length: giros }, () => h('rotar-cpu')), s('cpu', 'socket')];
    }
    case 'palanca-abajo': return [h('palanca')];
    case 'ram-1': return [s(enRanura(e, 'ram-1') ? 'ram-2' : 'ram-1', 'A2')];
    case 'ram-2': return [s(enRanura(e, 'ram-1') ? 'ram-2' : 'ram-1', e.piezas.A2 ? 'B2' : 'A2')];
    case 'ssd': return [s('ssd', 'M2_1')];
    case 'cooler': return [s('cooler', 'disipador')];
    case 'cpu-fan': return [s('cable-cooler-fan', 'CPU_FAN')];
    case 'placa-chasis': return [s('board', 'chasis-placa')];
    case 'fuente': return [s('psu', 'chasis-fuente')];
    case 'gpu': return [s('gpu', 'PCIE_SUP')];
    case 'monitor': return [s('cable-monitor', 'GPU_DP')];
    case 'tablet': return [s('tablet', 'USB_TORRE')];
    case 'combo': return [s('combo', 'USB_TORRE')];
    case 'ups': return [s('cable-torre', 'UPS')];
    case 'windows': return CHECKLIST_WINDOWS.filter((c) => !e.checks.includes(c)).map((item) => ({ tipo: 'check', item }));
    case 'pruebas': return CHECKLIST_MONITOR.filter((c) => !e.checks.includes(c)).map((item) => ({ tipo: 'check', item }));
    default:
      if (CABLES[tareaId]) return [s(tareaId, CABLES[tareaId].correcto)];
      return [h(tareaId)];
  }
}

/** Siguiente acción de "Completar automáticamente" (o null si ya terminó). */
export function siguienteAccionAutomatica(e: ArmadoEstado): Accion | null {
  const t = siguienteTarea(e);
  if (t) return accionesCorrectas(t.id, e)[0] ?? null;
  if (e.paso < PASOS.length) return { tipo: 'siguiente' };
  return null;
}

/**
 * El equipo completamente armado (sección "PC armado"): el modo guiado hecho de principio a fin con las acciones
 * correctas, apagado y sin mensajes.
 */
export function estadoArmadoCompleto(): ArmadoEstado {
  let e = estadoInicial('guiado');
  for (let i = 0; i < 1000; i++) {
    const a = siguienteAccionAutomatica(e);
    if (!a) break;
    e = reducir(e, a);
  }
  return { ...e, flags: { ...e.flags, encendido: false }, seleccion: null, mensaje: null, inicios: undefined };
}
