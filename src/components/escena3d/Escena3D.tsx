import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDroppable } from '@dnd-kit/core';
import type { ArmadoEstado } from '../../logic/armado';
import type { Escena3DId, Mundo } from './mundo';

/** Lo que el resto de la app puede pedirle a la vista 3D. */
export interface ControlEscena3D {
  zonaEn: (x: number, y: number) => string | null;
  resaltar: (x: number | null, y: number | null) => void;
  enfocar: (zona: string) => boolean;
  puntoDeZona: (zona: string) => { x: number; y: number } | null;
}

interface Props {
  e: ArmadoEstado;
  escena: Escena3DId;
  activas: string[];
  destacadas: string[];
  hayAlgoElegido: boolean;
  onZona: (id: string) => void;
  control: React.MutableRefObject<ControlEscena3D | null>;
  /** Si el navegador no tiene WebGL, se vuelve al dibujo 2D. */
  onSinWebGL: () => void;
  /** Lo que se ve dentro de la pantalla del monitor 3D (la BIOS), como HTML con sus botones. */
  pantalla?: ReactNode;
}

/** Id del área que recibe lo que se arrastra desde el inventario hacia la vista 3D. */
export const ID_ESCENA_3D = 'escena-3d';

export function Escena3D({ e, escena, activas, destacadas, hayAlgoElegido, onZona, control, onSinWebGL, pantalla }: Props) {
  const lienzo = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const mundo = useRef<Mundo | null>(null);
  const alZona = useRef(onZona);
  const [listo, setListo] = useState(false);
  const [pantallaDom, setPantallaDom] = useState<HTMLDivElement | null>(null);
  const { setNodeRef } = useDroppable({ id: ID_ESCENA_3D });
  alZona.current = onZona;

  // El mundo se crea una vez; si falla (sin WebGL), se vuelve al 2D
  useEffect(() => {
    let vivo = true;
    let creado: Mundo | null = null;
    import('./mundo')
      .then(({ Mundo }) => {
        if (!vivo || !lienzo.current || !capa.current) return;
        try {
          creado = new Mundo(lienzo.current, capa.current, (z) => alZona.current(z));
        } catch {
          onSinWebGL();
          return;
        }
        mundo.current = creado;
        control.current = {
          zonaEn: (x, y) => creado?.zonaEn(x, y) ?? null,
          resaltar: (x, y) => creado?.resaltar(x, y),
          enfocar: (z) => creado?.enfocar(z) ?? false,
          puntoDeZona: (z) => creado?.puntoDeZona(z) ?? null,
        };
        // Para las pruebas en navegador (pruebas-navegador/recorrido.mjs --3d): dónde queda cada zona en pantalla
        (window as unknown as { __escena3d?: ControlEscena3D | null }).__escena3d = control.current;
        setPantallaDom(creado.pantallaDom);
        setListo(true);
      })
      .catch(() => onSinWebGL());
    return () => {
      vivo = false;
      creado?.destruir();
      mundo.current = null;
      control.current = null;
      (window as unknown as { __escena3d?: ControlEscena3D | null }).__escena3d = null;
    };
    // Se monta una sola vez: los cambios de estado llegan por actualizar()
  }, []);

  useEffect(() => {
    mundo.current?.actualizar({ e, escena, activas, destacadas, hayAlgoElegido });
  }, [e, escena, activas, destacadas, hayAlgoElegido, listo]);

  return (
    <div className="escena-3d" ref={setNodeRef}>
      <div className="escena-3d-lienzo" ref={lienzo} />
      <div className="escena-3d-etiquetas" ref={capa} aria-hidden="true" />
      {!listo && <p className="escena-3d-cargando">Cargando la vista 3D…</p>}
      <p className="escena-3d-ayuda">Arrastra para girar · rueda para acercar · clic en la zona verde</p>
      {pantallaDom && pantalla ? createPortal(pantalla, pantallaDom) : null}
    </div>
  );
}
