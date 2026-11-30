import { BLOQUES, ADOBE } from '../data/presupuesto';
import { FECHA_PRECIOS } from '../data/componentes';
import { calculoAdobe, coherencia, costoAdobe, piezasDelBloque, sumaDelBloque, sumaTotal, totales } from '../logic/presupuesto';
import { formatoCOP } from '../logic/formato';

export function Presupuesto() {
  const t = totales();
  return (
    <section>
      <h2>Presupuesto</h2>
      <table className="tabla tabla-angosta">
        <thead>
          <tr>
            <th>Bloque</th>
            <th>Concepto</th>
            <th className="num">Valor</th>
          </tr>
        </thead>
        <tbody>
          {BLOQUES.map(({ bloque, concepto }) => (
            <tr key={bloque}>
              <td>{bloque}</td>
              <td>{concepto}</td>
              <td className="num">{formatoCOP(t[bloque])}</td>
            </tr>
          ))}
          <tr className="fila-total">
            <td>A + B + D</td>
            <td>Estación lista para trabajar</td>
            <td className="num">{formatoCOP(t.estacion)}</td>
          </tr>
          <tr className="fila-total">
            <td>A + B + C + D</td>
            <td>Inversión total recomendada</td>
            <td className="num">{formatoCOP(t.total)}</td>
          </tr>
        </tbody>
      </table>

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
      <table className="tabla secundario">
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
                <td>{c.referencia}</td>
                <td className="num">{c.precio !== undefined ? formatoCOP(c.precio) : 'No especificado'}</td>
                <td>{c.tienda ?? 'No especificado'}</td>
                <td>{c.otraCotizacion ?? '—'}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </section>
  );
}
