// Presupuesto (SIMULADOR_SPEC.md, sección 8). Las sumas se calculan del catálogo; no se escriben fijas.
import { COMPONENTES, type Bloque, type Componente } from '../data/componentes';
import { ADOBE, MATRICULA_DESCRIPCION, MATRICULA_SEMESTRE, SEMESTRES_CARRERA } from '../data/presupuesto';
import { formatoDecimal, formatoNumero, formatoPorcentaje } from './formato';

export function piezasDelBloque(bloque: Bloque): Componente[] {
  return COMPONENTES.filter((c) => !c.prueba && c.bloque === bloque);
}

export function subtotal(bloque: Bloque): number {
  return piezasDelBloque(bloque).reduce((s, c) => s + (c.precio ?? 0), 0);
}

export interface Totales {
  A: number;
  B: number;
  C: number;
  D: number;
  /** A + B + D: estación lista para trabajar. */
  estacion: number;
  /** A + B + C + D: inversión total recomendada. */
  total: number;
}

export function totales(): Totales {
  const A = subtotal('A');
  const B = subtotal('B');
  const C = subtotal('C');
  const D = subtotal('D');
  return { A, B, C, D, estacion: A + B + D, total: A + B + C + D };
}

/** "A: 1.079.000 + 142.000 + ... = 7.487.000" */
export function sumaDelBloque(bloque: Bloque): string {
  const piezas = piezasDelBloque(bloque);
  const sumandos = piezas.map((c) => formatoNumero(c.precio ?? 0)).join(' + ');
  return `${bloque}: ${sumandos} = ${formatoNumero(subtotal(bloque))}`;
}

/** "Total: 7.487.000 + 1.918.500 + 1.014.000 + 599.000 = 11.018.500" */
export function sumaTotal(): string {
  const t = totales();
  return `Total: ${[t.A, t.B, t.C, t.D].map((v) => formatoNumero(v)).join(' + ')} = ${formatoNumero(t.total)}`;
}

export function coherencia(): string[] {
  const t = totales();
  const fraccion = t.total / MATRICULA_SEMESTRE;
  return [
    `${formatoNumero(t.total)} ÷ ${formatoNumero(MATRICULA_SEMESTRE)} = ${formatoDecimal(fraccion, 3)} → ${formatoPorcentaje(fraccion, 1)} de ${MATRICULA_DESCRIPCION}`,
    `${formatoNumero(t.total)} ÷ ${SEMESTRES_CARRERA} = ${formatoNumero(t.total / SEMESTRES_CARRERA)} pesos por semestre de carrera`,
  ];
}

export function costoAdobe(): number {
  return Math.round(ADOBE.usdMes * ADOBE.meses * ADOBE.tasa);
}

/** "$793.895 (19,99 × 12 × 3.309,55)" */
export function calculoAdobe(): string {
  return `${formatoDecimal(ADOBE.usdMes, 2)} × ${ADOBE.meses} × ${formatoDecimal(ADOBE.tasa, 2)} = ${formatoNumero(costoAdobe())}`;
}
