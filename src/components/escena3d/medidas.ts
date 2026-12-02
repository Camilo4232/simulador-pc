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

// --- Chasis (pasos 6 a 11) -------------------------------------------------------------------------------------
// Corsair FRAME 4000D RS visto de lado, sin el panel de vidrio: atrás a la izquierda (−x), frente a la derecha (+x),
// el lado abierto hacia la cámara (+z). Proporciones de media torre, en esquema (el documento no trae sus medidas).
export const CHASIS3D = { largo: 46, alto: 48, ancho: 23, cubierta: 11 };
/** Bandeja de la placa (pared del fondo) y altura de los separadores. */
export const BANDEJA_Z = -CHASIS3D.ancho / 2 + 2;
export const SEPARADOR = 0.6;
/** Placa montada: su origen (PCB) en el mundo. Queda parada: x igual, z de la placa → −y, y de la placa → +z. */
export const PLACA_EN_CHASIS = { x: -CHASIS3D.largo / 2 + 2 + PLACA_CM / 2, y: CHASIS3D.alto - 3.5 - PLACA_CM / 2, z: BANDEJA_Z + SEPARADOR + GROSOR_PCB };
/** Fuente Corsair CX650: 125 mm de largo (documento), formato ATX de 150 × 86 mm. Atrás y abajo, en la cubierta. */
export const FUENTE = { largo: 12.5, ancho: 15, alto: 8.6, x: -CHASIS3D.largo / 2 + 0.8 };
/** Tarjeta gráfica MSI RTX 5060 Shadow 2X: 197 × 120 × 40 mm (documento). En la placa: largo en x, alto en y.
 *  Su soporte (x0) queda en el panel trasero del chasis, donde están las tapas de los slots. Medidas sobre las fotos de
 *  MSI: el conector de 8 pines está a 12,9 cm del soporte y la pestaña del tornillo a 10,9 cm de alto (la tarjeta es
 *  más alta que el soporte). */
export const GPU = { largo: 19.7, alto: 12.0, grosor: 4.0, x0: -13.6, conector8: 12.9, soporte: 10.9 };
/** Posición de los agujeros de montaje de la placa (y de los separadores del chasis). */
export const AGUJEROS: [number, number][] = [[-11.4, -11.3], [11.3, -11.3], [-11.4, 9.0], [11.3, 9.0], [1.9, 9.0], [-11.4, 2.0]];

/** Panel de puertos traseros de la placa, visto desde atrás del chasis (en coordenadas del chasis). */
export const PUERTOS_TRASEROS = {
  yMin: PLACA_EN_CHASIS.y - 1.0, yMax: PLACA_EN_CHASIS.y + 9.8,
  zMin: PLACA_EN_CHASIS.z, zMax: PLACA_EN_CHASIS.z + 3.4,
};

// --- Escritorio (paso 12) y encendido (13 a 15) -------------------------------------------------------------------
// El escritorio es el piso (y = 0). La torre es el mismo chasis, puesta como en un escritorio real: el frente hacia el
// usuario (+z), el lado de vidrio hacia el monitor (−x) y los puertos atrás, contra la pared (−z).
export const TORRE_ESCRITORIO = { x: 56, z: -14, giro: -Math.PI / 2 };
/** Borde trasero del escritorio: por ahí van los cables ordenados. */
export const FONDO_ESCRITORIO = -42.5;
/** ASUS ProArt PA278QGV: 27" en 16:9 (pantalla de 59,8 × 33,6 cm, por la diagonal de 27"). */
export const MONITOR = { x: -4, z: -22, ancho: 59.8, alto: 33.6, centroY: 31 };
export const UPS3D = { x: -62, z: -8, ancho: 15, alto: 23, fondo: 36 };
/** La pantalla HTML (BIOS) se dibuja a este tamaño en píxeles y se escala al monitor. */
export const PANTALLA_PX = { ancho: 800, alto: 450 };

export type Padre = 'placa' | 'mesa' | 'chasis' | 'gpu' | 'escritorio';

/** Caja de una zona: centro y tamaño en cm, en el sistema de su padre (la placa, la mesa, el chasis o la GPU). */
export interface Caja3D {
  centro: [number, number, number];
  tam: [number, number, number];
  padre: Padre;
}

const en = (padre: Padre) => (x: number, y: number, z: number, w: number, h: number, d: number): Caja3D => ({ centro: [x, y, z], tam: [w, h, d], padre });
const enPlaca = en('placa');
const enMesa = en('mesa');
const enChasis = en('chasis');

/** Zonas en 3D, con los mismos ids que el dibujo 2D. */
export const ZONAS_3D: Record<string, Caja3D> = {
  caja: enMesa(CAJA.x, CAJA.alto + 0.6, CAJA.z, CAJA.ancho, 1.2, CAJA.fondo),
  bolsa: enMesa(BOLSA.x, 0.5, BOLSA.z, BOLSA.ancho, 1, BOLSA.fondo),
  'chasis-placa': enChasis(PLACA_EN_CHASIS.x, PLACA_EN_CHASIS.y, BANDEJA_Z + 0.9, PLACA_CM, PLACA_CM, 1.6),
  'chasis-fuente': enChasis(FUENTE.x + FUENTE.largo / 2, FUENTE.alto / 2 + 0.8, 0, FUENTE.largo, FUENTE.alto, FUENTE.ancho),
  GPU8: en('gpu')(GPU.x0 + GPU.conector8, GPU.alto + 0.4, 0.6, 2.6, 1.4, 1.6),
  // Escritorio: salidas de la GPU, panel trasero de la placa, UPS y botón de encendido (arriba, al frente)
  GPU_DP: en('gpu')(GPU.x0 - 0.45, 4.6, 0.6, 0.9, 7.0, 1.6),
  PLACA_VIDEO: enChasis(-CHASIS3D.largo / 2 - 0.3, PUERTOS_TRASEROS.yMax - 2.6, PLACA_EN_CHASIS.z + 1.7, 0.8, 2.4, 2.4),
  USB_TORRE: enChasis(-CHASIS3D.largo / 2 - 0.3, PUERTOS_TRASEROS.yMin + 4.2, PLACA_EN_CHASIS.z + 1.7, 0.8, 3.6, 2.8),
  encender: enChasis(CHASIS3D.largo / 2 - 4, CHASIS3D.alto + 0.4, 5, 3, 1.2, 3),
  UPS: en('escritorio')(UPS3D.x, UPS3D.alto / 2, UPS3D.z, UPS3D.ancho + 1, UPS3D.alto + 1, UPS3D.fondo + 1),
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
};

/** A dónde mira la cámara para cada zona y desde qué distancia (o un punto fijo del mundo, `centro`). */
export const ENFOQUES: Record<string, { zona: string; distancia: number; desde: [number, number, number]; centro?: [number, number, number] }> = {
  chasis: { zona: 'chasis-placa', distancia: 118, desde: [-0.28, 0.3, 1], centro: [0, CHASIS3D.alto / 2, 0] },
  'chasis-placa': { zona: 'chasis-placa', distancia: 78, desde: [-0.2, 0.18, 1] },
  // Paso 8: la fuente abajo y los conectores de 24 y 8 pines arriba, en el mismo cuadro
  'chasis-fuente': { zona: 'chasis-fuente', distancia: 104, desde: [0.15, 0.28, 1], centro: [-5, 25, 0] },
  frontal: { zona: 'chasis-placa', distancia: 72, desde: [0.3, 0.12, 1], centro: [2, 20, 0] },
  // Paso 10: centrado en la tarjeta (ranura superior), un poco desde el frente para ver su canto y el brazo
  gpu: { zona: 'PCIE_SUP', distancia: 82, desde: [0.3, 0.28, 1], centro: [-10, 26, -3] },
  // Paso 12: el escritorio desde atrás y a la derecha, para ver los puertos traseros de la torre, el monitor y la UPS
  escritorio: { zona: 'UPS', distancia: 178, desde: [0.22, 0.55, -1], centro: [2, 14, -22] },
  // Pasos 13 a 15: de frente al monitor, con la pantalla llenando el cuadro
  monitor: { zona: 'UPS', distancia: 74, desde: [0, 0.06, 1], centro: [MONITOR.x, MONITOR.centroY, MONITOR.z] },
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

/** Enfoque de cada paso (1 a 5 en la mesa, 6 a 11 en el chasis). */
export const ENFOQUE_DEL_PASO: Record<number, string> = {
  1: 'todo', 2: 'socket', 3: 'A2', 4: 'M2_1', 5: 'disipador',
  6: 'chasis', 7: 'chasis-placa', 8: 'chasis-fuente', 9: 'frontal', 10: 'gpu', 11: 'chasis',
  12: 'escritorio', 13: 'monitor', 14: 'monitor', 15: 'monitor',
};
