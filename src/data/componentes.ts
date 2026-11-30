// Catálogo de componentes: datos exactos de SIMULADOR_SPEC.md, sección 4.
// Precios consultados el 21 y 22 de noviembre de 2026 (lista de Speed Logic, salvo que se indique otra tienda).
// Regla: no se inventa ningún dato. Lo que el documento no dice queda sin valor (undefined) y la interfaz muestra
// "No especificado".

export type Bloque = 'A' | 'B' | 'C' | 'D';

export type IdDiseno =
  | 'cpu' | 'cooler' | 'board' | 'ram' | 'ssd' | 'gpu' | 'psu' | 'case'
  | 'monitor' | 'tablet' | 'combo' | 'ups' | 'backup' | 'windows';

export type IdPrueba = 'test-cpu-intel' | 'test-ram-ddr4' | 'test-cooler-alto' | 'test-psu-450';

export type IdComponente = IdDiseno | IdPrueba;

/** Qué hueco ocupa una pieza en el equipo (las piezas de prueba reemplazan a una del diseño). */
export type Rol = 'cpu' | 'cooler' | 'board' | 'ram' | 'ssd' | 'gpu' | 'psu' | 'case'
  | 'monitor' | 'tablet' | 'combo' | 'ups' | 'backup' | 'windows';

/** Datos técnicos que usan las reglas de compatibilidad (solo los que trae el documento). */
export interface DatosTecnicos {
  socket?: string;              // cpu y placa
  memoriaAdmitida?: string;     // placa
  formatoPlaca?: string;        // placa
  tipoMemoria?: string;         // ram
  modulos?: number;             // ram
  formatoSsd?: string;          // ssd
  interfazSsd?: string;         // ssd
  alturaMm?: number;            // disipador
  largoMm?: number;             // gpu y fuente
  consumoW?: number;            // gpu
  fuenteRecomendadaW?: number;  // gpu
  conectores8Pines?: number;    // gpu
  potenciaW?: number;           // fuente
  pptW?: number;                // cpu
  disipadorMaxMm?: number;      // chasis
  gpuMaxMm?: number;            // chasis
  fuenteMaxMm?: number;         // chasis
  formatosAdmitidos?: string[]; // chasis
}

export interface Componente {
  id: IdComponente;
  rol: Rol;
  bloque?: Bloque;              // las piezas de prueba no tienen bloque ni precio
  componente: string;
  referencia: string;
  especificaciones: string;
  precio?: number;
  tienda?: string;
  otraCotizacion?: string;
  justificacion?: string;
  prueba?: boolean;
  motivoPrueba?: string;
  tecnico: DatosTecnicos;
}

export const NO_ESPECIFICADO = 'No especificado';

export const FECHA_PRECIOS = 'Precios consultados el 21 y 22 de noviembre de 2026 (lista de Speed Logic, salvo que se indique otra tienda).';

export const COMPONENTES: Componente[] = [
  // --- 4.1 Torre (bloque A) ---
  {
    id: 'cpu', rol: 'cpu', bloque: 'A', componente: 'Procesador', referencia: 'AMD Ryzen 5 9600X',
    especificaciones: '6 núcleos / 12 hilos, Zen 5, 3,9–5,4 GHz, 32 MB de L3 (+ 6 MB de L2), TDP 65 W, PPT 88 W, socket AM5, soporte oficial DDR5-5600, 28 líneas PCIe 5.0 (4 reservadas al chipset), gráficos integrados Radeon, no incluye disipador',
    precio: 1079000, tienda: 'Speed Logic', otraCotizacion: '$1.235.000 en Falabella (vendedor Tauret)',
    justificacion: 'Photoshop e Illustrator dependen más de la velocidad por núcleo que de la cantidad de núcleos; a 5,4 GHz el 9600X está en la gama alta de rendimiento por núcleo y cumple el requisito de AVX2/SSE 4.2 de Photoshop 28.x. El Ryzen 7 9700X costaba $370.000 más y su ventaja se nota sobre todo en video y render por CPU. AMD anunció soporte del socket AM5 hasta 2029, y la generación Zen 6 será compatible: se puede cambiar solo el procesador en el futuro. El TDP (65 W) es la referencia térmica; el PPT (88 W) es el límite real de potencia y es el que se usa para calcular la fuente.',
    tecnico: { socket: 'AM5', pptW: 88 },
  },
  {
    id: 'cooler', rol: 'cooler', bloque: 'A', componente: 'Disipador', referencia: 'Arctic Freezer 36',
    especificaciones: 'Torre, 4 heatpipes de 6 mm de contacto directo, 2 ventiladores P12 de 120 mm en push-pull (200–1.800 rpm), 159 mm de alto, compatible AM5, incluye pasta MX-6',
    precio: 142000, tienda: 'Speed Logic', otraCotizacion: 'Freezer 36-S (un ventilador): $109.000',
    justificacion: 'El 9600X no trae disipador. Para un procesador de 88 W máximo, el Freezer 36 está sobredimensionado a propósito: gira lento y es silencioso en jornadas largas.',
    tecnico: { alturaMm: 159, socket: 'AM5' },
  },
  {
    id: 'board', rol: 'board', bloque: 'A', componente: 'Placa base', referencia: 'ASUS Prime B850M-A WiFi',
    especificaciones: 'Socket AM5, chipset B850, micro-ATX, 4 ranuras DDR5, ranura PCIe 5.0 ×16 reforzada, 3 ranuras M.2 (M.2_1 PCIe 5.0 ×4; M.2_2 y M.2_3 PCIe 4.0 ×4), Wi-Fi 6E, Bluetooth, LAN 2,5 Gb, USB-C frontal 5 Gbps, BIOS FlashBack, protector de puertos preinstalado',
    precio: 729000, tienda: 'Speed Logic', otraCotizacion: 'MSI B850M Gaming Plus WiFi 6E: $765.000',
    justificacion: 'Trae Wi-Fi 6E y Bluetooth (sirve para la tableta y los periféricos), PCIe 5.0 para la GPU y para un SSD, y dos ranuras M.2 libres para crecer. Una placa X870 no aportaría nada útil a este perfil y costaría más.',
    tecnico: { socket: 'AM5', memoriaAdmitida: 'DDR5', formatoPlaca: 'micro-ATX' },
  },
  {
    id: 'ram', rol: 'ram', bloque: 'A', componente: 'Memoria RAM', referencia: 'KLEVV Urbane V RGB 32 GB (2 × 16 GB)',
    especificaciones: 'DDR5-6000, perfiles EXPO/XMP, CL30 (30-36-36-76 a 1,35 V), doble canal',
    precio: 2075000, tienda: 'Speed Logic', otraCotizacion: 'Corsair Vengeance 2 × 16 GB: $2.159.000',
    justificacion: 'Illustrator recomienda 16 GB por sí solo, Premiere pide 32 GB para 4K, y el diseñador trabaja con varias aplicaciones abiertas. Dos módulos = doble canal. Velocidad: la oficial del 9600X es DDR5-5600; los 6.000 MT/s se activan con EXPO. Hasta DDR5-6000 el controlador de memoria (UCLK) y la RAM (MCLK) trabajan 1:1; por encima, Zen 5 pasa por defecto a 1:2 y aumenta la latencia. Por eso DDR5-6000 es el punto de equilibrio. Ancho de banda: 6.000 MT/s × 8 bytes × 2 canales = 96.000 MB/s. Latencia CAS: 30 × 2.000 ÷ 6.000 = 10 ns. Para ampliar, conviene un kit de 2 × 32 GB y no llenar las cuatro ranuras.',
    tecnico: { tipoMemoria: 'DDR5', modulos: 2 },
  },
  {
    id: 'ssd', rol: 'ssd', bloque: 'A', componente: 'Almacenamiento', referencia: 'Kingston NV3 1 TB',
    especificaciones: 'M.2 2280, PCIe 4.0 ×4 NVMe, lectura 6.000 MB/s, escritura 4.000 MB/s, 320 TBW',
    precio: 619000, tienda: 'Speed Logic', otraCotizacion: 'Samsung 990 1 TB: $949.000',
    justificacion: 'Un SSD SATA queda limitado a unos 600 MB/s (6.000 Mb/s × 0,8 ÷ 8 = 600 MB/s por la codificación 8b/10b); el NV3 lee hasta 6.000 MB/s, unas 10 veces más (6.000 ÷ 600 = 10). Se eligió 1 TB porque los 2 TB costaban $540.000 más; los semestres terminados se archivan en el disco externo.',
    tecnico: { formatoSsd: 'M.2 2280', interfazSsd: 'NVMe' },
  },
  {
    id: 'gpu', rol: 'gpu', bloque: 'A', componente: 'Tarjeta gráfica', referencia: 'MSI GeForce RTX 5060 8G Shadow 2X OC',
    especificaciones: '3.840 núcleos CUDA, 8 GB GDDR7, bus de 128 bits, 28 Gbps, 448 GB/s, interfaz PCIe 5.0 ×16 (usa ×8), boost 2.527 MHz, NVENC 9.ª gen., NVDEC 6.ª gen., AV1, 145 W, fuente recomendada 550 W, 1 conector de 8 pines, salidas 3 × DisplayPort 2.1b + 1 × HDMI 2.1b, 197 × 120 × 40 mm',
    precio: 2199000, tienda: 'Speed Logic', otraCotizacion: 'Gigabyte RTX 5060 Windforce MAX OC: $2.229.000',
    justificacion: 'Photoshop, Illustrator y Premiere usan la GPU para aceleración y exportación. Adobe recomienda 4 GB de memoria de GPU para Illustrator y 8 GB para Premiere. NVIDIA por CUDA, controladores Studio, render de Blender y el codificador NVENC. Ancho de banda: 28 Gbps × 128 bits ÷ 8 = 448 GB/s. Usa 8 líneas PCIe 5.0, que equivalen en ancho de banda a PCIe 4.0 ×16, así que no pierde rendimiento en la ranura ×16. La RTX 5060 Ti de 16 GB costaba $1.510.000 más (13,7 % del total): queda como mejora futura.',
    tecnico: { largoMm: 197, consumoW: 145, fuenteRecomendadaW: 550, conectores8Pines: 1 },
  },
  {
    id: 'psu', rol: 'psu', bloque: 'A', componente: 'Fuente de poder', referencia: 'Corsair CX650',
    especificaciones: '650 W, 80 PLUS Bronze (hasta 88 % de eficiencia), 125 mm de largo, garantía de 5 años',
    precio: 219000, tienda: 'Speed Logic', otraCotizacion: 'Antec G750W 80+ Gold: $335.000',
    justificacion: 'El sistema consume como máximo unos 293 W; con 650 W la fuente trabaja al 45 %, cerca de su mejor eficiencia, y queda margen para una GPU más exigente. Es la pieza que protege a todas las demás: marca reconocida y 5 años de garantía.',
    tecnico: { potenciaW: 650, largoMm: 125 },
  },
  {
    id: 'case', rol: 'case', bloque: 'A', componente: 'Chasis', referencia: 'Corsair FRAME 4000D RS',
    especificaciones: 'Media torre, admite ATX y micro-ATX, 3 ventiladores RS120 preinstalados, filtros de polvo frontal/lateral/inferior, disipador máx. 170 mm, GPU máx. 430 mm, fuente máx. 220 mm, 37 mm para cables, brazo antipandeo de GPU, USB-C frontal 20 Gbps (con esta placa funciona a 5 Gbps)',
    precio: 425000, tienda: 'Speed Logic',
    justificacion: 'Buen flujo de aire con 3 ventiladores incluidos, filtros de polvo y espacio de sobra para todas las piezas.',
    tecnico: { disipadorMaxMm: 170, gpuMaxMm: 430, fuenteMaxMm: 220, formatosAdmitidos: ['ATX', 'micro-ATX'] },
  },

  // --- 4.2 Periféricos (B), protección y respaldo (C), licencia (D) ---
  {
    id: 'monitor', rol: 'monitor', bloque: 'B', componente: 'Monitor', referencia: 'ASUS ProArt PA278QGV',
    especificaciones: '27", 2560 × 1440, IPS, 120 Hz, 100 % sRGB, 95 % DCI-P3, ΔE < 2, 10 bits, calibrado de fábrica (Calman Verified), altura ajustable 130 mm, pivote ±90°, entradas DisplayPort 1.4 y HDMI 2.1',
    precio: 1199000, tienda: 'Speed Logic', otraCotizacion: 'PA278QV (1.ª gen., 75 Hz): $1.189.000 en Falabella',
    justificacion: 'En diseño gráfico el monitor importa tanto como el procesador: ΔE < 2 y 95 % de DCI-P3 garantizan colores fieles. El pivote permite diagramar páginas en vertical.',
    tecnico: {},
  },
  {
    id: 'tablet', rol: 'tablet', bloque: 'B', componente: 'Tableta digitalizadora', referencia: 'Wacom One M (CTC6110WL)',
    especificaciones: 'Tamaño mediano, Bluetooth o USB, lápiz sin batería',
    precio: 579500, tienda: 'Capital Colombia', otraCotizacion: 'XP-Pen Deco Pro MW (Gen 2): $741.500',
    justificacion: 'La ilustración y el retoque se hacen con lápiz, no con mouse. Wacom es la referencia de la industria.',
    tecnico: {},
  },
  {
    id: 'combo', rol: 'combo', bloque: 'B', componente: 'Teclado y mouse', referencia: 'Logitech MK540',
    especificaciones: 'Combo inalámbrico de tamaño completo con teclado numérico',
    precio: 140000, tienda: 'Speed Logic',
    justificacion: 'El teclado numérico sirve para introducir medidas. Como la tableta hace el trabajo de precisión, no se justifica un mouse premium.',
    tecnico: {},
  },
  {
    id: 'ups', rol: 'ups', bloque: 'C', componente: 'UPS', referencia: 'Wattana ST-U-1200 Ultra',
    especificaciones: 'Interactiva, 1.200 VA / 600 W',
    precio: 285000, tienda: 'Speed Logic',
    justificacion: 'Da los minutos necesarios para guardar el trabajo y apagar ordenadamente ante un corte, y filtra variaciones de voltaje.',
    tecnico: {},
  },
  {
    id: 'backup', rol: 'backup', bloque: 'C', componente: 'Disco de respaldo', referencia: 'Toshiba Canvio Ready 4 TB',
    especificaciones: 'Disco externo de 2,5", USB 3.2 Gen 1 (5 Gbit/s)',
    precio: 729000, tienda: 'Speed Logic',
    justificacion: 'Cuatro veces la capacidad interna: copias automáticas y archivo de semestres. Con la nube institucional se cumple la regla 3-2-1.',
    tecnico: {},
  },
  {
    id: 'windows', rol: 'windows', bloque: 'D', componente: 'Sistema operativo', referencia: 'Windows 11 Pro 64 bits (DSP)',
    especificaciones: 'Licencia OEM permanente',
    precio: 599000, tienda: 'Speed Logic',
    justificacion: 'Photoshop 28.x recomienda Windows 11 24H2 o posterior.',
    tecnico: {},
  },

  // --- 4.4 Piezas de prueba (solo modo libre; sin precio) ---
  {
    id: 'test-cpu-intel', rol: 'cpu', componente: 'Procesador', referencia: 'Intel Core Ultra 5 245K',
    especificaciones: 'Socket LGA 1851', prueba: true, motivoPrueba: 'Socket LGA 1851 (la placa es AM5)',
    tecnico: { socket: 'LGA 1851' },
  },
  {
    id: 'test-ram-ddr4', rol: 'ram', componente: 'Memoria RAM', referencia: 'Kit DDR4 2 × 16 GB 3.200 MT/s (genérico)',
    especificaciones: 'DDR4, 2 × 16 GB, 3.200 MT/s', prueba: true, motivoPrueba: 'Tipo DDR4 (la placa solo admite DDR5)',
    tecnico: { tipoMemoria: 'DDR4', modulos: 2 },
  },
  {
    id: 'test-cooler-alto', rol: 'cooler', componente: 'Disipador', referencia: 'Disipador de torre genérico de 175 mm',
    especificaciones: 'Torre, 175 mm de alto', prueba: true, motivoPrueba: 'Altura 175 mm > 170 mm del chasis',
    tecnico: { alturaMm: 175 },
  },
  {
    id: 'test-psu-450', rol: 'psu', componente: 'Fuente de poder', referencia: 'Fuente genérica de 450 W',
    especificaciones: '450 W', prueba: true, motivoPrueba: '450 W < 550 W recomendados para la RTX 5060',
    tecnico: { potenciaW: 450 },
  },
];

export const PIEZA_DE_PRUEBA = 'Pieza de prueba — no forma parte del diseño';

const PORID = new Map(COMPONENTES.map((c) => [c.id, c]));

export function componente(id: IdComponente): Componente {
  const c = PORID.get(id);
  if (!c) throw new Error(`Componente desconocido: ${id}`);
  return c;
}

export const DISENO: IdDiseno[] = ['cpu', 'cooler', 'board', 'ram', 'ssd', 'gpu', 'psu', 'case',
  'monitor', 'tablet', 'combo', 'ups', 'backup', 'windows'];
export const PRUEBAS: IdPrueba[] = ['test-cpu-intel', 'test-ram-ddr4', 'test-cooler-alto', 'test-psu-450'];
