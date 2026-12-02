import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, rectIntersection, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragMoveEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { Escena3D, ID_ESCENA_3D, type ControlEscena3D } from '../components/escena3d/Escena3D';
import { PASOS, CHECKLIST_MONITOR, CHECKLIST_WINDOWS, type Escena as TipoEscena } from '../data/pasos';
import { componente, type IdComponente, type IdDiseno } from '../data/componentes';
import {
  CABLES, CABLES_ESCRITORIO, MODULOS_RAM, RANURAS_M2, RANURAS_RAM, TAREAS, pasoCompleto, reubicable, siguienteAccionAutomatica, siguienteTarea,
  tareasDelPaso, type Accion, type ArmadoEstado,
} from '../logic/armado';
import { Inventario, type ItemInventario } from '../components/Inventario';
import { IconoPieza } from '../components/IconoPieza';
import { FichaComponente } from '../components/FichaComponente';
import { Escena } from '../components/escenas/Escena';
import { MesaDeTrabajo } from '../components/escenas/MesaDeTrabajo';
import { Chasis } from '../components/escenas/Chasis';
import { Escritorio } from '../components/escenas/Escritorio';
import { Bios, BiosLateral } from '../components/escenas/Bios';
import { Checklist } from '../components/Checklist';
import { CHASIS, ESCRITORIO, MESA, MESA_INICIO } from '../components/escenas/zonas';

interface Props {
  e: ArmadoEstado;
  dispatch: (a: Accion) => void;
  automatico: boolean;
  setAutomatico: (v: boolean) => void;
  /** Ver la mesa de trabajo en 3D (pasos 1 a 5). */
  vista3d: boolean;
  setVista3d: (v: boolean) => void;
  control3d: React.MutableRefObject<ControlEscena3D | null>;
}

/** Punto de la pantalla donde terminó un arrastre (inicio + desplazamiento). */
function puntoFinal(ev: DragEndEvent | DragMoveEvent): { x: number; y: number } | null {
  const a = ev.activatorEvent as (PointerEvent & TouchEvent) | null;
  if (!a) return null;
  const x0 = 'touches' in a && a.touches?.[0] ? a.touches[0].clientX : a.clientX;
  const y0 = 'touches' in a && a.touches?.[0] ? a.touches[0].clientY : a.clientY;
  if (typeof x0 !== 'number' || typeof y0 !== 'number') return null;
  return { x: x0 + ev.delta.x, y: y0 + ev.delta.y };
}

/** Pieza que se explica en el panel de información según el paso. */
const PIEZA_DEL_PASO: Record<number, IdDiseno> = {
  1: 'board', 2: 'cpu', 3: 'ram', 4: 'ssd', 5: 'cooler', 6: 'case', 7: 'board', 8: 'psu', 9: 'case', 10: 'gpu',
  11: 'case', 12: 'monitor', 13: 'ram', 14: 'windows', 15: 'monitor',
};

/** Acciones de un clic, por escena (en el modo libre se muestran todas las de la escena). */
const ACCIONES_ESCENA: Record<TipoEscena, string[]> = {
  mesa: ['palanca', 'rotar-cpu', 'm2-disipador-fuera', 'm2-plastico', 'm2-fijar', 'soportes-plastico', 'soportes-freezer', 'pasta'],
  chasis: ['paneles', 'separadores', 'tapas', 'tornillos', 'brazo', 'organizar', 'cerrar'],
  escritorio: ['encender'],
  encendido: [],
};

const TEXTO_BOTON: Record<string, string> = {
  palanca: 'Subir / bajar la palanca', 'rotar-cpu': 'Rotar el procesador 90°', 'm2-disipador-fuera': 'Retirar el disipador de la M.2_1',
  'm2-plastico': 'Quitar el plástico de la almohadilla', 'm2-fijar': 'Fijar el SSD y poner el disipador', 'soportes-plastico': 'Retirar los soportes de plástico',
  'soportes-freezer': 'Instalar los soportes del Freezer 36', pasta: 'Aplicar pasta térmica', paneles: 'Retirar los paneles',
  separadores: 'Verificar los separadores', tapas: 'Retirar las tapas de los slots', tornillos: 'Atornillar la tarjeta',
  brazo: 'Ajustar el brazo antipandeo', organizar: 'Organizar cables', cerrar: 'Cerrar paneles', encender: 'Botón de encendido',
  'ordenar-escritorio': 'Ordenar cables del escritorio',
};

/** Qué tareas resuelve cada botón (para habilitarlo en el modo guiado). */
const TAREAS_BOTON: Record<string, string[]> = {
  palanca: ['palanca-arriba', 'palanca-abajo'], 'rotar-cpu': ['cpu-socket'],
};

function CpuIcono({ rot }: { rot: number }) {
  return (
    <svg viewBox="0 0 40 40" className="item-icono" aria-hidden="true">
      <g transform={`rotate(${rot} 20 20)`}>
        <rect x={4} y={4} width={32} height={32} rx={4} fill="url(#g-metal)" stroke="#6f737a" strokeWidth={1.5} />
        <rect x={9} y={9} width={22} height={22} rx={3} fill="none" stroke="#a7abb0" />
        <path d="M 7 33 l 9 0 l -9 -9 z" fill="url(#g-dorado)" />
      </g>
    </svg>
  );
}

/** Piezas y cables de cada escena. */
function itemsDeEscena(escena: TipoEscena, e: ArmadoEstado): ItemInventario[] {
  const libre = e.modo === 'libre';
  const lugarDe = (f: string) => Object.entries(e.piezas).find(([, v]) => v === f)?.[0];
  const pieza = (id: string, texto?: string): ItemInventario => {
    const c = componente((MODULOS_RAM[id] ?? id) as IdComponente);
    return { id, texto: texto ?? c.referencia, detalle: c.componente, prueba: c.prueba, puesto: !!lugarDe(id), habilitado: true };
  };
  const cable = (id: string): ItemInventario => ({ id, texto: CABLES[id]?.texto ?? id, detalle: 'Cable', puesto: !!e.cables[id], habilitado: true });
  let items: ItemInventario[] = [];
  if (escena === 'mesa') {
    items = [
      pieza('board'),
      { ...pieza('cpu'), icono: <CpuIcono rot={e.cpuRotacion} />, detalle: libre ? 'Procesador' : `Procesador · ${e.cpuRotacion === 0 ? 'triángulo alineado' : `girado ${e.cpuRotacion}°`}` },
      pieza('ram-1', 'Módulo de memoria 1 (16 GB DDR5)'),
      pieza('ram-2', 'Módulo de memoria 2 (16 GB DDR5)'),
      pieza('ssd'), pieza('cooler'), cable('cable-cooler-fan'),
    ];
    if (libre) {
      items = items.filter((i) => i.id !== 'board');
      items.push({ ...pieza('test-cpu-intel'), icono: <CpuIcono rot={e.cpuRotacion} /> }, pieza('test-ram-ddr4-1', 'Módulo DDR4 de prueba 1'),
        pieza('test-ram-ddr4-2', 'Módulo DDR4 de prueba 2'), pieza('test-cooler-alto'));
    }
  } else if (escena === 'chasis') {
    items = [
      // En el chasis, la placa cuenta como puesta solo cuando está montada (sobre su caja todavía falta)
      { ...pieza('board', 'Placa armada (con CPU, RAM, SSD y disipador)'), puesto: e.piezas['chasis-placa'] === 'board' },
      pieza('psu'), pieza('gpu'), cable('cable-24'), cable('cable-eps'), cable('cable-power'), cable('cable-usb3'),
      cable('cable-usbc'), cable('cable-audio'), cable('cable-fans'), cable('cable-pcie8'),
    ];
    if (libre) {
      items = items.filter((i) => i.id !== 'board');
      items.push(pieza('test-psu-450'));
    }
  } else if (escena === 'escritorio') {
    items = [cable('cable-monitor'), cable('tablet'), cable('combo'), cable('cable-torre')];
  }
  if (!libre) {
    // Guiado: se ocultan las ya puestas; se habilita solo lo del paso actual y se resalta lo siguiente.
    const sig = siguienteTarea(e);
    const delPaso = new Set(tareasDelPaso(e.paso).filter((t) => !t.hecha(e)).flatMap((t) => t.zonas));
    // Las piezas ya puestas que admiten otro lugar (memoria, SSD, GPU, cable del monitor) siguen en el inventario
    // durante su paso, para poder moverlas.
    items = items
      .filter((i) => {
        if (i.id === 'board') return !(escena === 'mesa' ? e.piezas.caja === 'board' || e.piezas['chasis-placa'] : e.piezas['chasis-placa']);
        return !i.puesto || reubicable(e, i.id);
      })
      .map((i) => {
        if (i.id in MODULOS_RAM) {
          // Los dos módulos son iguales: cualquiera puede ir primero.
          const enPaso = e.paso === 3;
          return { ...i, habilitado: enPaso, siguiente: enPaso && !i.puesto && !pasoCompleto(e, 3) };
        }
        if (i.puesto) return { ...i, habilitado: true, siguiente: false };
        const usa = delPaso.has(i.id) || TAREAS.some((t) => t.paso === e.paso && !t.hecha(e) && itemDeTarea(t.id) === i.id);
        const siguiente = !!sig && (sig.zonas.includes(i.id) || itemDeTarea(sig.id) === i.id);
        return { ...i, habilitado: usa, siguiente };
      });
  }
  return items;
}

/** La pieza del inventario que pide cada tarea de soltar. */
function itemDeTarea(tarea: string): string | null {
  const mapa: Record<string, string> = {
    'placa-caja': 'board', 'cpu-socket': 'cpu', 'ram-1': 'ram-1', 'ram-2': 'ram-2', ssd: 'ssd', cooler: 'cooler',
    'placa-chasis': 'board', fuente: 'psu', gpu: 'gpu', 'cpu-fan': 'cable-cooler-fan', monitor: 'cable-monitor', ups: 'cable-torre',
  };
  return mapa[tarea] ?? (CABLES[tarea] ? tarea : null);
}

export function Armado({ e, dispatch, automatico, setAutomatico, vista3d, setVista3d, control3d }: Props) {
  const libre = e.modo === 'libre';
  const [escenaLibre, setEscenaLibre] = useState<TipoEscena>('mesa');
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sinWebGL, setSinWebGL] = useState(false);
  const paso = PASOS[e.paso - 1] ?? PASOS[0]!;
  const escena: TipoEscena = libre ? escenaLibre : paso.escena;
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );
  // La zona de destino es la que está bajo el puntero (las ranuras de memoria son angostas y vecinas: con el área del
  // arrastre, que es ancha, se elegía la ranura equivocada). Si el puntero no está sobre ninguna, la más tapada.
  const deteccion: CollisionDetection = (args) => {
    const bajoPuntero = pointerWithin(args);
    return bajoPuntero.length > 0 ? bajoPuntero : rectIntersection(args);
  };

  // "Completar automáticamente": una acción cada 300 ms hasta terminar.
  useEffect(() => {
    if (!automatico) return;
    const a = siguienteAccionAutomatica(e);
    if (!a) {
      setAutomatico(false);
      return;
    }
    const t = setTimeout(() => dispatch(a), 300);
    return () => clearTimeout(t);
  }, [automatico, e, dispatch, setAutomatico]);

  const items = useMemo(() => itemsDeEscena(escena, e), [escena, e]);

  const zonasBase = escena === 'mesa' ? (e.piezas.caja === 'board' ? MESA : MESA_INICIO) : escena === 'chasis' ? CHASIS : escena === 'escritorio' ? ESCRITORIO : [];
  // Con la GPU en la ranura inferior, su conector de 8 pines baja con ella.
  const bajada = (CHASIS.find((z) => z.id === 'PCIE_INF')?.y ?? 0) - (CHASIS.find((z) => z.id === 'PCIE_SUP')?.y ?? 0);
  const zonasEscena = escena === 'chasis' && e.piezas.PCIE_INF
    ? zonasBase.map((z) => (z.id === 'GPU8' ? { ...z, y: z.y + bajada } : z))
    : zonasBase;
  const sig = siguienteTarea(e);
  let activas: string[];
  let destacadas: string[] = [];
  if (libre) {
    const fuera = new Set(['disipador', 'palanca', 'chasis-placa', escena === 'mesa' ? 'PLACA_VIDEO' : '']);
    activas = zonasEscena.map((z) => z.id).filter((id) => !fuera.has(id) && !(escena === 'chasis' && id === 'GPU8' && !e.piezas.PCIE_SUP));
  } else {
    // Todas las zonas del paso (también las de tareas hechas), para poder mover una pieza dentro de su paso.
    activas = tareasDelPaso(e.paso).flatMap((t) => t.zonas);
    if (e.paso === 2 && !e.piezas.socket) activas = activas.filter((id) => id !== 'palanca');
    destacadas = sig ? sig.zonas : [];
  }

  const en3d = vista3d && !sinWebGL;
  // Con todo conectado en el escritorio, la vista 3D ofrece ordenar esos cables (opcional; el 2D no los dibuja así)
  const ordenarEscritorio = en3d && (escena === 'escritorio' || escena === 'encendido')
    && CABLES_ESCRITORIO.every((c) => e.cables[c]) && !e.flags['ordenar-escritorio'];
  const botones = [
    ...(ordenarEscritorio ? ['ordenar-escritorio'] : []),
    ...(libre
      ? ACCIONES_ESCENA[escena]
      : ACCIONES_ESCENA[escena].filter((b) => {
        const ts = TAREAS_BOTON[b] ?? [b];
        return ts.some((t) => tareasDelPaso(e.paso).some((x) => x.id === t && !x.hecha(e)));
      })),
  ];

  // Dentro de la vista 3D, el recuadro con el nombre de la pieza tapa justo donde se va a soltar: se esconde y queda
  // solo un ícono pequeño, corrido abajo a la derecha del puntero.
  const mini = useRef<HTMLDivElement>(null);
  const marcarEn3d = (p: { x: number; y: number } | null) => {
    const dentro = !!p && en3d && !!control3d.current?.dentro(p.x, p.y);
    document.body.classList.toggle('arrastre-en-3d', dentro);
    if (mini.current) {
      mini.current.hidden = !dentro;
      if (dentro && p) mini.current.style.transform = `translate(${p.x + 16}px, ${p.y + 18}px)`;
    }
  };
  useEffect(() => () => document.body.classList.remove('arrastre-en-3d'), []);

  const alSoltar = (ev: DragEndEvent) => {
    setArrastrando(null);
    marcarEn3d(null);
    control3d.current?.resaltar(null, null);
    if (!ev.over) return;
    if (ev.over.id === ID_ESCENA_3D) {
      // En 3D, la zona es la que está bajo el puntero al soltar
      const p = puntoFinal(ev);
      const zona = p ? control3d.current?.zonaEn(p.x, p.y) : null;
      if (zona) dispatch({ tipo: 'soltar', fuente: String(ev.active.id), objetivo: zona });
      return;
    }
    dispatch({ tipo: 'soltar', fuente: String(ev.active.id), objetivo: String(ev.over.id) });
  };
  const alEmpezar = (ev: DragStartEvent) => setArrastrando(String(ev.active.id));
  const alMover = (ev: DragMoveEvent) => {
    if (!en3d) return;
    const p = puntoFinal(ev);
    marcarEn3d(p);
    control3d.current?.resaltar(p?.x ?? null, p?.y ?? null);
  };

  const elegido = e.seleccion;
  const fichaId = (() => {
    if (elegido) {
      const id = MODULOS_RAM[elegido] ?? elegido;
      try {
        return componente(id as IdComponente).id;
      } catch {
        return PIEZA_DEL_PASO[e.paso] ?? 'board';
      }
    }
    return PIEZA_DEL_PASO[e.paso] ?? 'board';
  })();

  const maxPaso = libre ? PASOS.length : (PASOS.find((p) => !pasoCompleto(e, p.numero))?.numero ?? PASOS.length);
  const completo = pasoCompleto(e, e.paso);

  return (
    <DndContext sensors={sensores} collisionDetection={deteccion} onDragEnd={alSoltar} onDragStart={alEmpezar} onDragMove={alMover}
      onDragCancel={() => { setArrastrando(null); marcarEn3d(null); control3d.current?.resaltar(null, null); }}>
      <section className="armado">
        {!libre && (
          <ol className="progreso" aria-label="Progreso de los 15 pasos">
            {PASOS.map((p) => {
              const hecho = pasoCompleto(e, p.numero);
              return (
                <li key={p.numero} className={hecho ? 'tramo-hecho' : undefined}>
                  <button
                    className={`progreso-paso${hecho ? ' hecho' : ''}${p.numero === e.paso ? ' actual' : ''}`}
                    onClick={() => dispatch({ tipo: 'irPaso', paso: p.numero })}
                    disabled={p.numero > maxPaso}
                    aria-current={p.numero === e.paso ? 'step' : undefined}
                    title={p.titulo}
                  >
                    {hecho ? '✓' : p.numero}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        {libre && (
          <div className="escenas-libre" role="group" aria-label="Escena">
            {(['mesa', 'chasis', 'escritorio', 'encendido'] as TipoEscena[]).map((s) => (
              <button key={s} className={`pestana${escena === s ? ' activa' : ''}`} onClick={() => setEscenaLibre(s)}>
                {{ mesa: 'Mesa de trabajo', chasis: 'Chasis', escritorio: 'Escritorio', encendido: 'Encendido' }[s]}
              </button>
            ))}
          </div>
        )}

        <div className={`armado-cuerpo${escena === 'encendido' ? ' sin-inventario' : ''}`}>
          {escena !== 'encendido' && (
            <Inventario items={items} elegido={elegido} onElegir={(id) => dispatch({ tipo: 'seleccionar', fuente: id })} />
          )}

          <div className="armado-centro">
            <div className="armado-cabecera">
              <h2 className="armado-titulo">
                <small>{libre ? 'Modo libre · cualquier orden' : `Paso ${paso.numero} de 15`}</small>
                {libre ? { mesa: 'Mesa de trabajo', chasis: 'Chasis', escritorio: 'Escritorio', encendido: 'Encendido' }[escena] : paso.titulo}
              </h2>
              {!sinWebGL && (
                <div className="selector-vista" role="group" aria-label="Vista de la escena">
                  <button className={`pestana${!vista3d ? ' activa' : ''}`} aria-pressed={!vista3d} onClick={() => setVista3d(false)}>2D</button>
                  <button className={`pestana${vista3d ? ' activa' : ''}`} aria-pressed={vista3d} onClick={() => setVista3d(true)} data-vista="3d">3D</button>
                </div>
              )}
            </div>
            {en3d && (
              <Escena3D e={e} escena={escena} activas={activas} destacadas={destacadas} hayAlgoElegido={!!elegido || !!arrastrando}
                onZona={(id) => dispatch({ tipo: 'zona', objetivo: id })} control={control3d} onSinWebGL={() => setSinWebGL(true)}
                pantalla={(escena === 'escritorio' || escena === 'encendido') && <Bios e={e} dispatch={dispatch} rapido={automatico} soloPantalla />} />
            )}
            {en3d && escena === 'encendido' && (e.paso <= 13 || libre) && e.flags.post && !e.flags.guardar && <BiosLateral />}
            {escena === 'mesa' && !en3d && (
              <Escena titulo="Mesa de trabajo" zonas={zonasEscena} activas={activas} destacadas={destacadas} hayAlgoElegido={!!elegido}
                onZona={(id) => dispatch({ tipo: 'zona', objetivo: id })}>
                <MesaDeTrabajo e={e} />
              </Escena>
            )}
            {escena === 'chasis' && !en3d && (
              <Escena titulo="Chasis (vista lateral)" zonas={zonasEscena} activas={activas} destacadas={destacadas} hayAlgoElegido={!!elegido}
                onZona={(id) => dispatch({ tipo: 'zona', objetivo: id })}>
                <Chasis e={e} libre={libre} />
              </Escena>
            )}
            {escena === 'escritorio' && !en3d && (
              <Escena titulo="Escritorio" zonas={zonasEscena} activas={activas} destacadas={destacadas} hayAlgoElegido={!!elegido}
                onZona={(id) => dispatch({ tipo: 'zona', objetivo: id })}>
                <Escritorio e={e} />
              </Escena>
            )}
            {escena === 'encendido' && !en3d && (e.paso <= 13 || libre) && <Bios e={e} dispatch={dispatch} rapido={automatico} />}
            {escena === 'encendido' && !libre && e.paso === 14 && (
              <Checklist titulo="Instalar Windows y controladores" items={CHECKLIST_WINDOWS} hechos={e.checks}
                onCambiar={(item) => dispatch({ tipo: 'check', item })} />
            )}
            {escena === 'encendido' && !libre && e.paso === 15 && (
              <Checklist titulo="Configurar el monitor y probar" items={CHECKLIST_MONITOR} hechos={e.checks}
                onCambiar={(item) => dispatch({ tipo: 'check', item })}
                nota="Las pruebas se hacen en el equipo real: el simulador no muestra temperaturas ni puntajes." />
            )}

            {botones.length > 0 && (
              <div className="acciones" role="group" aria-label="Acciones">
                {botones.map((b) => (
                  <button key={b} className={`boton${sig && (TAREAS_BOTON[b] ?? [b]).includes(sig.id) ? ' boton-principal' : ''}`}
                    onClick={() => dispatch({ tipo: 'hacer', id: b })} data-accion={b}>
                    {TEXTO_BOTON[b] ?? b}
                  </button>
                ))}
              </div>
            )}

            {e.mensaje && (
              <p className={`mensaje mensaje-${e.mensaje.tipo}`} role="status" aria-live="polite">
                <span className="mensaje-icono" aria-hidden="true">{{ exito: '✓', error: '✕', advertencia: '!', info: 'i' }[e.mensaje.tipo]}</span>
                <span>{e.mensaje.texto}</span>
              </p>
            )}

            <div className="navegacion">
              {!libre && (
                <>
                  <button className="boton" onClick={() => dispatch({ tipo: 'anterior' })} disabled={e.paso === 1} data-nav="anterior">
                    ← Paso anterior
                  </button>
                  <button className={`boton${completo ? ' boton-principal' : ''}`} data-nav="siguiente" onClick={() => dispatch({ tipo: 'siguiente' })}
                    disabled={e.paso === PASOS.length}>
                    Paso siguiente →
                  </button>
                </>
              )}
              <button className="boton" onClick={() => { setAutomatico(false); dispatch({ tipo: 'reiniciar' }); }}>
                Reiniciar armado
              </button>
              {!libre && (
                <button className="boton" onClick={() => setAutomatico(!automatico)}>
                  {automatico ? 'Detener' : 'Completar automáticamente'}
                </button>
              )}
            </div>
          </div>

          <aside className="panel-info" aria-label="Información">
            {!libre && (
              <div className="info-paso">
                <p><strong>Qué hacer:</strong> {paso.instruccion}</p>
                <p><strong>Por qué:</strong> {paso.explicacion}</p>
                {paso.errorComun && <p className="error-comun"><strong>Error común:</strong> {paso.errorComun}</p>}
                <ul className="tareas">
                  {tareasDelPaso(e.paso).map((t) => (
                    <li key={t.id} className={t.hecha(e) ? 'tarea-hecha' : sig?.id === t.id ? 'tarea-siguiente' : undefined}>
                      <span className="tarea-marca" aria-hidden="true">{t.hecha(e) ? '✓' : sig?.id === t.id ? '→' : ''}</span>
                      <span>{t.texto}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {libre && (
              <div className="info-paso">
                <p>Arma en cualquier orden y prueba las piezas de prueba. La pestaña Compatibilidad muestra el estado de las 10 reglas en vivo.</p>
                <p className="nota">Ranuras de memoria ocupadas: {RANURAS_RAM.filter((r) => e.piezas[r]).join(', ') || 'ninguna'} · SSD: {RANURAS_M2.find((r) => e.piezas[r])?.replace('M2_', 'M.2_') ?? 'sin instalar'}</p>
              </div>
            )}
            <div className="secundario">
              <FichaComponente c={componente(fichaId as IdComponente)} />
            </div>
          </aside>
        </div>
      </section>
      <DragOverlay dropAnimation={null}>
        {arrastrando ? (
          <div className="arrastre">
            <IconoPieza id={arrastrando} tam={34} />
            {items.find((i) => i.id === arrastrando)?.texto ?? arrastrando}
          </div>
        ) : null}
      </DragOverlay>
      <div ref={mini} className="arrastre-mini" hidden aria-hidden="true">
        {arrastrando && <IconoPieza id={arrastrando} tam={22} />}
      </div>
    </DndContext>
  );
}
