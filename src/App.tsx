import { totales } from './logic/presupuesto';
import { formatoCOP } from './logic/formato';

// Fase 1: solo comprueba que la lógica carga. Las vistas llegan en la fase 2.
export default function App() {
  const t = totales();
  return (
    <main className="contenedor">
      <h1>Simulador de armado de PC</h1>
      <p>Inversión total recomendada: {formatoCOP(t.total)}</p>
    </main>
  );
}
