// Consumo eléctrico (SIMULADOR_SPEC.md, sección 7).
import { componente, type IdComponente } from '../data/componentes';
import { MEJORA_GPU, RESERVA_W } from '../data/consumo';
import { formatoDecimal, formatoPorcentaje } from './formato';

export interface Consumo {
  cpuW: number;
  gpuW: number;
  reservaW: number;
  totalW: number;
  fuenteW: number;
  /** totalW ÷ fuenteW */
  carga: number;
  gpuRecomendadaW: number;
  /** La fuente alcanza lo que recomienda el fabricante de la GPU. */
  fuenteSuficiente: boolean;
  lineas: string[];
}

export interface OpcionesConsumo {
  /** Interruptor "Simular mejora a RTX 5060 Ti (180 W)". */
  mejoraGpu?: boolean;
  /** Fuente instalada (por defecto la del diseño; 'test-psu-450' para la pieza de prueba). */
  fuente?: IdComponente;
}

export function calcularConsumo(op: OpcionesConsumo = {}): Consumo {
  const cpuW = componente('cpu').tecnico.pptW ?? 0;
  const gpu = componente('gpu').tecnico;
  const gpuW = op.mejoraGpu ? MEJORA_GPU.consumoW : gpu.consumoW ?? 0;
  const gpuRecomendadaW = op.mejoraGpu ? MEJORA_GPU.fuenteRecomendadaW : gpu.fuenteRecomendadaW ?? 0;
  const fuenteW = componente(op.fuente ?? 'psu').tecnico.potenciaW ?? 0;
  const totalW = cpuW + gpuW + RESERVA_W;
  const carga = totalW / fuenteW;
  const fuenteSuficiente = fuenteW >= gpuRecomendadaW;
  const lineas = [
    `${cpuW} W + ${gpuW} W + ${RESERVA_W} W = ${totalW} W de consumo máximo estimado`,
    `${totalW} W ÷ ${fuenteW} W = ${formatoDecimal(carga, 2)} → la fuente trabaja al ${formatoPorcentaje(carga, 0)} de su capacidad`,
  ];
  if (op.mejoraGpu) {
    lineas.push(`Con la ${MEJORA_GPU.nombre}: ${totalW} W, dentro de los ${fuenteW} W de la fuente; la fuente de ${fuenteW} W está ${fuenteSuficiente ? 'por encima' : 'por debajo'} de los ${gpuRecomendadaW} W recomendados para esa tarjeta.`);
  }
  if (!fuenteSuficiente) {
    lineas.push(`${fuenteW} W < ${gpuRecomendadaW} W recomendados por el fabricante de la tarjeta gráfica.`);
  }
  return { cpuW, gpuW, reservaW: RESERVA_W, totalW, fuenteW, carga, gpuRecomendadaW, fuenteSuficiente, lineas };
}
