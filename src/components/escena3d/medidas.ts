// Distribución de la placa y de la mesa en 3D, en centímetros. La placa es la ASUS PRIME B850M-A WIFI: las posiciones
// salen del plano del manual del fabricante (sección 1.2, "Motherboard layout", a escala sobre la placa de 24,4 cm) y
// lo que el plano no trae (agujeros de montaje, disipadores) de una foto de producto, usada solo para medir.
// Ejes de la placa: x a la derecha (el panel trasero a la izquierda), z hacia el usuario (abajo en el plano), y hacia
// arriba desde el PCB, con el origen en el centro. Un punto del plano a (a, b) cm de la esquina de arriba a la
// izquierda queda en x = a − 12,2 y z = b − 12,2. La vista 2D (zonas.ts) sigue siendo un esquema.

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

/** Socket AM5: centro del marco de carga (plano: 13,2 × 7,5 cm), marco de 4,9 × 7,0 cm y campo de contactos. */
export const SOCKET = { x: 1.0, z: -4.7, marcoX: 4.9, marcoZ: 7.0, pines: 4.0 };
/** Palanca del socket: va por el lado derecho, con la bisagra abajo y el gancho arriba. */
export const PALANCA = { x: SOCKET.x + 2.85, zBisagra: SOCKET.z + 3.05, largo: 6.0 };
/** Soportes del disipador: arriba y abajo del socket, en los agujeros de AM5 (54 × 90 mm). */
export const SOPORTES = { zArriba: SOCKET.z - 4.5, zAbajo: SOCKET.z + 4.5, ancho: 7.2 };

/** Ranuras DIMM, en el orden A1, A2, B1, B2 (plano: de 18,47 a 21,89 cm, cada 0,89 cm). */
export const DIMM = { xs: [6.64, 7.53, 8.43, 9.32], zCentro: -4.84, largo: 13.3, ancho: 0.62 };
export const RANURAS_DIMM = ['A1', 'A2', 'B1', 'B2'] as const;

/**
 * Ranuras M.2: el conector queda a la derecha y la tarjeta se extiende hacia −x hasta el separador del tornillo
 * (80 mm). `conector` es la x de la boca del conector; `zs`, el centro de cada ranura.
 */
export const M2 = {
  largo: 8.0,
  ancho: 2.2,
  conector: { M2_1: -0.33, M2_2: -0.33, M2_3: 10.8 } as Record<string, number>,
  zs: { M2_1: 2.26, M2_2: 8.48, M2_3: 9.04 } as Record<string, number>,
};
/** Disipador de la M.2_1: centro, tamaño y alto de su cara de arriba sobre el PCB. */
export const DISIPADOR_M2 = { x: -3.67, z: 2.15, largo: 9.83, ancho: 2.25, alto: 1.1 };
/** Ranuras PCIe ×16 (plano: de 4,05 a 13,06 cm, la de arriba PCIe 5.0 y la de abajo 4.0, tres slots más abajo). */
export const PCIE = { x0: -8.15, largo: 9.0, ancho: 0.8, zs: { PCIE_SUP: 4.05, PCIE_INF: 10.18 } as Record<string, number> };

/**
 * Conectores de la placa: centro (x, z) en la placa, medidos en el plano. EPS8 es CPU_12V_1, CHA_FAN es CHA_FAN2
 * (abajo), USB3 es el cabezal U5G_89, USBC el U5G_C10, AUDIO el F_AUDIO y PANEL el F_PANEL.
 */
export const CONECTORES = {
  EPS8: [-6.28, -11.52], EPS4: [-7.8, -11.52], CPU_OPT: [3.01, -11.65], CPU_FAN: [5.61, -11.88], AIO_PUMP: [5.61, -11.1],
  ATX24: [11.52, -4.11], USB3: [11.52, -0.05], USBC: [11.47, 2.09],
  AUDIO: [-9.79, 11.74], CHA_FAN: [-1.21, 11.7], CHA_FAN3: [0.02, 11.7], CHA_FAN1: [-9.3, 2.58], PANEL: [11.29, 11.6],
} satisfies Record<string, [number, number]>;

// --- Chasis (pasos 6 a 11) -------------------------------------------------------------------------------------
// Corsair FRAME 4000D RS visto de lado, sin el panel de vidrio: atrás a la izquierda (−x), frente a la derecha (+x),
// el lado abierto hacia la cámara (+z), y = 0 en el piso. Medidas del fabricante: 487 × 239 × 486 mm (con las patas).
// Lo demás se midió en las fotos de la reseña de TechPowerUp: patas de 1,9 cm, la cubierta de la fuente a 11,9 cm del
// piso y el borde de arriba de la placa a 5 cm del techo.
export const CHASIS3D = { largo: 48.7, alto: 48.6, ancho: 23.9, cubierta: 11.9, pies: 1.9, piso: 2.2 };
/** Bandeja de la placa (pared del fondo; detrás quedan 3 cm para los cables) y altura de los separadores. */
export const BANDEJA_Z = -CHASIS3D.ancho / 2 + 3;
export const SEPARADOR = 0.6;
/** Placa montada: su origen (PCB) en el mundo. Queda parada: x igual, z de la placa → −y, y de la placa → +z. El borde
 *  trasero queda a 0,8 cm del panel trasero, para que el escudo de puertos (que viene puesto en la placa) llene la
 *  abertura del panel. */
export const PLACA_EN_CHASIS = { x: -CHASIS3D.largo / 2 + 0.8 + PLACA_CM / 2, y: CHASIS3D.alto - 5 - PLACA_CM / 2, z: BANDEJA_Z + SEPARADOR + GROSOR_PCB };
/** Pasacables de goma de la bandeja, junto al borde derecho de la placa: altura del centro de cada uno (5 cm de alto). */
export const PASACABLES_Y = [23.5, 30, 36.5];
/** Escudo de puertos traseros, puesto de fábrica (en la placa): plano a 0,75 cm del borde y la abertura ATX de
 *  15,9 × 4,45 cm. */
export const ESCUDO_IO = { x: -PLACA_CM / 2 - 0.75, z0: -12.5, z1: 3.4, y0: -0.6, y1: 3.85 };
/** Fuente Corsair CX650: 125 mm de largo (documento), formato ATX de 150 × 86 mm. Atrás y abajo, en la cubierta.
 *  En coordenadas de la fuente (y desde abajo, z hacia el vidrio): el centro de la entrada C14 atrás (medida en la foto
 *  de Corsair, con la fuente puesta con el ventilador abajo) y la salida del haz de cables adelante. */
export const FUENTE = {
  largo: 12.5, ancho: 15, alto: 8.6, x: -CHASIS3D.largo / 2 + 0.8, y: CHASIS3D.piso + 0.1,
  enchufe: { y: 4.33, z: -5.13 },
  salida: { y: 6.4, z: 1.5 },
};
/** Tarjeta gráfica MSI RTX 5060 Shadow 2X: 197 × 120 × 40 mm (documento). En la placa: largo en x, alto en y.
 *  Su soporte (x0) queda en el panel trasero del chasis, donde están las tapas de los slots. Medidas sobre las fotos de
 *  MSI: el conector de 8 pines está a 12,9 cm del soporte y la pestaña del tornillo a 10,9 cm de alto (la tarjeta es
 *  más alta que el soporte). El soporte queda 0,2 cm por dentro del panel trasero, y los contactos de la tarjeta a
 *  4,25 cm del soporte, donde empieza la ranura PCIe. */
export const GPU = { largo: 19.7, alto: 12.0, grosor: 4.0, x0: -12.4, conector8: 12.9, soporte: 10.9 };
/** Agujeros de montaje de la placa (y separadores del chasis), medidos en la foto: tres arriba, tres a la altura de
 *  la PCIe superior y dos abajo. */
export const AGUJEROS: [number, number][] = [
  [-8.81, -11.57], [4.34, -11.4], [11.33, -11.57], [-11.02, 4.04], [4.2, 4.2], [11.29, 4.2], [-11.02, 8.63], [4.2, 10.59],
];

/** Abertura de los puertos traseros en el panel del chasis (en coordenadas del chasis): la del escudo de la placa. */
export const PUERTOS_TRASEROS = {
  yMin: PLACA_EN_CHASIS.y - ESCUDO_IO.z1, yMax: PLACA_EN_CHASIS.y - ESCUDO_IO.z0,
  zMin: PLACA_EN_CHASIS.z + ESCUDO_IO.y0, zMax: PLACA_EN_CHASIS.z + ESCUDO_IO.y1,
};

// --- Escritorio (paso 12) y encendido (13 a 15) -------------------------------------------------------------------
// El escritorio es el piso (y = 0). La torre es el mismo chasis, puesta como en un escritorio real: el frente hacia el
// usuario (+z), el lado de vidrio hacia el monitor (−x) y los puertos atrás, contra la pared (−z).
export const TORRE_ESCRITORIO = { x: 56, z: -14, giro: -Math.PI / 2 };
/** Borde trasero del escritorio: por ahí van los cables ordenados. */
export const FONDO_ESCRITORIO = -42.5;
/** ASUS ProArt PA278QGV: 27" en 16:9 (pantalla de 59,8 × 33,6 cm, por la diagonal de 27"). */
export const MONITOR = { x: -4, z: -22, ancho: 59.8, alto: 33.6, centroY: 31 };
/**
 * Base del monitor, en el sistema del monitor (origen en el escritorio bajo el centro de la pantalla, en el plano
 * MONITOR.z, con z hacia el usuario): 24,6 × 19 cm, y su borde de adelante 6,3 cm delante de la pantalla.
 */
export const BASE_MONITOR = { ancho: 24.6, fondo: 19.04, alto: 1.25, frente: 7.5 };
/** UPS Wattana ST-U-1200 Ultra: 15,5 × 21,5 × 33,5 cm (ficha de Castor Data; el modelo está en ups.ts). */
export const UPS3D = { x: -62, z: -8, ancho: 15.5, alto: 21.5, fondo: 33.5 };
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
const enConector = (id: keyof typeof CONECTORES, y: number, w: number, h: number, d: number) =>
  enPlaca(CONECTORES[id][0], y, CONECTORES[id][1], w, h, d);

/** Zonas en 3D, con los mismos ids que el dibujo 2D. */
export const ZONAS_3D: Record<string, Caja3D> = {
  caja: enMesa(CAJA.x, CAJA.alto + 0.6, CAJA.z, CAJA.ancho, 1.2, CAJA.fondo),
  bolsa: enMesa(BOLSA.x, 0.5, BOLSA.z, BOLSA.ancho, 1, BOLSA.fondo),
  'chasis-placa': enChasis(PLACA_EN_CHASIS.x, PLACA_EN_CHASIS.y, BANDEJA_Z + 0.9, PLACA_CM, PLACA_CM, 1.6),
  'chasis-fuente': enChasis(FUENTE.x + FUENTE.largo / 2, FUENTE.alto / 2 + FUENTE.y, 0, FUENTE.largo, FUENTE.alto, FUENTE.ancho),
  GPU8: en('gpu')(GPU.x0 + GPU.conector8, GPU.alto + 0.4, 0.6, 2.6, 1.4, 1.6),
  // Escritorio: salidas de la GPU, panel trasero de la placa, UPS y botón de encendido (en la barra de puertos de abajo
  // del frente, como en el FRAME 4000D)
  GPU_DP: en('gpu')(GPU.x0 - 0.45, 4.6, 0.6, 0.9, 7.0, 1.6),
  // Video de la placa (HDMI y DisplayPort, arriba en el panel) y los USB de 5 y 10 Gb/s, más abajo
  PLACA_VIDEO: enChasis(-CHASIS3D.largo / 2 - 0.3, PLACA_EN_CHASIS.y + 9.99, PLACA_EN_CHASIS.z + 1.55, 0.8, 2.6, 2.6),
  USB_TORRE: enChasis(-CHASIS3D.largo / 2 - 0.3, PLACA_EN_CHASIS.y + 4.4, PLACA_EN_CHASIS.z + 1.6, 0.8, 3.6, 2.8),
  encender: enChasis(CHASIS3D.largo / 2 - 0.6, 2.3, 4.1, 1.4, 2.4, 2.4),
  UPS: en('escritorio')(UPS3D.x, UPS3D.alto / 2, UPS3D.z, UPS3D.ancho + 1, UPS3D.alto + 1, UPS3D.fondo + 1),
  socket: enPlaca(SOCKET.x, 0.7, SOCKET.z, SOCKET.pines + 0.8, 1.4, SOCKET.pines + 0.8),
  disipador: enPlaca(SOCKET.x, 3, SOCKET.z, 7.5, 6, 8.4),
  ...Object.fromEntries(RANURAS_DIMM.map((r, i) => [r, enPlaca(DIMM.xs[i]!, 0.8, DIMM.zCentro, 0.95, 1.6, DIMM.largo)])),
  ...Object.fromEntries(Object.entries(M2.zs).map(([id, z]) => [id, enPlaca(M2.conector[id]! - M2.largo / 2 + 0.36, 0.5, z, M2.largo + 0.72, 1, M2.ancho)])),
  ...Object.fromEntries(Object.entries(PCIE.zs).map(([id, z]) => [id, enPlaca(PCIE.x0 + PCIE.largo / 2, 0.7, z, PCIE.largo, 1.4, 1.1)])),
  CPU_FAN: enConector('CPU_FAN', 0.5, 1.5, 1.2, 0.9),
  CHA_FAN: enConector('CHA_FAN', 0.5, 1.5, 1.2, 1.0),
  EPS8: enConector('EPS8', 0.7, 2.2, 1.4, 1.3),
  ATX24: enConector('ATX24', 0.7, 1.4, 1.4, 5.6),
  AUDIO: enConector('AUDIO', 0.5, 1.8, 1.0, 1.0),
  USBC: enConector('USBC', 0.5, 1.0, 1.0, 1.7),
  USB3: enConector('USB3', 0.5, 1.2, 1.0, 2.6),
  PANEL: enConector('PANEL', 0.5, 1.7, 1.0, 1.0),
};

/** A dónde mira la cámara para cada zona y desde qué distancia (o un punto fijo del mundo, `centro`). */
export const ENFOQUES: Record<string, { zona: string; distancia: number; desde: [number, number, number]; centro?: [number, number, number] }> = {
  chasis: { zona: 'chasis-placa', distancia: 118, desde: [-0.28, 0.3, 1], centro: [0, CHASIS3D.alto / 2, 0] },
  'chasis-placa': { zona: 'chasis-placa', distancia: 78, desde: [-0.2, 0.18, 1] },
  // Paso 8: la fuente abajo y los conectores de 24 y 8 pines arriba, en el mismo cuadro
  'chasis-fuente': { zona: 'chasis-fuente', distancia: 104, desde: [0.15, 0.28, 1], centro: [-5, 25, 0] },
  // La fuente de cerca: desde el vidrio y desde atrás del chasis (el enchufe y el interruptor)
  fuente: { zona: 'chasis-fuente', distancia: 46, desde: [0.35, 0.3, 1] },
  'fuente-atras': { zona: 'chasis-fuente', distancia: 40, desde: [-1, 0.22, 0.3] },
  frontal: { zona: 'chasis-placa', distancia: 72, desde: [0.3, 0.12, 1], centro: [2, 20, 0] },
  // Paso 10: centrado en la tarjeta (ranura superior), un poco desde el frente para ver su canto y el brazo
  gpu: { zona: 'PCIE_SUP', distancia: 82, desde: [0.3, 0.28, 1], centro: [-10, 26, -3] },
  // Paso 12: el escritorio desde atrás y a la derecha, para ver los puertos traseros de la torre, el monitor y la UPS
  escritorio: { zona: 'UPS', distancia: 178, desde: [0.22, 0.55, -1], centro: [2, 14, -22] },
  // Pasos 13 a 15: de frente al monitor, con la pantalla llenando el cuadro
  monitor: { zona: 'UPS', distancia: 74, desde: [0, 0.06, 1], centro: [MONITOR.x, MONITOR.centroY, MONITOR.z] },
  // El teclado, el mouse y la tableta sobre la mesa (para revisarlos de cerca)
  perifericos: { zona: 'UPS', distancia: 78, desde: [0.2, 0.8, 0.75], centro: [MONITOR.x, 2, 16] },
  teclado: { zona: 'UPS', distancia: 46, desde: [0.45, 0.55, 0.9], centro: [MONITOR.x + 22, 2, 17] },
  // La tableta desde adelante a la izquierda (a su izquierda está la UPS), para ver el cable y la presilla del lápiz
  tableta: { zona: 'UPS', distancia: 40, desde: [-0.4, 0.8, 0.5], centro: [MONITOR.x - 38, 1, 9] },
  // La UPS de cerca: de frente a la derecha (luces y botón) y desde atrás (tomas, ventilador y cables)
  ups: { zona: 'UPS', distancia: 62, desde: [0.55, 0.38, 1] },
  'ups-atras': { zona: 'UPS', distancia: 62, desde: [0.4, 0.42, -1] },
  // Sección "PC armado": todo el puesto de trabajo de frente, con la torre a la derecha (se ve por el vidrio)
  armado: { zona: 'UPS', distancia: 185, desde: [-0.2, 0.42, 1], centro: [4, 18, -10] },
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
  // Los puertos traseros de la placa con la torre en el escritorio, desde atrás (lo usan las capturas de prueba)
  puertos: { zona: 'PLACA_VIDEO', distancia: 38, desde: [0.25, 0.3, -1] },
};

/** Enfoque de cada paso (1 a 5 en la mesa, 6 a 11 en el chasis). */
export const ENFOQUE_DEL_PASO: Record<number, string> = {
  1: 'todo', 2: 'socket', 3: 'A2', 4: 'M2_1', 5: 'disipador',
  6: 'chasis', 7: 'chasis-placa', 8: 'chasis-fuente', 9: 'frontal', 10: 'gpu', 11: 'chasis',
  12: 'escritorio', 13: 'monitor', 14: 'monitor', 15: 'monitor',
};
