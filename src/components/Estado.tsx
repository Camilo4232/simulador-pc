import type { Estado } from '../logic/compatibilidad';

const TEXTO: Record<Estado, string> = {
  cumple: 'Cumple',
  advertencia: 'Advertencia',
  incompatible: 'Incompatible',
  pendiente: 'Pendiente',
};

const SIMBOLO: Record<Estado, string> = {
  cumple: '✓',
  advertencia: '!',
  incompatible: '✕',
  pendiente: '…',
};

/** Etiqueta de estado: color y además símbolo y texto (no depende solo del color). */
export function EtiquetaEstado({ estado }: { estado: Estado }) {
  return (
    <span className={`estado estado-${estado}`}>
      <span aria-hidden="true">{SIMBOLO[estado]}</span> {TEXTO[estado]}
    </span>
  );
}
