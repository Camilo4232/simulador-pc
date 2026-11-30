// Formato numérico colombiano (SIMULADOR_SPEC.md, sección 3): punto para miles y coma para decimales.
// useGrouping 'always': en español, Intl no agrupa los números de cuatro cifras ("3200") si no se le pide.

export function formatoNumero(valor: number, decimales = 0): string {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
    useGrouping: 'always',
  }).format(valor);
}

/** Pesos colombianos: "$1.079.000" (signo pegado, sin decimales). */
export function formatoCOP(valor: number): string {
  return '$' + formatoNumero(valor, 0);
}

/** Decimal con coma: formatoDecimal(0.45) = "0,45". */
export function formatoDecimal(valor: number, decimales = 2): string {
  return formatoNumero(valor, decimales);
}

/** Porcentaje con espacio antes del signo: formatoPorcentaje(0.545, 1) = "54,5 %". */
export function formatoPorcentaje(fraccion: number, decimales = 0): string {
  return formatoNumero(fraccion * 100, decimales) + ' %';
}
