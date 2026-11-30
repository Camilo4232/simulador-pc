import type { Modo } from '../App';
import { Escritorio } from '../components/escenas/Escritorio';
import { estadoInicial, type ArmadoEstado } from '../logic/armado';
import { totales } from '../logic/presupuesto';
import { calcularConsumo } from '../logic/consumo';
import { formatoCOP } from '../logic/formato';

interface Props {
  empezar: (modo: Modo) => void;
}

/** El escritorio terminado y encendido, para la portada. */
const ESCRITORIO_LISTO: ArmadoEstado = {
  ...estadoInicial('guiado'),
  cables: { 'cable-monitor': 'GPU_DP', tablet: 'USB_TORRE', combo: 'USB_TORRE', 'cable-torre': 'UPS' },
  flags: { encendido: true },
};

export function Inicio({ empezar }: Props) {
  const t = totales();
  const c = calcularConsumo();
  return (
    <section className="inicio">
      <div>
        <p className="inicio-materia">Arquitectura de Computadores · Ingeniería de Sistemas</p>
        <h1>Simulador de armado de PC</h1>
        <p className="inicio-subtitulo">
          Estación de trabajo de escritorio para un estudiante de diseño gráfico de la Pontificia Universidad Javeriana
          (Bogotá)
        </p>
        <dl className="inicio-datos">
          <dt>Integrantes</dt>
          <dd>Camilo Andrés Ortiz González, Esteban Cuervo y Juan David López</dd>
          <dt>Docente</dt>
          <dd>Jairzinio Barón Rodríguez</dd>
          <dt>Universidad</dt>
          <dd>Universidad de Boyacá, Tunja</dd>
        </dl>
        <div className="inicio-botones">
          <button className="boton boton-principal" onClick={() => empezar('guiado')}>
            Empezar armado guiado
          </button>
          <button className="boton" onClick={() => empezar('libre')}>
            Modo libre
          </button>
        </div>
        <p className="nota">
          Modo guiado: los 15 pasos en orden, solo con las piezas del diseño. Modo libre: cualquier orden, con piezas de
          prueba para demostrar los errores de compatibilidad. Tecla P: modo presentación.
        </p>
      </div>
      <div>
        <div className="inicio-ilustracion">
          <svg viewBox="0 0 1000 625" role="img" aria-label="La estación de trabajo armada y encendida (esquema)">
            <Escritorio e={ESCRITORIO_LISTO} />
          </svg>
        </div>
        <div className="inicio-cifras">
          <div className="cifra">
            <p className="cifra-titulo">Inversión total</p>
            <p className="cifra-valor">{formatoCOP(t.total)}</p>
          </div>
          <div className="cifra">
            <p className="cifra-titulo">Consumo máximo</p>
            <p className="cifra-valor">{c.totalW} W</p>
          </div>
          <div className="cifra">
            <p className="cifra-titulo">Pasos de armado</p>
            <p className="cifra-valor">15</p>
          </div>
        </div>
      </div>
    </section>
  );
}
