import { NO_ESPECIFICADO, PIEZA_DE_PRUEBA, type Componente } from '../data/componentes';
import { formatoCOP } from '../logic/formato';
import { IconoPieza } from './IconoPieza';

/** Todos los datos de una pieza (sección 4): especificaciones, precio, tienda, otra cotización y justificación. */
export function FichaComponente({ c, compacta = false }: { c: Componente; compacta?: boolean }) {
  return (
    <article className={`ficha${c.prueba ? ' ficha-prueba' : ''}`}>
      <header className="ficha-cabeza">
        <IconoPieza id={c.id} tam={52} />
        <div>
          <p className="ficha-tipo">
            {c.componente}
            {c.bloque ? ` · bloque ${c.bloque}` : ''}
          </p>
          <h3>{c.referencia}</h3>
          {c.prueba && <p className="ficha-aviso">{PIEZA_DE_PRUEBA}</p>}
        </div>
      </header>
      <p className="ficha-especificaciones">{c.especificaciones}</p>
      {c.prueba ? (
        <p>
          <strong>Por qué es incompatible:</strong> {c.motivoPrueba}
        </p>
      ) : (
        <dl className="ficha-precio">
          <dt>Precio</dt>
          <dd className="precio">{c.precio !== undefined ? formatoCOP(c.precio) : NO_ESPECIFICADO}</dd>
          <dt>Tienda</dt>
          <dd>{c.tienda ?? NO_ESPECIFICADO}</dd>
          <dt>Otra cotización</dt>
          <dd>{c.otraCotizacion ?? '—'}</dd>
        </dl>
      )}
      {!compacta && c.justificacion && (
        <div className="ficha-justificacion">
          <h4>¿Por qué esta pieza?</h4>
          <p>{c.justificacion}</p>
        </div>
      )}
    </article>
  );
}
