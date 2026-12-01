import { describe, expect, it } from 'vitest';
import { estadoInicial, reducir, type ArmadoEstado } from '../logic/armado';
import { HERRAMIENTAS, ejecutarHerramienta, type Contexto } from '../logic/herramientas';

/** Contexto de prueba: el mismo patrón que usa App (estado en una variable + reductor). */
function contexto(e0: ArmadoEstado = estadoInicial('guiado')) {
  let e = e0;
  const pestanas: string[] = [];
  const ctx: Contexto = {
    estado: () => e,
    despachar: (a) => (e = reducir(e, a)),
    irAPestana: (p) => pestanas.push(p),
  };
  return { ctx, estado: () => e, pestanas };
}

describe('herramientas para agentes (WebMCP)', () => {
  it('cada herramienta tiene nombre único, descripción y esquema de objeto', () => {
    const nombres = HERRAMIENTAS.map((h) => h.name);
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const h of HERRAMIENTAS) {
      expect(h.description.length).toBeGreaterThan(20);
      expect(h.inputSchema.type).toBe('object');
      expect(h.name).toMatch(/^[a-z_]+$/);
    }
  });

  it('ver_estado describe el paso 1 y su siguiente tarea', () => {
    const { ctx } = contexto();
    const r = ejecutarHerramienta(ctx, 'ver_estado') as { paso: { numero: number }; siguienteTarea: { id: string } };
    expect(r.paso.numero).toBe(1);
    expect(r.siguienteTarea.id).toBe('placa-caja');
  });

  it('colocar sigue las mismas reglas que el arrastre: sin palanca arriba, la CPU no entra', () => {
    const { ctx, estado } = contexto();
    ejecutarHerramienta(ctx, 'colocar', { fuente: 'board', objetivo: 'caja' });
    ejecutarHerramienta(ctx, 'siguiente_paso');
    const r = ejecutarHerramienta(ctx, 'colocar', { fuente: 'cpu', objetivo: 'socket' }) as { ok: boolean; mensaje: { texto: string } };
    expect(r.ok).toBe(false);
    expect(r.mensaje.texto).toMatch(/palanca/);
    expect(estado().piezas.socket).toBeUndefined();
  });

  it('accion + colocar instalan la CPU correctamente', () => {
    const { ctx, estado } = contexto();
    ejecutarHerramienta(ctx, 'colocar', { fuente: 'board', objetivo: 'caja' });
    ejecutarHerramienta(ctx, 'siguiente_paso');
    ejecutarHerramienta(ctx, 'accion', { id: 'palanca' });
    ejecutarHerramienta(ctx, 'accion', { id: 'rotar-cpu' });
    const r = ejecutarHerramienta(ctx, 'colocar', { fuente: 'cpu', objetivo: 'socket' }) as { ok: boolean };
    expect(r.ok).toBe(true);
    ejecutarHerramienta(ctx, 'accion', { id: 'palanca' });
    expect(estado().piezas.socket).toBe('cpu');
    expect(estado().palancaArriba).toBe(false);
  });

  it('completar_tarea y siguiente_paso terminan los 15 pasos', () => {
    const { ctx, estado } = contexto();
    for (let i = 0; i < 300 && estado().paso <= 15; i++) {
      const r = ejecutarHerramienta(ctx, 'completar_tarea') as { ok: boolean };
      if (!r.ok) {
        if (estado().paso === 15) break;
        ejecutarHerramienta(ctx, 'siguiente_paso');
      }
    }
    expect(estado().paso).toBe(15);
    const rs = ejecutarHerramienta(ctx, 'revisar_compatibilidad') as { estado: string }[];
    expect(rs).toHaveLength(10);
    expect(rs.every((x) => x.estado === 'cumple')).toBe(true);
  });

  it('revisar_compatibilidad detecta la CPU Intel de prueba en el modo libre', () => {
    const { ctx } = contexto(estadoInicial('libre'));
    ejecutarHerramienta(ctx, 'colocar', { fuente: 'test-cpu-intel', objetivo: 'socket' });
    const rs = ejecutarHerramienta(ctx, 'revisar_compatibilidad') as { id: number; estado: string }[];
    expect(rs.find((x) => x.id === 1)?.estado).toBe('incompatible');
  });

  it('ir_a_pestana solo acepta pestañas existentes', () => {
    const { ctx, pestanas } = contexto();
    expect((ejecutarHerramienta(ctx, 'ir_a_pestana', { pestana: 'presupuesto' }) as { ok: boolean }).ok).toBe(true);
    expect((ejecutarHerramienta(ctx, 'ir_a_pestana', { pestana: 'nada' }) as { ok: boolean }).ok).toBe(false);
    expect(pestanas).toEqual(['presupuesto']);
  });

  it('enfocar_camara avisa si la vista 3D no está abierta', () => {
    const { ctx } = contexto();
    expect((ejecutarHerramienta(ctx, 'enfocar_camara', { zona: 'socket' }) as { ok: boolean }).ok).toBe(false);
  });
});
