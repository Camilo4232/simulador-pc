// Los 15 pasos del armado guiado (SIMULADOR_SPEC.md, sección 6).

export type Escena = 'mesa' | 'chasis' | 'escritorio' | 'encendido';

export interface Paso {
  numero: number;
  titulo: string;
  escena: Escena;
  /** Acción del usuario en el simulador. */
  instruccion: string;
  /** Explicación técnica. */
  explicacion: string;
  /** Error común (lo que no se debe hacer). */
  errorComun?: string;
}

export const PASOS: Paso[] = [
  {
    numero: 1, titulo: 'Preparar la placa fuera del chasis', escena: 'mesa',
    instruccion: 'Colocar la placa sobre su caja.',
    explicacion: 'La placa se arma fuera del chasis, sobre su caja. Usar pulsera antiestática o tocar metal sin pintura del chasis.',
    errorComun: 'Nunca sobre la bolsa antiestática: por fuera es conductora.',
  },
  {
    numero: 2, titulo: 'Instalar el procesador', escena: 'mesa',
    instruccion: 'Levantar la palanca (clic), arrastrar la CPU al socket, alinear el triángulo dorado (rotar si hace falta) y bajar la palanca.',
    explicacion: 'En AM5 los pines están en el socket; no tocarlos.',
    errorComun: 'Si no se alinea el triángulo, el simulador no deja soltarlo.',
  },
  {
    numero: 3, titulo: 'Instalar la memoria', escena: 'mesa',
    instruccion: 'Arrastrar los dos módulos a A2 y B2.',
    explicacion: 'Doble canal.',
    errorComun: 'Con dos módulos, el manual indica las ranuras A2 y B2 (advertencia si van en A1/B1).',
  },
  {
    numero: 4, titulo: 'Instalar el SSD', escena: 'mesa',
    instruccion: 'Retirar el disipador de M.2_1, quitar el plástico de la almohadilla, insertar el SSD en ángulo y fijarlo.',
    explicacion: 'Ranura PCIe 5.0 conectada al procesador.',
  },
  {
    numero: 5, titulo: 'Montar el disipador', escena: 'mesa',
    instruccion: 'Retirar los soportes de plástico de AM5 (conservar la placa trasera metálica), instalar los soportes del Freezer 36, aplicar pasta (gota del tamaño de un grano de arroz), asentar el disipador y conectar a CPU_FAN.',
    explicacion: 'El disipador se conecta al conector CPU_FAN de la placa.',
    errorComun: 'Si no se conecta a CPU_FAN, el paso no se completa: la placa avisaría error de ventilador.',
  },
  {
    numero: 6, titulo: 'Preparar el chasis', escena: 'chasis',
    instruccion: 'Retirar los paneles y verificar los separadores para micro-ATX.',
    explicacion: 'Pasar desde ahora los cables del panel frontal por detrás de la bandeja.',
  },
  {
    numero: 7, titulo: 'Montar la placa', escena: 'chasis',
    instruccion: 'Arrastrar la placa (con CPU, RAM, SSD y disipador) al chasis.',
    explicacion: 'Los puertos traseros calzan con el protector preinstalado.',
  },
  {
    numero: 8, titulo: 'Instalar la fuente', escena: 'chasis',
    instruccion: 'Arrastrar la fuente a la parte inferior (ventilador hacia abajo) y conectar: 24 pines → placa, 8 pines EPS → CPU.',
    explicacion: 'Mini-tarea de cables: hacer clic en el conector de la fuente y luego en el de la placa.',
  },
  {
    numero: 9, titulo: 'Conectar el panel frontal', escena: 'chasis',
    instruccion: 'Conectar botón de encendido/LED, USB 3, USB-C, audio HD y los 3 ventiladores a CHA_FAN.',
    explicacion: 'El USB-C frontal del chasis es de 20 Gbps, pero con esta placa funciona a 5 Gbps.',
  },
  {
    numero: 10, titulo: 'Instalar la tarjeta gráfica', escena: 'chasis',
    instruccion: 'Retirar las tapas de los slots, insertar la GPU en la ranura PCIe ×16 superior, atornillar, conectar el cable PCIe de 8 pines y ajustar el brazo antipandeo.',
    explicacion: 'La ranura superior es PCIe 5.0 ×16.',
    errorComun: 'Si se elige la ranura inferior → advertencia. Si falta el cable de 8 pines, no se completa.',
  },
  {
    numero: 11, titulo: 'Organizar cables y cerrar', escena: 'chasis',
    instruccion: 'Botón "organizar cables" y "cerrar paneles".',
    explicacion: 'Revisar que ningún cable toque las aspas de los ventiladores.',
  },
  {
    numero: 12, titulo: 'Conectar periféricos y primer encendido', escena: 'escritorio',
    instruccion: 'Monitor → DisplayPort de la GPU, tableta, combo y torre a la UPS. Luego el botón de encendido.',
    explicacion: 'El primer arranque con DDR5 puede tardar unos minutos por el entrenamiento de memoria: no se debe apagar.',
  },
  {
    numero: 13, titulo: 'BIOS', escena: 'encendido',
    instruccion: 'Ver la pantalla de BIOS simulada, activar EXPO y guardar.',
    explicacion: 'Con EXPO la memoria pasa del perfil JEDEC por defecto a DDR5-6000, con relación UCLK:MCLK 1:1.',
  },
  {
    numero: 14, titulo: 'Instalar Windows y controladores', escena: 'encendido',
    instruccion: 'Revisar el checklist.',
    explicacion: 'Memoria USB con la herramienta oficial de Microsoft, chipset AMD, NVIDIA Studio Driver, Wi-Fi/Bluetooth/LAN de ASUS, Wacom.',
  },
  {
    numero: 15, titulo: 'Configurar el monitor y probar', escena: 'encendido',
    instruccion: 'Revisar el checklist.',
    explicacion: 'DisplayPort a 120 Hz, modo sRGB para web y pantalla, prueba de color en pantalla para impresos, HDR desactivado; HWiNFO + Cinebench u OCCT; CrystalDiskMark; Historial de archivos al disco externo.',
  },
];

export const CHECKLIST_WINDOWS = [
  'Memoria USB de instalación con la herramienta oficial de Microsoft',
  'Controlador del chipset AMD',
  'NVIDIA Studio Driver',
  'Wi-Fi, Bluetooth y LAN de ASUS',
  'Controlador de la tableta Wacom',
];

export const CHECKLIST_MONITOR = [
  'Monitor por DisplayPort a 120 Hz',
  'Modo sRGB para web y pantalla',
  'Prueba de color en pantalla para impresos',
  'HDR desactivado',
  'HWiNFO + Cinebench u OCCT',
  'CrystalDiskMark',
  'Historial de archivos al disco externo',
];
