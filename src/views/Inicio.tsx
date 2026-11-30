import type { Modo } from '../App';

interface Props {
  empezar: (modo: Modo) => void;
}

export function Inicio({ empezar }: Props) {
  return (
    <section className="inicio">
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
    </section>
  );
}
