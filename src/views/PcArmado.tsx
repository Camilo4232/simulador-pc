import { useCallback, useEffect, useState } from 'react';
import { EscenaArmada } from '../components/escena3d/EscenaArmada';
import type { PiezaArmada } from '../components/escena3d/mundo';
import { FichaComponente } from '../components/FichaComponente';
import { IconoPieza } from '../components/IconoPieza';
import { componente } from '../data/componentes';

interface Ubicacion {
  id: PiezaArmada;
  /** Dónde queda en el equipo armado (lo que se hizo en el paso del armado). */
  donde: string;
  /** Paso del armado en que se instala. */
  paso: number;
}

/** Piezas que se pueden señalar, agrupadas: dentro de la torre y en el escritorio. */
export const GRUPOS: { titulo: string; piezas: Ubicacion[] }[] = [
  {
    titulo: 'Dentro de la torre',
    piezas: [
      { id: 'case', paso: 6, donde: 'Es la torre entera, a la derecha del monitor. El panel de vidrio queda hacia el monitor y los puertos traseros hacia la pared.' },
      { id: 'board', paso: 7, donde: 'Parada contra la bandeja del chasis, atornillada sobre los separadores para micro-ATX. Todas las demás piezas internas se conectan a ella.' },
      { id: 'cpu', paso: 2, donde: 'En el socket AM5 de la placa, debajo del disipador (se oculta el disipador mientras está señalado). El triángulo dorado queda alineado con el del socket.' },
      { id: 'cooler', paso: 5, donde: 'Encima del procesador, con pasta térmica en medio, sobre los soportes del Freezer 36. Su ventilador va conectado a CPU_FAN.' },
      { id: 'ram', paso: 3, donde: 'Los dos módulos van en las ranuras A2 y B2, a la derecha del socket, como indica el manual de la placa para dos módulos.' },
      { id: 'ssd', paso: 4, donde: 'En la ranura M.2_1, entre el socket y la tarjeta gráfica, bajo el disipador de la M.2 (ese disipador y el del procesador se ocultan mientras está señalado).' },
      { id: 'gpu', paso: 10, donde: 'En la ranura PCIe 5.0 ×16 superior, atornillada al chasis y apoyada en el brazo antipandeo. Lleva el cable PCIe de 8 pines.' },
      { id: 'psu', paso: 8, donde: 'Abajo, en el espacio de la fuente bajo la cubierta, con el ventilador hacia abajo. De ella salen los cables de 24 pines, EPS de 8 pines y PCIe de 8 pines.' },
    ],
  },
  {
    titulo: 'En el escritorio',
    piezas: [
      { id: 'monitor', paso: 12, donde: 'En el centro del escritorio, conectado por DisplayPort a la tarjeta gráfica (no a la salida de video de la placa).' },
      { id: 'combo', paso: 12, donde: 'El teclado frente al monitor y el mouse a su derecha. Su receptor inalámbrico va en un USB trasero de la torre.' },
      { id: 'tablet', paso: 12, donde: 'A la izquierda del teclado, conectada por cable a un USB de la torre.' },
      { id: 'ups', paso: 12, donde: 'A la izquierda, sobre el escritorio. El cable de poder de la torre va a una de sus tomas con batería.' },
    ],
  },
];

const ORDEN = GRUPOS.flatMap((g) => g.piezas);

export function PcArmado() {
  const [pieza, setPieza] = useState<PiezaArmada | null>(null);
  const [sinWebGL, setSinWebGL] = useState(false);
  const elegida = ORDEN.find((p) => p.id === pieza) ?? null;
  const c = pieza ? componente(pieza) : null;

  const mover = useCallback((paso: number) => {
    setPieza((actual) => {
      const i = ORDEN.findIndex((p) => p.id === actual);
      const j = i < 0 ? (paso > 0 ? 0 : ORDEN.length - 1) : (i + paso + ORDEN.length) % ORDEN.length;
      return ORDEN[j]!.id;
    });
  }, []);

  // ← → recorren las piezas (sirve con el presentador inalámbrico); Esc vuelve a la vista general
  useEffect(() => {
    const alPulsar = (ev: KeyboardEvent) => {
      const destino = ev.target as HTMLElement | null;
      if (destino && ['INPUT', 'SELECT', 'TEXTAREA'].includes(destino.tagName)) return;
      if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
      if (ev.key === 'Escape') setPieza(null);
      else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        mover(ev.key === 'ArrowRight' ? 1 : -1);
        ev.preventDefault();
      }
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [mover]);

  return (
    <section>
      <h2 className="armado-titulo">
        <small>Equipo completo</small>
        PC armado: ¿dónde está cada pieza?
      </h2>
      <div className="armado-cuerpo pc-armado">
        <nav className="inventario" aria-label="Piezas del equipo">
          {GRUPOS.map((g) => (
            <div key={g.titulo}>
              <h3 className="inventario-titulo">{g.titulo}</h3>
              <ul className="lista-piezas-armado">
                {g.piezas.map((p) => {
                  const cp = componente(p.id);
                  const activa = pieza === p.id;
                  return (
                    <li key={p.id}>
                      <button type="button" className={`pieza-armado${activa ? ' activa' : ''}`} aria-pressed={activa}
                        onClick={() => setPieza(activa ? null : p.id)}>
                        <IconoPieza id={p.id} tam={34} />
                        <span>
                          {cp.componente}
                          <small>{cp.referencia}</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="armado-centro">
          {sinWebGL ? (
            <p className="nota">Este navegador no puede mostrar la vista 3D (no tiene WebGL). La lista y las fichas siguen disponibles.</p>
          ) : (
            <EscenaArmada pieza={pieza} etiqueta={c ? c.componente : ''} onPieza={setPieza} onSinWebGL={() => setSinWebGL(true)} />
          )}
          <p className="nota secundario">Elige una pieza en la lista o haz clic sobre ella en el 3D. Con ← → pasas a la siguiente; Esc vuelve a la vista general.</p>
        </div>
        <aside className="panel-info" aria-live="polite">
          {elegida && c ? (
            <>
              <h3>¿Dónde está?</h3>
              <p className="donde-pieza">{elegida.donde}</p>
              <p className="nota">Se instala en el paso {elegida.paso} del armado.</p>
              <FichaComponente c={c} compacta />
            </>
          ) : (
            <>
              <h3>El equipo completo</h3>
              <p>
                Así queda la estación de trabajo al terminar los 15 pasos: la torre con todas sus piezas, el monitor, el
                teclado y el mouse, la tableta y la UPS.
              </p>
              <p className="nota">Elige una pieza para resaltarla y acercar la cámara a ella.</p>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
