import { Bios } from '../components/escenas/Bios';
import { puedeEncender, type Accion, type ArmadoEstado } from '../logic/armado';

interface Props {
  e: ArmadoEstado;
  dispatch: (a: Accion) => void;
  irAlArmado: () => void;
}

/** Pestaña Encendido (sección 9): el mismo POST y BIOS del armado. Solo con el armado completo y las reglas cumpliendo. */
export function Encendido({ e, dispatch, irAlArmado }: Props) {
  const p = puedeEncender(e);
  return (
    <section>
      <h2>Encendido y BIOS</h2>
      {!e.flags.encendido && (
        <div className="encendido-estado">
          <p className={p.ok ? undefined : 'texto-incompatible'}>
            {p.ok ? 'Todo listo: el armado está completo y las reglas cumplen.' : p.motivo}
          </p>
          {p.ok && p.aviso && <p className="mensaje mensaje-advertencia">Advertencia: {p.aviso}</p>}
          <div className="navegacion">
            <button className="boton boton-principal" disabled={!p.ok} onClick={() => dispatch({ tipo: 'hacer', id: 'encender' })}>
              Botón de encendido
            </button>
            <button className="boton" onClick={irAlArmado}>Ir al armado</button>
          </div>
        </div>
      )}
      {e.flags.encendido && <Bios e={e} dispatch={dispatch} rapido={false} />}
    </section>
  );
}
