import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { ALTO, ANCHO, type Zona } from './zonas';

interface PropsZona {
  zona: Zona;
  destacada: boolean;
  onZona: (id: string) => void;
  hayAlgoElegido: boolean;
}

/** Zona de destino: se suelta encima (arrastrar) o se hace clic / Enter (alternativa al arrastre). */
function ZonaBoton({ zona, destacada, onZona, hayAlgoElegido }: PropsZona) {
  const { setNodeRef, isOver } = useDroppable({ id: zona.id });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`zona${destacada ? ' zona-destacada' : ''}${isOver ? ' zona-encima' : ''}${hayAlgoElegido ? ' zona-lista' : ''}`}
      style={{
        left: `${(zona.x / ANCHO) * 100}%`,
        top: `${(zona.y / ALTO) * 100}%`,
        width: `${(zona.w / ANCHO) * 100}%`,
        height: `${(zona.h / ALTO) * 100}%`,
      }}
      onClick={() => onZona(zona.id)}
      data-zona={zona.id}
      aria-label={`Zona: ${zona.etiqueta}`}
      title={zona.etiqueta}
    >
      <span className="zona-etiqueta">{zona.etiqueta}</span>
    </button>
  );
}

interface Props {
  titulo: string;
  zonas: Zona[];
  /** Zonas que se muestran como destino (las del paso actual). */
  activas: string[];
  /** Zonas resaltadas (la siguiente tarea). */
  destacadas: string[];
  onZona: (id: string) => void;
  hayAlgoElegido: boolean;
  children: ReactNode;
}

export function Escena({ titulo, zonas, activas, destacadas, onZona, hayAlgoElegido, children }: Props) {
  return (
    <figure className="escena" aria-label={titulo}>
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="escena-dibujo" role="img" aria-label={`${titulo} (esquema, no a escala)`}>
        {children}
      </svg>
      {zonas
        .filter((z) => activas.includes(z.id))
        .map((z) => (
          <ZonaBoton key={z.id} zona={z} destacada={destacadas.includes(z.id)} onZona={onZona} hayAlgoElegido={hayAlgoElegido} />
        ))}
      <figcaption className="escena-pie">{titulo} · esquema, no a escala</figcaption>
    </figure>
  );
}
