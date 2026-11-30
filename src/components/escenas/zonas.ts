// Zonas de cada escena en coordenadas del dibujo (viewBox 1000 × 625). Las mismas coordenadas sirven para dibujar
// la pieza en el SVG y para poner encima el botón (zona de destino) con el que se suelta o se hace clic.
// Esquema, no a escala.

export const ANCHO = 1000;
export const ALTO = 625;

export interface Zona {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  etiqueta: string;
}

const z = (id: string, x: number, y: number, w: number, h: number, etiqueta: string): Zona => ({ id, x, y, w, h, etiqueta });

/** Paso 1: la placa todavía no está sobre la caja. */
export const MESA_INICIO: Zona[] = [
  z('caja', 150, 40, 560, 560, 'Caja de la placa'),
  z('bolsa', 760, 120, 200, 420, 'Bolsa antiestática'),
];

/** Placa sobre su caja, vista desde arriba (pasos 2 a 5). */
export const MESA: Zona[] = [
  z('EPS8', 235, 55, 70, 30, 'EPS 8 pines'),
  z('CPU_FAN', 470, 55, 80, 26, 'CPU_FAN'),
  z('socket', 330, 110, 170, 170, 'Socket AM5'),
  z('palanca', 505, 112, 22, 166, 'Palanca'),
  z('disipador', 315, 100, 200, 190, 'Disipador'),
  z('A1', 562, 95, 18, 230, 'A1'),
  z('A2', 592, 95, 18, 230, 'A2'),
  z('B1', 622, 95, 18, 230, 'B1'),
  z('B2', 652, 95, 18, 230, 'B2'),
  z('ATX24', 705, 140, 45, 150, '24 pines'),
  z('M2_1', 320, 305, 230, 36, 'M.2_1'),
  z('PCIE_SUP', 255, 360, 430, 24, 'PCIe 5.0 ×16'),
  z('M2_2', 320, 400, 230, 32, 'M.2_2'),
  z('PCIE_INF', 255, 450, 430, 24, 'PCIe inferior'),
  z('M2_3', 320, 492, 230, 32, 'M.2_3'),
  z('AUDIO', 232, 552, 62, 26, 'Audio HD'),
  z('USBC', 305, 552, 55, 26, 'USB-C'),
  z('USB3', 372, 552, 75, 26, 'USB 3'),
  z('CHA_FAN', 460, 552, 70, 26, 'CHA_FAN'),
  z('PANEL', 545, 552, 90, 26, 'Panel frontal'),
  z('PLACA_VIDEO', 222, 110, 34, 90, 'Video'),
];

/**
 * En el chasis la placa es la misma de la mesa, a escala: el punto (x, y) de la mesa va a
 * (EN_CHASIS.x + (x - 220) · s, EN_CHASIS.y + (y - 40) · s). Así sus zonas coinciden con el dibujo.
 */
export const EN_CHASIS = { x: 160, y: 60, s: 0.75 };

function aChasis(zona: Zona): Zona {
  const { x, y, s } = EN_CHASIS;
  return { ...zona, x: x + (zona.x - 220) * s, y: y + (zona.y - 40) * s, w: zona.w * s, h: zona.h * s };
}

const DE_LA_PLACA = ['EPS8', 'CPU_FAN', 'ATX24', 'PCIE_SUP', 'PCIE_INF', 'AUDIO', 'USBC', 'USB3', 'CHA_FAN', 'PANEL'];

/** Tarjeta gráfica vista de canto en el chasis: 197 mm de largo a la escala de la placa (micro-ATX, 244 mm). */
export const GPU_EN_CHASIS = { largo: 339, grosor: 66 };

/** Chasis abierto, vista lateral (pasos 6 a 11). La placa va atrás (izquierda); el frente, a la derecha. */
export const CHASIS: Zona[] = [
  z('chasis-placa', EN_CHASIS.x, EN_CHASIS.y, 560 * EN_CHASIS.s, 550 * EN_CHASIS.s, 'Separadores micro-ATX'),
  z('chasis-fuente', 130, 498, 300, 92, 'Espacio de la fuente'),
  ...MESA.filter((m) => DE_LA_PLACA.includes(m.id)).map(aChasis),
  // Conector de 8 pines en el canto superior de la GPU, hacia el frente.
  z('GPU8', 186 + GPU_EN_CHASIS.largo - 56, 286, 44, 22, '8 pines de la GPU'),
];

/** Escritorio (paso 12). */
export const ESCRITORIO: Zona[] = [
  z('GPU_DP', 790, 425, 60, 26, 'DisplayPort GPU'),
  z('PLACA_VIDEO', 790, 250, 60, 26, 'Video placa'),
  z('USB_TORRE', 790, 300, 60, 50, 'USB'),
  z('UPS', 40, 430, 150, 150, 'UPS'),
];
