import { COMPONENTES, FECHA_PRECIOS } from '../data/componentes';
import { BLOQUES } from '../data/presupuesto';
import { FichaComponente } from '../components/FichaComponente';

export function Componentes({ mostrarPruebas }: { mostrarPruebas: boolean }) {
  return (
    <section>
      <h2>Componentes</h2>
      <p className="nota">{FECHA_PRECIOS}</p>
      {BLOQUES.map(({ bloque, concepto }) => (
        <div key={bloque}>
          <h3 className="titulo-bloque">
            Bloque {bloque} — {concepto}
          </h3>
          <div className="rejilla-fichas">
            {COMPONENTES.filter((c) => !c.prueba && c.bloque === bloque).map((c) => (
              <FichaComponente key={c.id} c={c} />
            ))}
          </div>
        </div>
      ))}
      {mostrarPruebas && (
        <div className="secundario">
          <h3 className="titulo-bloque">Piezas de prueba (solo modo libre)</h3>
          <div className="rejilla-fichas">
            {COMPONENTES.filter((c) => c.prueba).map((c) => (
              <FichaComponente key={c.id} c={c} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
