// Bloques del presupuesto y datos fijos de la sección 8 de SIMULADOR_SPEC.md.
import type { Bloque } from './componentes';

export const BLOQUES: { bloque: Bloque; concepto: string }[] = [
  { bloque: 'A', concepto: 'Torre' },
  { bloque: 'B', concepto: 'Periféricos (monitor, tableta, teclado y mouse)' },
  { bloque: 'C', concepto: 'Protección y respaldo (UPS y disco externo)' },
  { bloque: 'D', concepto: 'Licencia de Windows 11 Pro' },
];

/** Coherencia con el perfil (texto fijo del documento). */
export const MATRICULA_SEMESTRE = 20220000;
export const MATRICULA_DESCRIPCION = 'un semestre de matrícula de Diseño Industrial (Javeriana, 2026)';
export const SEMESTRES_CARRERA = 10;

/** Costo recurrente aparte: Adobe Creative Cloud Pro para estudiantes, primer año. */
export const ADOBE = {
  descripcion: 'Adobe Creative Cloud Pro para estudiantes, primer año',
  usdMes: 19.99,
  meses: 12,
  tasa: 3309.55,
  nota: 'solo si la universidad no da licencia institucional',
};
