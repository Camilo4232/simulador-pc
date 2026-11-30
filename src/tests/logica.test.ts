// Pruebas obligatorias (SIMULADOR_SPEC.md, sección 11).
import { describe, expect, it } from 'vitest';
import { totales, sumaDelBloque, sumaTotal, coherencia, costoAdobe } from '../logic/presupuesto';
import { calcularConsumo } from '../logic/consumo';
import { evaluar, MONTAJE_DISENO, todoCumple, type Montaje } from '../logic/compatibilidad';
import { formatoCOP, formatoDecimal, formatoPorcentaje } from '../logic/formato';
import { COMPONENTES } from '../data/componentes';
import { PASOS } from '../data/pasos';

const estadoDe = (m: Montaje, regla: number) => evaluar(m).find((r) => r.id === regla)?.estado;

describe('Presupuesto (sección 8)', () => {
  it('subtotales y totales exactos', () => {
    const t = totales();
    expect(t.A).toBe(7487000);
    expect(t.B).toBe(1918500);
    expect(t.C).toBe(1014000);
    expect(t.D).toBe(599000);
    expect(t.estacion).toBe(10004500);
    expect(t.total).toBe(11018500);
  });
  it('las sumas se muestran como en el documento', () => {
    expect(sumaDelBloque('A')).toBe('A: 1.079.000 + 142.000 + 729.000 + 2.075.000 + 619.000 + 2.199.000 + 219.000 + 425.000 = 7.487.000');
    expect(sumaDelBloque('B')).toBe('B: 1.199.000 + 579.500 + 140.000 = 1.918.500');
    expect(sumaDelBloque('C')).toBe('C: 285.000 + 729.000 = 1.014.000');
    expect(sumaTotal()).toBe('Total: 7.487.000 + 1.918.500 + 1.014.000 + 599.000 = 11.018.500');
  });
  it('coherencia con el perfil y Adobe', () => {
    const [a, b] = coherencia();
    expect(a).toContain('11.018.500 ÷ 20.220.000 = 0,545 → 54,5 %');
    expect(b).toBe('11.018.500 ÷ 10 = 1.101.850 pesos por semestre de carrera');
    expect(costoAdobe()).toBe(793895);
  });
  it('las piezas de prueba no tienen precio', () => {
    expect(COMPONENTES.filter((c) => c.prueba).every((c) => c.precio === undefined)).toBe(true);
  });
});

describe('Consumo (sección 7)', () => {
  it('293 W y carga 0,45', () => {
    const c = calcularConsumo();
    expect(c.totalW).toBe(293);
    expect(formatoDecimal(c.carga, 2)).toBe('0,45');
    expect(c.lineas[0]).toBe('88 W + 145 W + 60 W = 293 W de consumo máximo estimado');
    expect(c.lineas[1]).toBe('293 W ÷ 650 W = 0,45 → la fuente trabaja al 45 % de su capacidad');
  });
  it('con RTX 5060 Ti = 328 W', () => {
    const c = calcularConsumo({ mejoraGpu: true });
    expect(c.totalW).toBe(328);
    expect(c.fuenteSuficiente).toBe(true);
  });
  it('fuente de prueba de 450 W no alcanza', () => {
    expect(calcularConsumo({ fuente: 'test-psu-450' }).fuenteSuficiente).toBe(false);
  });
});

describe('Compatibilidad (sección 5)', () => {
  it('la configuración del diseño cumple las 10 reglas', () => {
    const r = evaluar(MONTAJE_DISENO);
    expect(r).toHaveLength(10);
    expect(r.every((x) => x.estado === 'cumple')).toBe(true);
    expect(todoCumple(MONTAJE_DISENO)).toBe(true);
  });
  it('cada pieza de prueba es incompatible en su regla', () => {
    expect(estadoDe({ ...MONTAJE_DISENO, cpu: 'test-cpu-intel' }, 1)).toBe('incompatible');
    expect(estadoDe({ ...MONTAJE_DISENO, ram: { id: 'test-ram-ddr4', ranuras: ['A2', 'B2'] } }, 2)).toBe('incompatible');
    expect(estadoDe({ ...MONTAJE_DISENO, cooler: 'test-cooler-alto' }, 5)).toBe('incompatible');
    expect(estadoDe({ ...MONTAJE_DISENO, psu: 'test-psu-450' }, 9)).toBe('incompatible');
  });
  it('advertencias: RAM en A1/B1, SSD en M.2_2, GPU abajo, monitor a la placa, cuatro módulos', () => {
    expect(estadoDe({ ...MONTAJE_DISENO, ram: { id: 'ram', ranuras: ['A1', 'B1'] } }, 2)).toBe('advertencia');
    expect(estadoDe({ ...MONTAJE_DISENO, ram: { id: 'ram', ranuras: ['A1', 'A2', 'B1', 'B2'] } }, 2)).toBe('advertencia');
    expect(estadoDe({ ...MONTAJE_DISENO, ssd: { id: 'ssd', ranura: 'M2_2' } }, 3)).toBe('advertencia');
    expect(estadoDe({ ...MONTAJE_DISENO, gpu: { id: 'gpu', ranura: 'inferior' } }, 4)).toBe('advertencia');
    expect(estadoDe({ ...MONTAJE_DISENO, monitor: { id: 'monitor', salida: 'placa' } }, 10)).toBe('advertencia');
  });
  it('sin piezas, todo pendiente', () => {
    expect(evaluar({}).every((x) => x.estado === 'pendiente')).toBe(true);
  });
});

describe('Formato colombiano (sección 3)', () => {
  it('pesos y decimales', () => {
    expect(formatoCOP(1079000)).toBe('$1.079.000');
    expect(formatoCOP(579500)).toBe('$579.500');
    expect(formatoDecimal(0.45)).toBe('0,45');
    expect(formatoPorcentaje(0.545, 1)).toBe('54,5 %');
    expect(formatoDecimal(3309.55)).toBe('3.309,55');
  });
});

describe('Pasos (sección 6)', () => {
  it('son 15, numerados en orden', () => {
    expect(PASOS.map((p) => p.numero)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  });
});
