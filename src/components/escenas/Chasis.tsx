import type { ArmadoEstado } from '../../logic/armado';
import { componente, type IdComponente } from '../../data/componentes';
import { C, Cable, Caja, EnZona, Ventilador, centro, porId } from './dibujo';
import { CHASIS } from './zonas';

const Z = porId(CHASIS);

function corto(id: string | undefined): string {
  if (!id) return '';
  const c = componente(id as IdComponente);
  return c.prueba ? `${c.referencia} (prueba)` : c.referencia;
}

/** Chasis abierto, vista lateral (pasos 6 a 11). Atrás a la izquierda, frente a la derecha. Esquema, no a escala. */
export function Chasis({ e, libre }: { e: ArmadoEstado; libre: boolean }) {
  const placa = e.piezas['chasis-placa'] === 'board';
  const gpuLugar = e.piezas.PCIE_SUP ? 'PCIE_SUP' : e.piezas.PCIE_INF ? 'PCIE_INF' : null;
  const gpuZona = gpuLugar ? Z[gpuLugar] : undefined;
  const ordenados = !!e.flags.organizar;
  const fuente = e.piezas['chasis-fuente'];
  const [fx, fy] = [Z['chasis-fuente']!.x + 260, Z['chasis-fuente']!.y + 20];
  return (
    <g>
      <rect x={0} y={0} width={1000} height={625} fill={C.mesa} />
      {/* Chasis */}
      <rect x={100} y={20} width={800} height={585} fill="#f8f8f8" stroke={C.linea} strokeWidth={4} rx={8} />
      <text x={890} y={40} fontSize={13} textAnchor="end">Corsair FRAME 4000D RS · frente →</text>
      <text x={110} y={40} fontSize={13}>← atrás</text>
      {/* Cubierta de la fuente */}
      <rect x={110} y={480} width={780} height={115} fill="#e2e2e2" stroke={C.linea} />
      {/* Tapas de los slots (atrás) */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={110} y={300 + i * 30} width={30} height={22} fill={e.flags.tapas && i < 2 ? '#f8f8f8' : C.pieza} stroke={C.linea} strokeDasharray={e.flags.tapas && i < 2 ? '3 3' : undefined} />
      ))}
      <text x={125} y={295} fontSize={11} textAnchor="middle">slots</text>
      {/* Ventiladores frontales RS120 */}
      {[130, 270, 410].map((y) => <Ventilador key={y} cx={830} cy={y} r={55} />)}
      <text x={830} y={470} fontSize={12} textAnchor="middle">3 × RS120</text>
      {/* Separadores */}
      {!placa && [[175, 85], [575, 85], [175, 300], [575, 300], [175, 450], [575, 450], [380, 85], [380, 450]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={6} fill={e.flags.separadores ? C.piezaOscura : '#fff'} stroke={C.linea} strokeWidth={2} />
      ))}
      {!placa && e.flags.separadores && <text x={375} y={270} textAnchor="middle" fontSize={14}>Separadores micro-ATX verificados</text>}

      {placa && (
        <g>
          <rect x={150} y={60} width={450} height={410} fill={C.placa} stroke={C.placaBorde} strokeWidth={3} rx={5} />
          <text x={590} y={462} fontSize={11} textAnchor="end">placa micro-ATX</text>
          <EnZona z={Z.EPS8} fill={C.pieza} texto="EPS 8" tam={11} />
          <EnZona z={Z.CPU_FAN} fill={C.piezaOscura} texto="CPU_FAN" tam={10} colorTexto="#fff" />
          <EnZona z={Z.ATX24} fill={C.pieza} texto="24" tam={12} />
          <EnZona z={Z.PCIE_SUP} fill="#b8b8b8" texto={gpuLugar === 'PCIE_SUP' ? '' : 'PCIe 5.0 ×16'} tam={11} />
          <EnZona z={Z.PCIE_INF} fill="#c9c9c9" texto={gpuLugar === 'PCIE_INF' ? '' : 'PCIe inferior'} tam={11} />
          {(['AUDIO', 'USBC', 'USB3', 'CHA_FAN', 'PANEL'] as const).map((k) => (
            <EnZona key={k} z={Z[k]} fill={C.pieza} texto={Z[k]?.etiqueta} tam={10} />
          ))}
          {/* Disipador y memoria vistos de lado */}
          <rect x={215} y={100} width={150} height={150} fill="#8f8f8f" stroke={C.linea} rx={5} />
          <Ventilador cx={290} cy={175} r={55} />
          <text x={290} y={262} fontSize={11} textAnchor="middle">{corto(e.piezas.disipador)}</text>
          {[400, 418, 436, 454].map((x, i) => (
            <rect key={x} x={x} y={100} width={12} height={190} fill={i % 2 === 1 ? C.piezaOscura : '#b0b0b0'} stroke={C.linea} />
          ))}
          <text x={430} y={305} fontSize={11} textAnchor="middle">RAM</text>
        </g>
      )}

      {/* Fuente */}
      {fuente && Z['chasis-fuente'] && (
        <g>
          <EnZona z={Z['chasis-fuente']} fill={C.piezaOscura} texto={corto(fuente)} tam={14} colorTexto="#fff" />
          <text x={Z['chasis-fuente'].x + 150} y={Z['chasis-fuente'].y + 80} fontSize={11} fill="#fff" textAnchor="middle">ventilador hacia abajo ↓</text>
        </g>
      )}
      {/* Cables de la fuente */}
      {e.cables['cable-24'] && <Cable x1={fx} y1={fy} x2={centro(Z.ATX24)[0]} y2={centro(Z.ATX24)[1]} grosor={ordenados ? 5 : 7} />}
      {e.cables['cable-eps'] && <Cable x1={fx - 100} y1={fy} x2={centro(Z.EPS8)[0]} y2={centro(Z.EPS8)[1]} grosor={ordenados ? 4 : 6} />}
      {e.cables['cable-pcie8'] && gpuZona && <Cable x1={fx + 20} y1={fy} x2={centro(Z.GPU8)[0]} y2={centro(Z.GPU8)[1]} grosor={ordenados ? 4 : 6} />}
      {/* Cables del panel frontal */}
      {(['cable-power', 'cable-usb3', 'cable-usbc', 'cable-audio', 'cable-fans'] as const).map((k) => {
        const destino = e.cables[k];
        if (!destino) return null;
        const [x2, y2] = centro(Z[destino]);
        return <Cable key={k} x1={770} y1={k === 'cable-fans' ? 420 : 460} x2={x2} y2={y2} grosor={ordenados ? 2 : 3} />;
      })}
      {!ordenados && Object.keys(e.cables).length > 2 && (
        <path d="M 620 200 q 60 40 0 80 q -60 40 0 80" stroke={C.cable} strokeWidth={3} fill="none" strokeDasharray="6 4" />
      )}

      {/* Tarjeta gráfica */}
      {gpuZona && (
        <g>
          <rect x={gpuZona.x} y={gpuZona.y - 28} width={330} height={56} fill={C.piezaOscura} stroke={C.linea} rx={4} />
          <text x={gpuZona.x + 160} y={gpuZona.y + 4} fontSize={13} fill="#fff" textAnchor="middle">{corto(e.piezas[gpuLugar!])}</text>
          {gpuLugar === 'PCIE_SUP' && <EnZona z={Z.GPU8} fill="#e0e0e0" texto="8 pines" tam={10} />}
          {e.flags.brazo && <rect x={gpuZona.x + 290} y={gpuZona.y + 28} width={10} height={480 - gpuZona.y - 28} fill={C.pieza} stroke={C.linea} />}
          {e.flags.tornillos && <circle cx={125} cy={gpuZona.y} r={6} fill={C.linea} />}
        </g>
      )}

      {/* Paneles */}
      {!libre && !e.flags.paneles && (
        <g>
          <rect x={100} y={20} width={800} height={585} fill="#bdbdbd" fillOpacity={0.55} stroke={C.linea} strokeWidth={4} rx={8} />
          <text x={500} y={300} fontSize={26} textAnchor="middle">Panel lateral puesto</text>
        </g>
      )}
      {e.flags.cerrar && (
        <g>
          <rect x={100} y={20} width={800} height={585} fill="#bdbdbd" fillOpacity={0.35} stroke={C.linea} strokeWidth={4} rx={8} />
          <Caja x={340} y={270} w={320} h={60} fill="#ffffff" texto="Paneles cerrados" tam={22} />
        </g>
      )}
    </g>
  );
}
