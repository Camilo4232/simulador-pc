import { calcularConsumo } from '../logic/consumo';
import { formatoPorcentaje } from '../logic/formato';
import { MEJORA_GPU, NOTA_EFICIENCIA } from '../data/consumo';
import { componente, type IdComponente } from '../data/componentes';

interface Props {
  mejoraGpu: boolean;
  setMejoraGpu: (v: boolean) => void;
  /** Fuente instalada en el armado (en modo libre puede ser la de prueba). */
  fuente: IdComponente;
  libre: boolean;
  setFuente: (id: IdComponente) => void;
}

export function Consumo({ mejoraGpu, setMejoraGpu, fuente, libre, setFuente }: Props) {
  const c = calcularConsumo({ mejoraGpu, fuente });
  const pct = Math.min(c.carga, 1);
  const malo = !c.fuenteSuficiente;
  return (
    <section>
      <h2>Consumo eléctrico</h2>
      <table className="tabla tabla-angosta">
        <tbody>
          <tr>
            <td>Procesador (PPT)</td>
            <td className="num">{c.cpuW} W</td>
          </tr>
          <tr>
            <td>Tarjeta gráfica{mejoraGpu ? ` (${MEJORA_GPU.nombre})` : ''}</td>
            <td className="num">{c.gpuW} W</td>
          </tr>
          <tr>
            <td>Placa, memoria, SSD, 5 ventiladores y USB (reserva)</td>
            <td className="num">{c.reservaW} W</td>
          </tr>
        </tbody>
      </table>

      <div className="calculos">
        {c.lineas.map((l) => (
          <p key={l} className={malo && l.includes('<') ? 'texto-incompatible' : undefined}>
            {l}
          </p>
        ))}
      </div>

      <div className="barra" role="img" aria-label={`Carga de la fuente: ${formatoPorcentaje(c.carga)}`}>
        <div className={`barra-relleno${malo ? ' barra-mala' : ''}`} style={{ width: `${pct * 100}%` }} />
        <div className="barra-marca" style={{ left: '50%' }} title="50 %" />
      </div>
      <p className="barra-leyenda">
        Carga de la fuente de {c.fuenteW} W: {formatoPorcentaje(c.carga)} · marca en el 50 %
      </p>
      <p className="nota">{NOTA_EFICIENCIA}</p>

      <div className="controles secundario">
        <label className="interruptor">
          <input type="checkbox" checked={mejoraGpu} onChange={(e) => setMejoraGpu(e.target.checked)} />
          Simular mejora a {MEJORA_GPU.nombre} ({MEJORA_GPU.consumoW} W)
        </label>
        {libre && (
          <label className="interruptor">
            <input
              type="checkbox"
              checked={fuente === 'test-psu-450'}
              onChange={(e) => setFuente(e.target.checked ? 'test-psu-450' : 'psu')}
            />
            Usar la pieza de prueba: {componente('test-psu-450').referencia}
          </label>
        )}
      </div>
    </section>
  );
}
