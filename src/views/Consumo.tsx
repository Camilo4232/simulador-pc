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
      <div className="cifras">
        <div className="cifra">
          <p className="cifra-titulo">Procesador (PPT)</p>
          <p className="cifra-valor">{c.cpuW} W</p>
          <p className="cifra-detalle">{componente('cpu').referencia}</p>
        </div>
        <div className="cifra">
          <p className="cifra-titulo">Tarjeta gráfica</p>
          <p className="cifra-valor">{c.gpuW} W</p>
          <p className="cifra-detalle">{mejoraGpu ? MEJORA_GPU.nombre : 'RTX 5060'}</p>
        </div>
        <div className="cifra">
          <p className="cifra-titulo">Reserva</p>
          <p className="cifra-valor">{c.reservaW} W</p>
          <p className="cifra-detalle">Placa, memoria, SSD, 5 ventiladores y USB</p>
        </div>
        <div className="cifra cifra-destacada">
          <p className="cifra-titulo">Consumo máximo estimado</p>
          <p className="cifra-valor">{c.totalW} W</p>
          <p className="cifra-detalle">Fuente de {c.fuenteW} W</p>
        </div>
        <div className={`cifra ${malo ? 'cifra-incompatible' : 'cifra-cumple'}`}>
          <p className="cifra-titulo">Carga de la fuente</p>
          <p className="cifra-valor">{formatoPorcentaje(c.carga)}</p>
          <p className="cifra-detalle">{malo ? `${c.fuenteW} W < ${c.gpuRecomendadaW} W recomendados` : `≥ ${c.gpuRecomendadaW} W recomendados para la GPU`}</p>
        </div>
      </div>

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
        Carga de la fuente de {c.fuenteW} W: <strong>{formatoPorcentaje(c.carga)}</strong> · la línea marca el 50 %
      </p>
      <p className="nota">{NOTA_EFICIENCIA}</p>

      <div className="controles tarjeta secundario">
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
