// Reglas de compatibilidad (SIMULADOR_SPEC.md, sección 5). Cada regla devuelve su estado según lo instalado.
import { componente, NO_ESPECIFICADO, type IdComponente } from '../data/componentes';

export type Estado = 'cumple' | 'advertencia' | 'incompatible' | 'pendiente';

export type RanuraRam = 'A1' | 'A2' | 'B1' | 'B2';
export type RanuraM2 = 'M2_1' | 'M2_2' | 'M2_3';
export type RanuraPcie = 'superior' | 'inferior';
export type SalidaVideo = 'gpu' | 'placa';

/** Lo instalado y dónde. Cada campo vacío = esa pieza aún no está. */
export interface Montaje {
  cpu?: IdComponente;
  cooler?: IdComponente;
  board?: IdComponente;
  ram?: { id: IdComponente; ranuras: RanuraRam[] };
  ssd?: { id: IdComponente; ranura: RanuraM2 };
  gpu?: { id: IdComponente; ranura: RanuraPcie };
  psu?: IdComponente;
  case?: IdComponente;
  monitor?: { id: IdComponente; salida: SalidaVideo };
}

export interface ResultadoRegla {
  id: number;
  nombre: string;
  requisito: string;
  valor: string;
  estado: Estado;
  explicacion: string;
}

/** La configuración del diseño completa (sección 6: RAM en A2/B2, SSD en M.2_1, GPU arriba, monitor a la GPU). */
export const MONTAJE_DISENO: Montaje = {
  cpu: 'cpu', cooler: 'cooler', board: 'board',
  ram: { id: 'ram', ranuras: ['A2', 'B2'] },
  ssd: { id: 'ssd', ranura: 'M2_1' },
  gpu: { id: 'gpu', ranura: 'superior' },
  psu: 'psu', case: 'case',
  monitor: { id: 'monitor', salida: 'gpu' },
};

const NOMBRE_M2: Record<RanuraM2, string> = { M2_1: 'M.2_1', M2_2: 'M.2_2', M2_3: 'M.2_3' };

function pendiente(id: number, nombre: string, requisito: string, faltan: string): ResultadoRegla {
  return { id, nombre, requisito, valor: '—', estado: 'pendiente', explicacion: `Falta instalar: ${faltan}.` };
}

function mm(v: number | undefined): string {
  return v === undefined ? NO_ESPECIFICADO : `${v} mm`;
}

export function evaluar(m: Montaje): ResultadoRegla[] {
  const r: ResultadoRegla[] = [];
  const t = (id?: IdComponente) => (id ? componente(id).tecnico : undefined);
  const ref = (id: IdComponente) => componente(id).referencia;

  // 1. Socket CPU – placa
  {
    const n = 'Socket CPU – placa', q = 'socket CPU = socket placa';
    if (!m.cpu || !m.board) r.push(pendiente(1, n, q, 'procesador y placa'));
    else {
      const a = t(m.cpu)?.socket ?? NO_ESPECIFICADO, b = t(m.board)?.socket ?? NO_ESPECIFICADO;
      const ok = a === b;
      r.push({ id: 1, nombre: n, requisito: q, valor: `${a} ${ok ? '=' : '≠'} ${b}`, estado: ok ? 'cumple' : 'incompatible',
        explicacion: ok ? `El ${ref(m.cpu)} usa socket ${a}, el mismo de la placa.`
          : `El ${ref(m.cpu)} usa socket ${a} y la placa es ${b}: no encaja físicamente.` });
    }
  }

  // 2. Memoria – placa (con las advertencias de ranuras)
  {
    const n = 'Memoria – placa', q = 'tipo RAM = tipo admitido por la placa';
    if (!m.ram || !m.board) r.push(pendiente(2, n, q, 'memoria y placa'));
    else {
      const a = t(m.ram.id)?.tipoMemoria ?? NO_ESPECIFICADO, b = t(m.board)?.memoriaAdmitida ?? NO_ESPECIFICADO;
      const ok = a === b;
      let estado: Estado = ok ? 'cumple' : 'incompatible';
      let explicacion = ok ? `Memoria ${a} en una placa ${b}, en ${m.ram.ranuras.join(' y ')} (doble canal).`
        : `La placa solo admite ${b}; un módulo ${a} tiene la muesca en otro lugar y no entra.`;
      if (ok && m.ram.ranuras.length >= 4) {
        estado = 'advertencia';
        explicacion = 'Con cuatro módulos DDR5 la memoria suele bajar de velocidad.';
      } else if (ok && m.ram.ranuras.length === 2 && !(m.ram.ranuras.includes('A2') && m.ram.ranuras.includes('B2'))) {
        estado = 'advertencia';
        explicacion = 'Con dos módulos, el manual indica las ranuras A2 y B2.';
      }
      r.push({ id: 2, nombre: n, requisito: q, valor: `${a} ${ok ? '=' : '≠'} ${b}`, estado, explicacion });
    }
  }

  // 3. SSD – ranura M.2
  {
    const n = 'SSD – ranura M.2', q = 'formato M.2 2280 NVMe';
    if (!m.ssd || !m.board) r.push(pendiente(3, n, q, 'SSD y placa'));
    else {
      const s = t(m.ssd.id);
      const ok = s?.formatoSsd === 'M.2 2280' && s?.interfazSsd === 'NVMe';
      const valor = `NV3 PCIe 4.0 en ${NOMBRE_M2[m.ssd.ranura]}${m.ssd.ranura === 'M2_1' ? ' PCIe 5.0 (compatible hacia atrás)' : ' PCIe 4.0'}`;
      let estado: Estado = ok ? 'cumple' : 'incompatible';
      let explicacion = ok ? 'Un SSD PCIe 4.0 funciona en una ranura PCIe 5.0: el estándar es compatible hacia atrás.'
        : 'El SSD no es M.2 2280 NVMe.';
      if (ok && m.ssd.ranura !== 'M2_1') {
        estado = 'advertencia';
        explicacion = 'Funciona, pero el diseño usa la M.2_1 (PCIe 5.0, conectada al procesador).';
      }
      r.push({ id: 3, nombre: n, requisito: q, valor, estado, explicacion });
    }
  }

  // 4. GPU – ranura
  {
    const n = 'GPU – ranura', q = 'PCIe ×16';
    if (!m.gpu || !m.board) r.push(pendiente(4, n, q, 'tarjeta gráfica y placa'));
    else {
      const sup = m.gpu.ranura === 'superior';
      r.push({ id: 4, nombre: n, requisito: q,
        valor: sup ? 'RTX 5060 (PCIe 5.0, usa ×8) en ranura PCIe 5.0 ×16' : 'RTX 5060 en la ranura PCIe inferior',
        estado: sup ? 'cumple' : 'advertencia',
        explicacion: sup ? 'Usa 8 líneas PCIe 5.0, que equivalen en ancho de banda a PCIe 4.0 ×16: no pierde rendimiento en la ranura ×16.'
          : 'Usa la ranura superior PCIe 5.0 ×16.' });
    }
  }

  // 5. Altura del disipador
  {
    const n = 'Altura del disipador', q = '≤ 170 mm';
    if (!m.cooler || !m.case) r.push(pendiente(5, n, q, 'disipador y chasis'));
    else {
      const a = t(m.cooler)?.alturaMm, max = t(m.case)?.disipadorMaxMm;
      r.push(compararMax(5, n, `≤ ${mm(max)}`, a, max, 'El disipador', 'de alto'));
    }
  }

  // 6. Largo de la GPU
  {
    const n = 'Largo de la GPU', q = '≤ 430 mm';
    if (!m.gpu || !m.case) r.push(pendiente(6, n, q, 'tarjeta gráfica y chasis'));
    else {
      const a = t(m.gpu.id)?.largoMm, max = t(m.case)?.gpuMaxMm;
      r.push(compararMax(6, n, `≤ ${mm(max)}`, a, max, 'La tarjeta gráfica', 'de largo'));
    }
  }

  // 7. Formato de la placa
  {
    const n = 'Formato de la placa', q = 'el chasis admite micro-ATX';
    if (!m.board || !m.case) r.push(pendiente(7, n, q, 'placa y chasis'));
    else {
      const f = t(m.board)?.formatoPlaca ?? NO_ESPECIFICADO, adm = t(m.case)?.formatosAdmitidos ?? [];
      const ok = adm.includes(f);
      r.push({ id: 7, nombre: n, requisito: q, valor: f, estado: ok ? 'cumple' : 'incompatible',
        explicacion: ok ? `El chasis admite ${adm.join(' y ')}.` : `El chasis no admite ${f}.` });
    }
  }

  // 8. Largo de la fuente
  {
    const n = 'Largo de la fuente', q = '≤ 220 mm';
    if (!m.psu || !m.case) r.push(pendiente(8, n, q, 'fuente y chasis'));
    else {
      const a = t(m.psu)?.largoMm, max = t(m.case)?.fuenteMaxMm;
      r.push(compararMax(8, n, `≤ ${mm(max)}`, a, max, 'La fuente', 'de largo'));
    }
  }

  // 9. Potencia de la fuente
  {
    const n = 'Potencia de la fuente', q = '≥ 550 W (recomendado por el fabricante de la GPU)';
    if (!m.psu || !m.gpu) r.push(pendiente(9, n, q, 'fuente y tarjeta gráfica'));
    else {
      const w = t(m.psu)?.potenciaW, rec = t(m.gpu.id)?.fuenteRecomendadaW;
      if (w === undefined || rec === undefined) {
        r.push({ id: 9, nombre: n, requisito: q, valor: NO_ESPECIFICADO, estado: 'advertencia', explicacion: 'Dato no especificado.' });
      } else {
        const ok = w >= rec;
        r.push({ id: 9, nombre: n, requisito: q, valor: `${w} W`, estado: ok ? 'cumple' : 'incompatible',
          explicacion: ok ? `${w} W ≥ ${rec} W recomendados para la tarjeta gráfica.`
            : `${w} W < ${rec} W recomendados para la tarjeta gráfica.` });
      }
    }
  }

  // 10. Monitor – GPU
  {
    const n = 'Monitor – GPU', q = 'conectado a una salida de la GPU (DisplayPort o HDMI)';
    if (!m.monitor || !m.gpu) r.push(pendiente(10, n, q, 'monitor y tarjeta gráfica'));
    else {
      const gpu = m.monitor.salida === 'gpu';
      r.push({ id: 10, nombre: n, requisito: q,
        valor: gpu ? 'DisplayPort de la GPU → DisplayPort 1.4 del monitor' : 'Salida de video de la placa → monitor',
        estado: gpu ? 'cumple' : 'advertencia',
        explicacion: gpu ? 'La imagen sale de la RTX 5060.'
          : 'Se usarían los gráficos integrados del procesador; la RTX 5060 no trabajaría.' });
    }
  }

  return r;
}

function compararMax(id: number, nombre: string, requisito: string, valor: number | undefined, max: number | undefined,
  sujeto: string, medida: string): ResultadoRegla {
  if (valor === undefined || max === undefined) {
    return { id, nombre, requisito, valor: mm(valor), estado: 'advertencia', explicacion: 'Dato no especificado en el documento.' };
  }
  const ok = valor <= max;
  return { id, nombre, requisito, valor: `${valor} mm`, estado: ok ? 'cumple' : 'incompatible',
    explicacion: ok ? `${sujeto} mide ${valor} mm ${medida}; el chasis admite hasta ${max} mm.`
      : `${valor} mm > ${max} mm: ${sujeto.toLowerCase()} no cabe en el chasis.` };
}

/** Todas las reglas cumplen (requisito para el encendido, sección 9). */
export function todoCumple(m: Montaje): boolean {
  return evaluar(m).every((x) => x.estado === 'cumple');
}
