import { useState } from 'react';
import { componente, type IdComponente } from '../data/componentes';
import { evaluar, MONTAJE_DISENO, type Montaje, type RanuraM2, type RanuraPcie, type RanuraRam, type SalidaVideo } from '../logic/compatibilidad';
import { EtiquetaEstado } from '../components/Estado';

interface Props {
  /** Lo que está instalado en el simulador de armado. */
  montaje: Montaje;
  /** En modo libre se pueden probar las piezas de prueba. */
  libre: boolean;
}

type Origen = 'armado' | 'probador';

const RAM_OPCIONES: { valor: string; texto: string; ranuras: RanuraRam[] }[] = [
  { valor: 'A2B2', texto: 'A2 y B2 (como indica el manual)', ranuras: ['A2', 'B2'] },
  { valor: 'A1B1', texto: 'A1 y B1', ranuras: ['A1', 'B1'] },
  { valor: '4', texto: 'Cuatro módulos (A1, A2, B1, B2)', ranuras: ['A1', 'A2', 'B1', 'B2'] },
];

export function Compatibilidad({ montaje, libre }: Props) {
  const [origen, setOrigen] = useState<Origen>('armado');
  const [cpu, setCpu] = useState<IdComponente>('cpu');
  const [ram, setRam] = useState<IdComponente>('ram');
  const [ramRanuras, setRamRanuras] = useState('A2B2');
  const [ssd, setSsd] = useState<RanuraM2>('M2_1');
  const [gpu, setGpu] = useState<RanuraPcie>('superior');
  const [cooler, setCooler] = useState<IdComponente>('cooler');
  const [psu, setPsu] = useState<IdComponente>('psu');
  const [monitor, setMonitor] = useState<SalidaVideo>('gpu');

  const probado: Montaje = {
    ...MONTAJE_DISENO,
    cpu, cooler, psu,
    ram: { id: ram, ranuras: RAM_OPCIONES.find((o) => o.valor === ramRanuras)?.ranuras ?? ['A2', 'B2'] },
    ssd: { id: 'ssd', ranura: ssd },
    gpu: { id: 'gpu', ranura: gpu },
    monitor: { id: 'monitor', salida: monitor },
  };
  const reglas = evaluar(origen === 'armado' ? montaje : probado);

  const opcion = (id: IdComponente) => (
    <option key={id} value={id}>
      {componente(id).referencia}
      {componente(id).prueba ? ' (pieza de prueba)' : ''}
    </option>
  );

  return (
    <section>
      <h2>Compatibilidad</h2>
      <div className="selector-origen" role="radiogroup" aria-label="Qué configuración evaluar">
        <label>
          <input type="radio" checked={origen === 'armado'} onChange={() => setOrigen('armado')} /> Lo instalado en
          el armado
        </label>
        <label>
          <input type="radio" checked={origen === 'probador'} onChange={() => setOrigen('probador')} /> Probar
          combinaciones
        </label>
      </div>

      {origen === 'probador' && (
        <div className="probador secundario">
          <label>
            Procesador
            <select value={cpu} onChange={(e) => setCpu(e.target.value as IdComponente)}>
              {opcion('cpu')}
              {libre && opcion('test-cpu-intel')}
            </select>
          </label>
          <label>
            Memoria
            <select value={ram} onChange={(e) => setRam(e.target.value as IdComponente)}>
              {opcion('ram')}
              {libre && opcion('test-ram-ddr4')}
            </select>
          </label>
          <label>
            Ranuras de memoria
            <select value={ramRanuras} onChange={(e) => setRamRanuras(e.target.value)}>
              {RAM_OPCIONES.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ranura del SSD
            <select value={ssd} onChange={(e) => setSsd(e.target.value as RanuraM2)}>
              <option value="M2_1">M.2_1 (PCIe 5.0)</option>
              <option value="M2_2">M.2_2 (PCIe 4.0)</option>
              <option value="M2_3">M.2_3 (PCIe 4.0)</option>
            </select>
          </label>
          <label>
            Ranura de la GPU
            <select value={gpu} onChange={(e) => setGpu(e.target.value as RanuraPcie)}>
              <option value="superior">PCIe 5.0 ×16 superior</option>
              <option value="inferior">PCIe inferior</option>
            </select>
          </label>
          <label>
            Disipador
            <select value={cooler} onChange={(e) => setCooler(e.target.value as IdComponente)}>
              {opcion('cooler')}
              {libre && opcion('test-cooler-alto')}
            </select>
          </label>
          <label>
            Fuente
            <select value={psu} onChange={(e) => setPsu(e.target.value as IdComponente)}>
              {opcion('psu')}
              {libre && opcion('test-psu-450')}
            </select>
          </label>
          <label>
            Monitor conectado a
            <select value={monitor} onChange={(e) => setMonitor(e.target.value as SalidaVideo)}>
              <option value="gpu">DisplayPort de la tarjeta gráfica</option>
              <option value="placa">Salida de video de la placa</option>
            </select>
          </label>
          {!libre && <p className="nota">Las piezas de prueba aparecen en el modo libre.</p>}
        </div>
      )}

      <div className="cifras">
        {(['cumple', 'advertencia', 'incompatible', 'pendiente'] as const).map((est) => (
          <div key={est} className={`cifra cifra-${est}`}>
            <p className="cifra-titulo">{{ cumple: 'Cumplen', advertencia: 'Advertencias', incompatible: 'Incompatibles', pendiente: 'Pendientes' }[est]}</p>
            <p className="cifra-valor">{reglas.filter((r) => r.estado === est).length} <small style={{ fontSize: '0.5em', fontWeight: 400 }}>de 10</small></p>
          </div>
        ))}
      </div>

      <div className="contenedor-tabla">
      <table className="tabla">
        <thead>
          <tr>
            <th>#</th>
            <th>Regla</th>
            <th>Requisito</th>
            <th>Valor</th>
            <th>Estado</th>
            <th>Explicación</th>
          </tr>
        </thead>
        <tbody>
          {reglas.map((r) => (
            <tr key={r.id} className={`fila-${r.estado}`}>
              <td>{r.id}</td>
              <td>{r.nombre}</td>
              <td>{r.requisito}</td>
              <td>{r.valor}</td>
              <td>
                <EtiquetaEstado estado={r.estado} />
              </td>
              <td>{r.explicacion}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
