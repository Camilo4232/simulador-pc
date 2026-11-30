import type { ReactNode } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { PIEZA_DE_PRUEBA } from '../data/componentes';
import { IconoPieza } from './IconoPieza';

export interface ItemInventario {
  id: string;
  texto: string;
  detalle?: string;
  prueba?: boolean;
  /** Ya está puesto (en el modo libre se puede volver a mover). */
  puesto?: boolean;
  /** Se puede usar ahora (en el modo guiado, solo lo del paso actual). */
  habilitado: boolean;
  /** Es lo siguiente que toca. */
  siguiente?: boolean;
  /** Dibujo opcional (por ejemplo, la CPU girada). */
  icono?: ReactNode;
}

function Item({ item, elegido, onElegir }: { item: ItemInventario; elegido: boolean; onElegir: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id, disabled: !item.habilitado });
  return (
    <li>
      <button
        ref={setNodeRef}
        type="button"
        className={`item${elegido ? ' item-elegido' : ''}${item.siguiente ? ' item-siguiente' : ''}${item.prueba ? ' item-prueba' : ''}${isDragging ? ' item-arrastrando' : ''}`}
        disabled={!item.habilitado}
        {...listeners}
        {...attributes}
        aria-pressed={elegido}
        aria-roledescription="pieza arrastrable"
        data-pieza={item.id}
        onClick={() => onElegir(item.id)}
      >
        {item.icono ?? <IconoPieza id={item.id} />}
        <span className="item-texto">
          {item.texto}
          {item.puesto && <span className="item-puesto"> · instalada</span>}
          {item.detalle && <span className="item-detalle">{item.detalle}</span>}
          {item.prueba && <span className="item-detalle item-aviso">{PIEZA_DE_PRUEBA}</span>}
        </span>
      </button>
    </li>
  );
}

interface Props {
  items: ItemInventario[];
  elegido: string | null;
  onElegir: (id: string) => void;
}

export function Inventario({ items, elegido, onElegir }: Props) {
  return (
    <aside className="inventario" aria-label="Inventario de piezas">
      <h3>Inventario</h3>
      <p className="nota">Arrastra una pieza o un cable a su zona, o haz clic en la pieza y luego en la zona. Esc cancela.</p>
      {items.length === 0 ? (
        <p className="nota">No hay piezas para este paso.</p>
      ) : (
        <ul className="lista-inventario">
          {items.map((it) => (
            <Item key={it.id} item={it} elegido={elegido === it.id} onElegir={onElegir} />
          ))}
        </ul>
      )}
    </aside>
  );
}
