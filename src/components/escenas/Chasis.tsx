import type { ArmadoEstado } from '../../logic/armado';
import { componente, type IdComponente } from '../../data/componentes';
import { CableTrenzado, Defs, M, VentiladorFrente, curva } from './Defs';
import { Placa } from './Placa';
import { CHASIS, EN_CHASIS, GPU_EN_CHASIS, type Zona } from './zonas';

const Z: Record<string, Zona> = Object.fromEntries(CHASIS.map((z) => [z.id, z]));
const c = (id: string): [number, number] => {
  const z = Z[id]!;
  return [z.x + z.w / 2, z.y + z.h / 2];
};

function corto(id: string | undefined): string {
  if (!id) return '';
  const k = componente(id as IdComponente);
  return k.prueba ? `${k.referencia} (prueba)` : k.referencia;
}

/** Tarjeta gráfica vista de canto (el lado con la marca), entrando en su ranura. */
function Gpu({ y, nombre }: { y: number; nombre: string }) {
  const x = 186;
  const { largo, grosor } = GPU_EN_CHASIS;
  return (
    <g filter={M.sombra}>
      <rect x={x} y={y - 12} width={largo} height={grosor} rx={8} fill={M.oscuro} stroke="#0c0d0f" strokeWidth={2} />
      <rect x={x + 6} y={y - 8} width={largo - 12} height={10} rx={3} fill={M.metalOscuro} />
      {/* rejilla de las aspas que asoman por el canto */}
      <rect x={x + 30} y={y + 12} width={largo - 120} height={grosor - 32} rx={4} fill={M.rejilla} opacity={0.9} />
      <text x={x + 40} y={y + grosor - 26} fontSize={13} fill="#e6e8ea" fontWeight={700}>{nombre}</text>
      {/* soporte metálico de la parte trasera */}
      <rect x={x - 26} y={y - 16} width={28} height={grosor + 10} rx={2} fill={M.metal} stroke="#6f737a" />
      {/* conector de 8 pines */}
      <rect x={x + largo - 52} y={y - 10} width={36} height={16} rx={2} fill="#0d0e10" stroke="#55595f" />
    </g>
  );
}

/** Fuente vista de lado, dentro de la cubierta: la etiqueta del costado (como en 3D) y la rejilla del ventilador, que
 *  mira hacia abajo. */
function Fuente({ nombre }: { nombre: string }) {
  const f = Z['chasis-fuente']!;
  const cx650 = /CX650/i.test(nombre);
  const [marca, ...resto] = nombre.split(' ');
  const e = { x: f.x + 12, y: f.y + 8, w: f.w - 24, h: f.h - 22 };
  return (
    <g filter={M.sombra}>
      <defs>
        <pattern id="p-franjas-fuente" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <rect width="9" height="9" fill="#0d0e10" />
          <rect width="3" height="9" fill="#24272b" />
        </pattern>
      </defs>
      <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={6} fill={M.oscuro} stroke="#0c0d0f" strokeWidth={2} />
      {/* rejilla del ventilador, en la cara de abajo (se ve de canto) */}
      <rect x={f.x + 10} y={f.y + f.h - 10} width={f.w - 20} height={7} rx={2} fill={M.rejilla} />
      {/* etiqueta: fondo con franjas, modelo grande y la franja clara con los datos */}
      <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={3} fill="url(#p-franjas-fuente)" stroke="#2f3236" />
      <rect x={e.x} y={e.y + e.h * 0.76} width={e.w} height={e.h * 0.24} fill="#e3e4e6" />
      {cx650 ? (
        <>
          <text x={e.x + 10} y={e.y + 13} fontSize={8} fontWeight={700} fill="#f2f3f4" letterSpacing={1}>{(marca ?? '').toUpperCase()}</text>
          <text x={e.x + 8} y={e.y + 36} fontSize={25} fontWeight={800} fill="#f2f3f4">{resto.join(' ')}</text>
          <text x={e.x + 10} y={e.y + 47} fontSize={7.5} fontWeight={600} fill="#c9a15a">80 PLUS BRONZE</text>
        </>
      ) : (
        <text x={e.x + 10} y={e.y + 36} fontSize={16} fontWeight={800} fill="#f2f3f4">{nombre}</text>
      )}
      <text x={e.x + 10} y={e.y + e.h - 6} fontSize={8} fill="#2a2c30">ventilador hacia abajo ↓</text>
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={e.x + e.w - 70 + i * 4.4} y={e.y + e.h * 0.76 + 3} width={i % 3 ? 1.6 : 2.6} height={e.h * 0.24 - 6} fill="#1b1c1f" />
      ))}
      {/* salida de cables con su pasacables */}
      <circle cx={f.x + f.w - 40} cy={f.y + 6} r={7} fill="#0b0b0c" stroke="#3b3e43" />
    </g>
  );
}

/** Chasis abierto, vista lateral (pasos 6 a 11). Atrás a la izquierda, frente a la derecha. Esquema, no a escala. */
export function Chasis({ e, libre }: { e: ArmadoEstado; libre: boolean }) {
  const placa = libre || e.piezas['chasis-placa'] === 'board';
  const gpuLugar = e.piezas.PCIE_SUP ? 'PCIE_SUP' : e.piezas.PCIE_INF ? 'PCIE_INF' : null;
  const gpuY = gpuLugar ? Z[gpuLugar]!.y : 0;
  const ordenados = !!e.flags.organizar;
  const fuente = e.piezas['chasis-fuente'];
  const f = Z['chasis-fuente']!;
  const salidaFuente = { x: f.x + f.w - 40, y: f.y + 6 };
  return (
    <>
      <Defs />
      {/* fondo: mesa de trabajo */}
      <rect x={0} y={0} width={1000} height={625} fill={M.pared} />
      <rect x={0} y={590} width={1000} height={35} fill={M.mesa} />

      {/* Chasis: marco exterior y bandeja interior */}
      <g filter={M.sombra}>
        <rect x={88} y={12} width={824} height={600} rx={12} fill="#17191c" />
      </g>
      <rect x={88} y={12} width={824} height={600} rx={12} fill="none" stroke="#4a4e54" strokeWidth={2} />
      <rect x={100} y={24} width={800} height={576} rx={6} fill="#2b2e33" />
      <rect x={100} y={24} width={800} height={576} rx={6} fill={M.pistas} opacity={0.12} />
      <text x={890} y={44} fontSize={12} textAnchor="end" fill="#b9bdc2">Corsair FRAME 4000D RS · frente →</text>
      <text x={112} y={44} fontSize={12} fill="#b9bdc2">← atrás</text>

      {/* Pasacables con goma, a la derecha de la placa */}
      {[110, 230, 350].map((y) => (
        <rect key={y} x={612} y={y} width={26} height={90} rx={13} fill="#111214" stroke="#55595f" strokeWidth={2} />
      ))}

      {/* Tapas de los slots (atrás) */}
      {Array.from({ length: 5 }, (_, i) => {
        const y = 284 + i * 35;
        const quitada = e.flags.tapas && i < 2;
        return (
          <g key={i}>
            <rect x={104} y={y} width={44} height={26} rx={2} fill={quitada ? '#0e0f11' : M.metal} stroke="#6f737a" />
            {!quitada && [0, 1, 2].map((k) => <rect key={k} x={112 + k * 11} y={y + 7} width={6} height={12} rx={2} fill="#5a5e64" />)}
          </g>
        );
      })}

      {/* Frente: 3 ventiladores RS120 detrás de la chapa perforada */}
      <rect x={760} y={60} width={130} height={410} rx={6} fill="#0d0e10" />
      {[135, 265, 395].map((y) => <VentiladorFrente key={y} cx={825} cy={y} r={52} girando={!!e.flags.encendido} />)}
      <rect x={760} y={60} width={130} height={410} rx={6} fill={M.malla} opacity={0.75} stroke="#3b3e43" />
      <text x={825} y={486} fontSize={11} textAnchor="middle" fill="#b9bdc2">3 × RS120</text>

      {/* Separadores para micro-ATX */}
      {!placa && [[175, 75], [565, 75], [175, 300], [565, 300], [175, 455], [565, 455], [380, 75], [380, 455]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={9} fill={e.flags.separadores ? M.dorado : M.metal} stroke="#6f737a" strokeWidth={1.5} />
          <circle cx={x} cy={y} r={3.5} fill="#111214" />
        </g>
      ))}
      {!placa && e.flags.separadores && (
        <text x={370} y={270} textAnchor="middle" fontSize={15} fill="#e6e8ea">Separadores micro-ATX verificados</text>
      )}

      {/* Placa montada: la misma de la mesa, a escala */}
      {placa && (
        <g transform={`translate(${EN_CHASIS.x - 220 * EN_CHASIS.s} ${EN_CHASIS.y - 40 * EN_CHASIS.s}) scale(${EN_CHASIS.s})`}>
          <Placa e={e} enChasis />
        </g>
      )}

      {/* Cubierta de la fuente */}
      <rect x={100} y={480} width={800} height={120} fill="#1f2125" />
      <rect x={100} y={480} width={800} height={6} fill={M.metalOscuro} />
      <rect x={470} y={500} width={270} height={70} rx={6} fill={M.rejilla} opacity={0.85} />
      <text x={605} y={590} fontSize={11} textAnchor="middle" fill="#8f9399">cubierta de la fuente</text>
      {fuente ? <Fuente nombre={corto(fuente)} /> : (
        <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={6} fill="#141518" stroke="#3b3e43" strokeDasharray="6 5" />
      )}

      {/* Tarjeta gráfica */}
      {gpuLugar && <Gpu y={gpuY} nombre={corto(e.piezas[gpuLugar])} />}
      {gpuLugar && e.flags.tornillos && (
        <g>
          <circle cx={126} cy={gpuY + 6} r={6} fill={M.metal} stroke="#55595f" />
          <circle cx={126} cy={gpuY + 41} r={6} fill={M.metal} stroke="#55595f" />
        </g>
      )}
      {gpuLugar && e.flags.brazo && (
        <rect x={186 + GPU_EN_CHASIS.largo - 30} y={gpuY + GPU_EN_CHASIS.grosor - 12} width={14} height={480 - (gpuY + GPU_EN_CHASIS.grosor - 12)}
          rx={3} fill={M.metal} stroke="#6f737a" />
      )}

      {/* Cables de la fuente */}
      {e.cables['cable-24'] && (
        <CableTrenzado grosor={ordenados ? 12 : 14}
          d={ordenados ? `M ${salidaFuente.x} ${salidaFuente.y} C 640 470, 640 200, ${c('ATX24')[0] + 14} ${c('ATX24')[1]}`
            : `M ${salidaFuente.x} ${salidaFuente.y} C 720 420, 520 260, 700 220 S 600 160, ${c('ATX24')[0] + 14} ${c('ATX24')[1]}`} />
      )}
      {e.cables['cable-eps'] && (
        <CableTrenzado grosor={ordenados ? 7 : 8}
          d={ordenados ? `M ${f.x + 20} ${f.y + 6} C 118 400, 118 60, ${c('EPS8')[0]} ${c('EPS8')[1] - 8}`
            : `M ${f.x + 20} ${f.y + 6} C 300 380, 140 200, 260 150 S 150 40, ${c('EPS8')[0]} ${c('EPS8')[1] - 8}`} />
      )}
      {e.cables['cable-pcie8'] && Z.GPU8 && (
        <CableTrenzado grosor={ordenados ? 7 : 8}
          d={ordenados ? curva(salidaFuente.x - 30, salidaFuente.y, c('GPU8')[0], c('GPU8')[1], 0.7)
            : `M ${salidaFuente.x - 30} ${salidaFuente.y} C 700 360, 420 420, 560 340 S 520 280, ${c('GPU8')[0]} ${c('GPU8')[1]}`} />
      )}
      {/* Cables del panel frontal */}
      {(['cable-power', 'cable-usb3', 'cable-usbc', 'cable-audio', 'cable-fans'] as const).map((k, i) => {
        const destino = e.cables[k];
        if (!destino || !Z[destino]) return null;
        const [x2, y2] = c(destino);
        const x1 = k === 'cable-fans' ? 770 : 760;
        const y1 = k === 'cable-fans' ? 400 : 470 - i * 6;
        return <CableTrenzado key={k} grosor={4} d={ordenados ? `M ${x1} ${y1} C 700 ${y1 + 4}, ${x2} 474, ${x2} ${y2 + 6}` : curva(x1, y1, x2, y2 + 6, 0.35)} />;
      })}
      {!ordenados && Object.keys(e.cables).filter((k) => k !== 'cable-cooler-fan').length > 2 && (
        <path d="M 648 160 q 70 50 0 100 q -70 50 0 100" stroke="#16171a" strokeWidth={6} fill="none" opacity={0.9} />
      )}

      {/* Panel de vidrio */}
      {!libre && !e.flags.paneles && (
        <g>
          <rect x={92} y={16} width={816} height={592} rx={10} fill="#9aa1a8" opacity={0.35} />
          <rect x={92} y={16} width={816} height={592} rx={10} fill={M.vidrio} />
          <rect x={360} y={276} width={280} height={52} rx={8} fill="#111214" opacity={0.85} />
          <text x={500} y={308} fontSize={18} textAnchor="middle" fill="#f2f3f5">Panel de vidrio puesto</text>
        </g>
      )}
      {e.flags.cerrar && (
        <g>
          <rect x={92} y={16} width={816} height={592} rx={10} fill="#9aa1a8" opacity={0.2} />
          <rect x={92} y={16} width={816} height={592} rx={10} fill={M.vidrio} />
          <rect x={370} y={20} width={260} height={40} rx={8} fill="#111214" opacity={0.85} />
          <text x={500} y={46} fontSize={16} textAnchor="middle" fill="#f2f3f5">Paneles cerrados</text>
        </g>
      )}
    </>
  );
}
