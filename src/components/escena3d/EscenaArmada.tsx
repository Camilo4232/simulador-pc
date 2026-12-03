import { useEffect, useMemo, useRef, useState } from 'react';
import { estadoArmadoCompleto } from '../../logic/armado';
import type { Mundo, PiezaArmada } from './mundo';

interface Props {
  /** Pieza señalada (o null: vista general). */
  pieza: PiezaArmada | null;
  /** Texto de la etiqueta que aparece sobre la pieza señalada. */
  etiqueta: string;
  /** Clic sobre una pieza en el 3D (null: clic en el vacío). */
  onPieza: (id: PiezaArmada | null) => void;
  /** Si el navegador no tiene WebGL. */
  onSinWebGL: () => void;
}

/** El puesto de trabajo completamente armado en 3D, para señalar dónde va cada pieza. */
export function EscenaArmada({ pieza, etiqueta, onPieza, onSinWebGL }: Props) {
  const lienzo = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const mundo = useRef<Mundo | null>(null);
  const alPieza = useRef(onPieza);
  alPieza.current = onPieza;
  const [listo, setListo] = useState(false);
  const e = useMemo(estadoArmadoCompleto, []);
  const [aTraves, setATraves] = useState(true);

  useEffect(() => {
    let vivo = true;
    let creado: Mundo | null = null;
    import('./mundo')
      .then(({ Mundo }) => {
        if (!vivo || !lienzo.current || !capa.current) return;
        try {
          creado = new Mundo(lienzo.current, capa.current, () => {});
        } catch {
          onSinWebGL();
          return;
        }
        mundo.current = creado;
        creado.actualizar({ e, escena: 'escritorio', activas: [], destacadas: [], hayAlgoElegido: false, explorar: true });
        creado.explorarPiezas((id) => alPieza.current(id));
        (window as unknown as { __escenaArmada?: Mundo | null }).__escenaArmada = creado;
        setListo(true);
      })
      .catch(() => onSinWebGL());
    return () => {
      vivo = false;
      creado?.destruir();
      mundo.current = null;
      (window as unknown as { __escenaArmada?: Mundo | null }).__escenaArmada = null;
    };
    // Se monta una sola vez: el equipo armado no cambia
  }, []);

  useEffect(() => {
    mundo.current?.marcarPieza(pieza, etiqueta);
  }, [pieza, etiqueta, listo]);

  useEffect(() => {
    mundo.current?.ponerRayosX(aTraves);
  }, [aTraves, listo]);

  return (
    <div className="escena-3d escena-armada">
      <div className="escena-3d-lienzo" ref={lienzo} />
      <div className="escena-3d-etiquetas" ref={capa} aria-hidden="true" />
      {!listo && <p className="escena-3d-cargando">Cargando el equipo armado…</p>}
      <p className="escena-3d-ayuda">Arrastra para girar · rueda para acercar · clic en una pieza para ver qué es</p>
      {listo && (
        <div className="escena-3d-opciones">
          {pieza && (
            <button type="button" className="escena-3d-opcion" onClick={() => onPieza(null)}>
              Vista general
            </button>
          )}
          <button type="button" className={`escena-3d-opcion${aTraves ? ' activa' : ''}`} aria-pressed={aTraves} onClick={() => setATraves((v) => !v)}
            title="La cara de la torre que mira hacia ti se vuelve transparente">
            <span className="escena-3d-opcion-marca" aria-hidden="true">{aTraves ? '✓' : ''}</span>
            Ver a través de la torre
          </button>
        </div>
      )}
    </div>
  );
}
