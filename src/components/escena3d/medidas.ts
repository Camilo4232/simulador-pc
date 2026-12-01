// Distribución de la placa y de la mesa en 3D, en centímetros. Sigue el mismo orden que el dibujo 2D (zonas.ts):
// socket arriba a la izquierda, memorias a su derecha, M.2 y PCIe abajo. Es un modelo esquemático: las piezas tienen
// proporciones reales de su formato (micro-ATX 24,4 cm, DIMM, M.2 2280, PCIe ×16), no las cotas exactas de la placa.
// Ejes de la placa: x a la derecha, z hacia el usuario (abajo en el dibujo 2D), y hacia arriba desde el PCB.

export const PLACA_CM = 24.4;
export const GROSOR_PCB = 0.16;

/** Caja de cartón de la placa y bolsa antiestática sobre el tapete (coordenadas del mundo). */
export const CAJA = { x: -8, z: 0, ancho: 30, alto: 6, fondo: 28 };
export const BOLSA = { x: 23, z: 0, ancho: 24, fondo: 32 };
export const TAPETE = { ancho: 82, fondo: 56 };
/** Donde se deja el disipador de la M.2 al retirarlo. */
export const DISIPADOR_M2_FUERA = { x: 14, z: 21 };

/** Altura del PCB sobre el tapete cuando la placa está sobre la caja. */
export const ALTURA_PLACA = CAJA.alto + 0.05;

export const SOCKET = { x: -3.7, z: -5.2, marcoX: 5.6, marcoZ: 6.4, pines: 4.0 };
export const PALANCA = { x: SOCKET.x + 3.2, zBisagra: SOCKET.z + 3.2, largo: 6.2 };
/** Soportes del disipador: rieles arriba y abajo del socket. */
export const SOPORTES = { zArriba: SOCKET.z - 4.5, zAbajo: SOCKET.z + 4.5, ancho: 6.6 };

/** Ranuras DIMM, en el orden A1, A2, B1, B2. */
export const DIMM = { xs: [3.0, 4.15, 5.45, 6.6], zCentro: -4.75, largo: 13.3, ancho: 0.62 };
export const RANURAS_DIMM = ['A1', 'A2', 'B1', 'B2'] as const;

export const M2 = { x0: -8.6, largo: 8.6, ancho: 2.2, zs: { M2_1: 1.0, M2_2: 5.3, M2_3: 9.9 } as Record<string, number> };
export const PCIE = { x0: -10.9, largo: 8.9, ancho: 0.75, zs: { PCIE_SUP: 3.4, PCIE_INF: 8.0 } as Record<string, number> };

/** Caja de una zona: centro y tamaño en cm (en la placa o en el mundo). */
export interface Caja3D {
  centro: [number, number, number];
  tam: [number, number, number];
  enPlaca: boolean;
}

const enPlaca = (x: number, y: number, z: number, w: number, h: number, d: number): Caja3D => ({ centro: [x, y, z], tam: [w, h, d], enPlaca: true });
const enMundo = (x: number, y: number, z: number, w: number, h: number, d: number): Caja3D => ({ centro: [x, y, z], tam: [w, h, d], enPlaca: false });

/** Zonas de la mesa de trabajo en 3D, con los mismos ids que el dibujo 2D. */
export const ZONAS_3D: Record<string, Caja3D> = {
  caja: enMundo(CAJA.x, CAJA.alto + 0.6, CAJA.z, CAJA.ancho, 1.2, CAJA.fondo),
  bolsa: enMundo(BOLSA.x, 0.5, BOLSA.z, BOLSA.ancho, 1, BOLSA.fondo),
  socket: enPlaca(SOCKET.x, 0.7, SOCKET.z, SOCKET.pines + 0.8, 1.4, SOCKET.pines + 0.8),
  disipador: enPlaca(SOCKET.x, 3, SOCKET.z, 7.5, 6, 8.4),
  ...Object.fromEntries(RANURAS_DIMM.map((r, i) => [r, enPlaca(DIMM.xs[i]!, 0.8, DIMM.zCentro, 0.95, 1.6, DIMM.largo)])),
  ...Object.fromEntries(Object.entries(M2.zs).map(([id, z]) => [id, enPlaca(M2.x0 + M2.largo / 2, 0.5, z, M2.largo, 1, M2.ancho)])),
  ...Object.fromEntries(Object.entries(PCIE.zs).map(([id, z]) => [id, enPlaca(PCIE.x0 + PCIE.largo / 2, 0.7, z, PCIE.largo, 1.4, 1.1)])),
  CPU_FAN: enPlaca(-0.7, 0.5, -11.35, 2.2, 1.2, 1.2),
  CHA_FAN: enPlaca(-1.1, 0.5, 11.6, 2.0, 1.2, 1.1),
  EPS8: enPlaca(-10.4, 0.7, -11.2, 2.8, 1.4, 1.4),
  ATX24: enPlaca(11.0, 0.7, -3.6, 1.6, 1.4, 5.6),
  AUDIO: enPlaca(-9.4, 0.5, 11.6, 2.0, 1.0, 1.0),
  USBC: enPlaca(-6.8, 0.5, 11.6, 1.6, 1.0, 1.0),
  USB3: enPlaca(-3.9, 0.5, 11.6, 2.6, 1.0, 1.0),
  PANEL: enPlaca(1.7, 0.5, 11.6, 2.2, 1.0, 1.0),
  PLACA_VIDEO: enPlaca(-11.4, 2, -6.8, 1.6, 2.4, 3.6),
};

/** A dónde mira la cámara para cada zona (centro en la placa o en el mundo) y desde qué distancia. */
export const ENFOQUES: Record<string, { zona: string; distancia: number; desde: [number, number, number] }> = {
  todo: { zona: 'caja', distancia: 74, desde: [0.05, 0.72, 0.69] },
  caja: { zona: 'caja', distancia: 74, desde: [0.05, 0.72, 0.69] },
  bolsa: { zona: 'caja', distancia: 74, desde: [0.05, 0.72, 0.69] },
  socket: { zona: 'socket', distancia: 24, desde: [0.25, 0.8, 0.55] },
  palanca: { zona: 'socket', distancia: 24, desde: [0.45, 0.75, 0.5] },
  disipador: { zona: 'disipador', distancia: 58, desde: [0.55, 0.6, 0.62] },
  A1: { zona: 'A2', distancia: 30, desde: [0.35, 0.75, 0.56] },
  A2: { zona: 'A2', distancia: 30, desde: [0.35, 0.75, 0.56] },
  B1: { zona: 'B1', distancia: 30, desde: [0.35, 0.75, 0.56] },
  B2: { zona: 'B1', distancia: 30, desde: [0.35, 0.75, 0.56] },
  M2_1: { zona: 'M2_1', distancia: 26, desde: [0.1, 0.8, 0.6] },
  M2_2: { zona: 'M2_2', distancia: 26, desde: [0.1, 0.8, 0.6] },
  M2_3: { zona: 'M2_3', distancia: 26, desde: [0.1, 0.8, 0.6] },
  CPU_FAN: { zona: 'CPU_FAN', distancia: 30, desde: [0.3, 0.7, 0.65] },
};

/** Enfoque de cada paso de la mesa (1 a 5). */
export const ENFOQUE_DEL_PASO: Record<number, string> = { 1: 'todo', 2: 'socket', 3: 'A2', 4: 'M2_1', 5: 'disipador' };
