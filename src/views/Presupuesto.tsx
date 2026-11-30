import { BLOQUES, ADOBE } from '../data/presupuesto';
import { FECHA_PRECIOS } from '../data/componentes';
import { calculoAdobe, coherencia, costoAdobe, piezasDelBloque, sumaDelBloque, sumaTotal, totales } from '../logic/presupuesto';
import { formatoCOP } from '../logic/formato';
import { IconoPieza } from '../components/IconoPieza';

export function Presupuesto() {
  const t = totales();
  return (
    <section>
      <h2>Presupuesto</h2>
      <div className="cifras">
        {BLOQUES.map(({ bloque, concepto }) => (
          <div key={bloque} className="cifra">
            <p className="cifra-titulo">Bloque {bloque}</p>
            <p className="cifra-valor">{formatoCOP(t[bloque])}</p>
            <p className="cifra-detalle">{concepto}</p>
          </div>
        ))}
      </div>
      <div className="cifras">
        <div className="cifra cifra-destacada">
          <p className="cifra-titulo">A + B + D · Estación lista para trabajar</p>
          <p className="cifra-valor">{formatoCOP(t.estacion)}</p>
        </div>
        <div className="cifra cifra-destacada">
          <p className="cifra-titulo">A + B + C + D · Inversión total recomendada</p>
          <p className="cifra-valor">{formatoCOP(t.total)}</p>
        </div>
      </div>

      <div className="calculos">
        <p>{sumaDelBloque('A')}</p>
        <p>{sumaDelBloque('B')}</p>
        <p>{sumaDelBloque('C')}</p>
        <p>{sumaTotal()}</p>
      </div>

      <h3>Coherencia con el perfil</h3>
      <div className="calculos">
        {coherencia().map((l) => (
          <p key={l}>{l}</p>
        ))}
      </div>
      <p>
        Costo recurrente aparte: {ADOBE.descripcion}: <strong>{formatoCOP(costoAdobe())}</strong> ({calculoAdobe()}),{' '}
        {ADOBE.nota}.
      </p>

      <h3 className="secundario">Detalle y otras cotizaciones</h3>
      <p className="nota secundario">{FECHA_PRECIOS}</p>
      <div className="contenedor-tabla secundario">
        <table className="tabla">
          <thead>
            <tr>
              <th>Bloque</th>
              <th>Componente</th>
              <th>Referencia</th>
              <th className="num">Precio</th>
              <th>Tienda</th>
              <th>Otra cotización</th>
            </tr>
          </thead>
          <tbody>
            {BLOQUES.flatMap(({ bloque }) =>
              piezasDelBloque(bloque).map((c) => (
                <tr key={c.id}>
                  <td>{bloque}</td>
                  <td>{c.componente}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}>
                      <IconoPieza id={c.id} tam={28} />
                      {c.referencia}
                    </span>
                  </td>
                  <td className="num">{c.precio !== undefined ? formatoCOP(c.precio) : 'No especificado'}</td>
                  <td>{c.tienda ?? 'No especificado'}</td>
                  <td>{c.otraCotizacion ?? '—'}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
