// Pruebas del simulador de armado (sección 6) y de "Completar automáticamente".
import { describe, expect, it } from 'vitest';
import {
  estadoInicial, reducir, siguienteAccionAutomatica, pasoCompleto, pasosCompletos, montajeDe, modulosPuestos, TAREAS,
  type Accion, type ArmadoEstado,
} from '../logic/armado';
import { evaluar } from '../logic/compatibilidad';

function aplicar(e: ArmadoEstado, ...acciones: Accion[]): ArmadoEstado {
  return acciones.reduce(reducir, e);
}

/** Avanza en modo guiado con "Completar automáticamente" hasta terminar (o hasta un tope de acciones). */
function completar(e: ArmadoEstado, tope = 500): ArmadoEstado {
  let x = e;
  for (let i = 0; i < tope; i++) {
    const a = siguienteAccionAutomatica(x);
    if (!a) return x;
    x = reducir(x, a);
  }
  throw new Error('No terminó');
}

describe('Armado guiado', () => {
  it('Completar automáticamente termina los 15 pasos y el montaje cumple las 10 reglas', () => {
    const e = completar(estadoInicial('guiado'));
    expect(pasosCompletos(e)).toBe(15);
    expect(TAREAS.every((t) => t.hecha(e))).toBe(true);
    expect(evaluar(montajeDe(e)).every((r) => r.estado === 'cumple')).toBe(true);
    expect(e.flags.expo).toBe(true);
  });

  it('paso 1: la placa sobre la bolsa antiestática es un error', () => {
    const e = aplicar(estadoInicial('guiado'), { tipo: 'soltar', fuente: 'board', objetivo: 'bolsa' });
    expect(e.mensaje?.tipo).toBe('error');
    expect(pasoCompleto(e, 1)).toBe(false);
  });

  it('paso 2: sin levantar la palanca o sin alinear el triángulo no se puede soltar la CPU', () => {
    let e = aplicar(estadoInicial('guiado'), { tipo: 'soltar', fuente: 'board', objetivo: 'caja' }, { tipo: 'siguiente' });
    e = reducir(e, { tipo: 'soltar', fuente: 'cpu', objetivo: 'socket' });
    expect(e.mensaje?.tipo).toBe('error');
    e = reducir(e, { tipo: 'hacer', id: 'palanca' });
    e = reducir(e, { tipo: 'soltar', fuente: 'cpu', objetivo: 'socket' });
    expect(e.mensaje?.texto).toContain('triángulo');
    expect(e.piezas.socket).toBeUndefined();
    e = aplicar(e, { tipo: 'hacer', id: 'rotar-cpu' }, { tipo: 'soltar', fuente: 'cpu', objetivo: 'socket' }, { tipo: 'hacer', id: 'palanca' });
    expect(pasoCompleto(e, 2)).toBe(true);
  });

  it('no deja avanzar si el paso no está completo', () => {
    const e = reducir(estadoInicial('guiado'), { tipo: 'siguiente' });
    expect(e.paso).toBe(1);
  });

  it('interacción alternativa: clic en la pieza y clic en la zona', () => {
    const e = aplicar(estadoInicial('guiado'), { tipo: 'seleccionar', fuente: 'board' }, { tipo: 'zona', objetivo: 'caja' });
    expect(e.piezas.caja).toBe('board');
    expect(e.seleccion).toBeNull();
  });

  it('Esc (cancelar) quita la selección', () => {
    const e = aplicar(estadoInicial('guiado'), { tipo: 'seleccionar', fuente: 'board' }, { tipo: 'cancelar' });
    expect(e.seleccion).toBeNull();
  });
});

/** Lleva el armado guiado hasta el comienzo de un paso. */
function hastaPaso(n: number): ArmadoEstado {
  let e = estadoInicial('guiado');
  while (e.paso < n) {
    const a = siguienteAccionAutomatica(e);
    if (!a) break;
    e = reducir(e, a);
  }
  return e;
}

describe('Advertencias y errores del armado', () => {
  it('RAM en A1/B1 da advertencia y el paso se completa', () => {
    const e = aplicar(hastaPaso(3), { tipo: 'soltar', fuente: 'ram-1', objetivo: 'A1' }, { tipo: 'soltar', fuente: 'ram-2', objetivo: 'B1' });
    expect(e.mensaje?.tipo).toBe('advertencia');
    expect(pasoCompleto(e, 3)).toBe(true);
    expect(evaluar(montajeDe(e)).find((r) => r.id === 2)?.estado).toBe('advertencia');
  });

  it('memoria: cualquier módulo primero, cualquier ranura, y se puede mover después', () => {
    let e = reducir(hastaPaso(3), { tipo: 'soltar', fuente: 'ram-2', objetivo: 'B1' });
    expect(e.piezas.B1).toBe('ram-2');
    expect(e.mensaje?.tipo).toBe('advertencia');
    e = reducir(e, { tipo: 'soltar', fuente: 'ram-1', objetivo: 'A1' });
    expect(e.piezas.A1).toBe('ram-1');
    expect(pasoCompleto(e, 3)).toBe(true);
    // Ranura ocupada: error, no se pisa.
    expect(reducir(e, { tipo: 'soltar', fuente: 'ram-1', objetivo: 'B1' }).mensaje?.tipo).toBe('error');
    // Moverlos a A2 y B2: queda en cumple.
    e = aplicar(e, { tipo: 'soltar', fuente: 'ram-1', objetivo: 'A2' }, { tipo: 'soltar', fuente: 'ram-2', objetivo: 'B2' });
    expect(e.piezas.A1).toBeUndefined();
    expect(e.piezas.B1).toBeUndefined();
    expect(e.mensaje?.tipo).toBe('exito');
    expect(evaluar(montajeDe(e)).find((r) => r.id === 2)?.estado).toBe('cumple');
  });

  it('cada ranura de memoria acepta un módulo (A1, A2, B1, B2)', () => {
    for (const r of ['A1', 'A2', 'B1', 'B2'] as const) {
      const e = reducir(hastaPaso(3), { tipo: 'soltar', fuente: 'ram-1', objetivo: r });
      expect(e.piezas[r]).toBe('ram-1');
    }
  });

  it('SSD en M.2_2 da advertencia', () => {
    const e = aplicar(hastaPaso(4), { tipo: 'hacer', id: 'm2-disipador-fuera' }, { tipo: 'hacer', id: 'm2-plastico' },
      { tipo: 'soltar', fuente: 'ssd', objetivo: 'M2_2' });
    expect(e.mensaje?.tipo).toBe('advertencia');
  });

  it('el ventilador del disipador en CHA_FAN es un error y el paso no se completa', () => {
    let e = hastaPaso(5);
    e = aplicar(e, { tipo: 'hacer', id: 'soportes-plastico' }, { tipo: 'hacer', id: 'soportes-freezer' }, { tipo: 'hacer', id: 'pasta' },
      { tipo: 'soltar', fuente: 'cooler', objetivo: 'disipador' }, { tipo: 'soltar', fuente: 'cable-cooler-fan', objetivo: 'CHA_FAN' });
    expect(e.mensaje?.texto).toContain('CPU_FAN');
    expect(pasoCompleto(e, 5)).toBe(false);
  });

  it('GPU en la ranura inferior da advertencia; sin el cable de 8 pines el paso 10 no se completa', () => {
    const e = aplicar(hastaPaso(10), { tipo: 'hacer', id: 'tapas' }, { tipo: 'soltar', fuente: 'gpu', objetivo: 'PCIE_INF' },
      { tipo: 'hacer', id: 'tornillos' });
    expect(evaluar(montajeDe(e)).find((r) => r.id === 4)?.estado).toBe('advertencia');
    expect(pasoCompleto(e, 10)).toBe(false);
  });

  it('monitor a la placa: advertencia de la regla 10 al encender', () => {
    let e = hastaPaso(12);
    e = aplicar(e, { tipo: 'soltar', fuente: 'cable-monitor', objetivo: 'PLACA_VIDEO' }, { tipo: 'soltar', fuente: 'tablet', objetivo: 'USB_TORRE' },
      { tipo: 'soltar', fuente: 'combo', objetivo: 'USB_TORRE' }, { tipo: 'soltar', fuente: 'cable-torre', objetivo: 'UPS' },
      { tipo: 'hacer', id: 'encender' });
    expect(e.flags.encendido).toBe(true);
    expect(e.mensaje?.tipo).toBe('advertencia');
    expect(e.mensaje?.texto).toContain('gráficos integrados');
  });
});

describe('Volver a un paso deshace lo hecho desde ese paso', () => {
  it('"Paso anterior" desde el 4 deja el paso 3 como empezaba: sin memorias, con la CPU puesta', () => {
    let e = aplicar(hastaPaso(4), { tipo: 'hacer', id: 'm2-disipador-fuera' });
    expect(e.flags['m2-disipador-fuera']).toBe(true);
    e = reducir(e, { tipo: 'anterior' });
    expect(e.paso).toBe(3);
    expect(modulosPuestos(e)).toBe(0);
    expect(e.flags['m2-disipador-fuera']).toBeUndefined();
    expect(e.piezas.socket).toBe('cpu');
    expect(pasoCompleto(e, 2)).toBe(true);
    expect(pasoCompleto(e, 3)).toBe(false);
    // Para seguir hay que repetir el paso 3
    expect(reducir(e, { tipo: 'siguiente' }).paso).toBe(3);
  });

  it('saltar al paso 2 desde el 8 devuelve la placa a la mesa y saca la CPU', () => {
    const e = reducir(hastaPaso(8), { tipo: 'irPaso', paso: 2 });
    expect(e.paso).toBe(2);
    expect(e.piezas).toEqual({ caja: 'board' });
    expect(e.palancaArriba).toBe(false);
    expect(e.cpuRotacion).toBe(270);
  });

  it('volver del paso 13 al 12 desconecta los periféricos y apaga el equipo', () => {
    const e = reducir(hastaPaso(13), { tipo: 'anterior' });
    expect(e.paso).toBe(12);
    expect(e.flags.encendido).toBeUndefined();
    expect(e.cables['cable-monitor']).toBeUndefined();
    expect(e.cables['cable-24']).toBe('ATX24');
  });

  it('después de deshacer, el armado se puede completar otra vez hasta el final', () => {
    const e = completar(reducir(hastaPaso(9), { tipo: 'irPaso', paso: 5 }));
    expect(pasosCompletos(e)).toBe(15);
  });
});

describe('Ordenar los cables del escritorio (opcional)', () => {
  it('solo se puede con todo conectado, y no cambia las tareas del paso', () => {
    let e = hastaPaso(12);
    expect(reducir(e, { tipo: 'hacer', id: 'ordenar-escritorio' }).mensaje?.tipo).toBe('error');
    e = aplicar(e, { tipo: 'soltar', fuente: 'cable-monitor', objetivo: 'GPU_DP' }, { tipo: 'soltar', fuente: 'tablet', objetivo: 'USB_TORRE' },
      { tipo: 'soltar', fuente: 'combo', objetivo: 'USB_TORRE' }, { tipo: 'soltar', fuente: 'cable-torre', objetivo: 'UPS' },
      { tipo: 'hacer', id: 'ordenar-escritorio' });
    expect(e.flags['ordenar-escritorio']).toBe(true);
    expect(e.mensaje?.tipo).toBe('exito');
    expect(reducir(e, { tipo: 'hacer', id: 'encender' }).flags.encendido).toBe(true);
  });
});

describe('Modo libre', () => {
  it('la CPU de prueba se instala y la regla 1 queda incompatible; no deja encender', () => {
    let e = aplicar(estadoInicial('libre'), { tipo: 'hacer', id: 'palanca' }, { tipo: 'soltar', fuente: 'test-cpu-intel', objetivo: 'socket' });
    expect(e.piezas.socket).toBe('test-cpu-intel');
    expect(evaluar(montajeDe(e)).find((r) => r.id === 1)?.estado).toBe('incompatible');
    e = reducir(e, { tipo: 'hacer', id: 'encender' });
    expect(e.flags.encendido).toBeUndefined();
    expect(e.mensaje?.tipo).toBe('error');
  });

  it('la fuente de prueba de 450 W deja la regla 9 incompatible', () => {
    const e = aplicar(estadoInicial('libre'), { tipo: 'soltar', fuente: 'test-psu-450', objetivo: 'chasis-fuente' },
      { tipo: 'soltar', fuente: 'gpu', objetivo: 'PCIE_SUP' });
    expect(evaluar(montajeDe(e)).find((r) => r.id === 9)?.estado).toBe('incompatible');
  });
});

describe('PC armado', () => {
  it('el equipo armado tiene todas las piezas en su lugar (memorias en A2 y B2, SSD en M.2_1, GPU arriba) y está apagado', async () => {
    const { estadoArmadoCompleto } = await import('../logic/armado');
    const e = estadoArmadoCompleto();
    // Todo el armado físico (hasta el paso 12); el botón de encendido y la BIOS no cuentan: se muestra apagado
    expect(TAREAS.filter((t) => t.paso <= 12 && t.id !== 'encender').every((t) => t.hecha(e))).toBe(true);
    expect(e.piezas.socket).toBe('cpu');
    expect(e.piezas.disipador).toBe('cooler');
    expect([e.piezas.A2, e.piezas.B2].sort()).toEqual(['ram-1', 'ram-2']);
    expect(e.piezas.M2_1).toBe('ssd');
    expect(e.piezas.PCIE_SUP).toBe('gpu');
    expect(e.piezas['chasis-fuente']).toBe('psu');
    expect(e.flags.encendido).toBe(false);
    expect(e.seleccion).toBeNull();
  });
});
