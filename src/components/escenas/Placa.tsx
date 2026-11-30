// La placa ASUS Prime B850M-A WiFi vista de frente (desde arriba en la mesa, de lado en el chasis), con todo lo que se
// le instala. Se dibuja en las coordenadas de la Mesa de trabajo; el chasis la reutiliza a escala. Esquema, no a escala.
import type { ArmadoEstado } from '../../logic/armado';
import { MODULOS_RAM } from '../../logic/armado';
import { componente, type IdComponente } from '../../data/componentes';
import { M, TEXTO_SERIGRAFIA } from './Defs';
import { MESA, type Zona } from './zonas';

const Z: Record<string, Zona> = Object.fromEntries(MESA.map((z) => [z.id, z]));
const z = (id: string): Zona => Z[id]!;

export const PLACA = { x: 220, y: 40, w: 560, h: 550 };

function Serigrafia({ x, y, texto, tam = 10, ancla = 'start' }: { x: number; y: number; texto: string; tam?: number; ancla?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} fontSize={tam} fill={TEXTO_SERIGRAFIA} textAnchor={ancla} fontFamily="system-ui, sans-serif" letterSpacing="0.04em">
      {texto}
    </text>
  );
}

/** Conector de pines (cabezal): cuerpo negro con una grilla de pines. */
function Cabezal({ zona, filas = 2, cols, conectado }: { zona: Zona; filas?: number; cols: number; conectado?: boolean }) {
  const px = (zona.w - 8) / cols;
  const py = (zona.h - 8) / filas;
  return (
    <g>
      <rect x={zona.x} y={zona.y} width={zona.w} height={zona.h} rx={2} fill="#141517" stroke="#3a3d42" />
      {Array.from({ length: filas * cols }, (_, i) => (
        <rect key={i} x={zona.x + 4 + (i % cols) * px + px * 0.25} y={zona.y + 4 + Math.floor(i / cols) * py + py * 0.25}
          width={px * 0.5} height={py * 0.5} fill={M.dorado} />
      ))}
      {conectado && <rect x={zona.x - 2} y={zona.y - 2} width={zona.w + 4} height={zona.h + 4} rx={3} fill="#2b2d31" stroke="#55595f" />}
    </g>
  );
}

function Condensador({ cx, cy, r = 7 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={M.metalV} stroke="#55595f" />
      <path d={`M ${cx - r * 0.6} ${cy} H ${cx + r * 0.6} M ${cx} ${cy - r * 0.6} V ${cy + r * 0.6}`} stroke="#8a8e94" strokeWidth={1.2} />
    </g>
  );
}

/** Ranura M.2: conector a la izquierda, separador con tornillo a la derecha. */
function RanuraM2({ zona, etiqueta }: { zona: Zona; etiqueta: string }) {
  return (
    <g>
      <rect x={zona.x} y={zona.y + 4} width={14} height={zona.h - 8} rx={2} fill="#141517" />
      <circle cx={zona.x + zona.w - 8} cy={zona.y + zona.h / 2} r={6} fill={M.metal} stroke="#6f737a" />
      <Serigrafia x={zona.x + zona.w / 2} y={zona.y + zona.h / 2 + 4} texto={etiqueta} ancla="middle" tam={11} />
    </g>
  );
}

function Ssd({ zona, prueba }: { zona: Zona; prueba: boolean }) {
  return (
    <g filter={M.sombraSuave}>
      <rect x={zona.x + 8} y={zona.y + 3} width={zona.w - 12} height={zona.h - 6} rx={3} fill="#1f2a24" stroke="#0e1210" />
      <rect x={zona.x + 30} y={zona.y + 7} width={52} height={zona.h - 14} rx={2} fill="#121314" />
      <rect x={zona.x + 92} y={zona.y + 7} width={40} height={zona.h - 14} rx={2} fill="#121314" />
      <rect x={zona.x + 140} y={zona.y + 6} width={zona.w - 160} height={zona.h - 12} rx={2} fill="#eceff2" />
      <text x={zona.x + 140 + (zona.w - 160) / 2} y={zona.y + zona.h / 2 + 4} fontSize={10} textAnchor="middle" fill="#202225">
        {prueba ? 'SSD' : 'Kingston NV3 1TB'}
      </text>
    </g>
  );
}

/** Disipador de la M.2_1 (aluminio con aletas). */
function DisipadorM2({ zona, ssdDebajo }: { zona: Zona; ssdDebajo: boolean }) {
  return (
    <g filter={M.sombraSuave}>
      <rect x={zona.x - 4} y={zona.y - 4} width={zona.w + 8} height={zona.h + 8} rx={5} fill={M.metal} stroke="#7d8187" />
      <rect x={zona.x + 6} y={zona.y + 2} width={zona.w - 12} height={zona.h - 4} rx={3} fill={M.aletas} opacity={0.75} />
      <rect x={zona.x + zona.w / 2 - 48} y={zona.y + zona.h / 2 - 9} width={96} height={18} rx={3} fill="#2b2e33" />
      <text x={zona.x + zona.w / 2} y={zona.y + zona.h / 2 + 4} fontSize={11} textAnchor="middle" fill="#e6e8ea">
        {ssdDebajo ? 'M.2_1 · SSD debajo' : 'M.2_1'}
      </text>
    </g>
  );
}

function ModuloRam({ zona, ddr4 }: { zona: Zona; ddr4: boolean }) {
  const x = zona.x - 4;
  const w = zona.w + 8;
  return (
    <g filter={M.sombraSuave}>
      <rect x={x} y={zona.y - 6} width={w} height={zona.h + 12} rx={3} fill={ddr4 ? '#8b8f95' : M.oscuro} stroke="#0d0e10" />
      {/* barra de luz superior (RGB) */}
      {!ddr4 && <rect x={x + 3} y={zona.y - 4} width={w - 6} height={zona.h + 8} rx={2} fill="#ffffff" opacity={0.12} />}
      {!ddr4 && <rect x={x + w / 2 - 2} y={zona.y - 3} width={4} height={zona.h + 6} rx={2} fill="#f5f6f7" filter={M.brillo} opacity={0.85} />}
      <text x={x + w / 2} y={zona.y + zona.h / 2} fontSize={11} fill={ddr4 ? '#111' : '#d6d9dd'} textAnchor="middle"
        transform={`rotate(-90 ${x + w / 2} ${zona.y + zona.h / 2})`} dy={ddr4 ? 4 : -6}>
        {ddr4 ? 'DDR4 (prueba)' : 'KLEVV DDR5 16 GB'}
      </text>
    </g>
  );
}

/** Freezer 36 visto desde arriba: torre de aletas con heatpipes y un ventilador a cada lado (push-pull). */
function Freezer({ zona, texto, alto }: { zona: Zona; texto: string; alto: boolean }) {
  const fx = zona.x + 42;
  const fw = zona.w - 84;
  return (
    <g filter={M.sombra}>
      {/* ventiladores de canto a cada lado */}
      {[zona.x, zona.x + zona.w - 38].map((x) => (
        <g key={x}>
          <rect x={x} y={zona.y + 2} width={38} height={zona.h - 4} rx={6} fill="#17181b" stroke="#3e4146" strokeWidth={2} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={x + 6} x2={x + 32} y1={zona.y + 18 + i * 19} y2={zona.y + 18 + i * 19} stroke="#2e3135" strokeWidth={3} />
          ))}
        </g>
      ))}
      {/* torre de aletas */}
      <rect x={fx} y={zona.y} width={fw} height={zona.h} rx={4} fill={M.aletasH} stroke="#80848a" />
      {/* heatpipes que asoman arriba */}
      {Array.from({ length: 4 }, (_, i) => (
        <g key={i}>
          <circle cx={fx + 20 + i * ((fw - 40) / 3)} cy={zona.y + 16} r={6} fill={M.metal} stroke="#6b6f75" />
          <circle cx={fx + 20 + i * ((fw - 40) / 3)} cy={zona.y + zona.h - 16} r={6} fill={M.metal} stroke="#6b6f75" />
        </g>
      ))}
      {/* tapa superior */}
      <rect x={fx + 10} y={zona.y + 34} width={fw - 20} height={zona.h - 68} rx={6} fill="#1b1d20" stroke="#4b4f55" />
      <text x={fx + fw / 2} y={zona.y + zona.h / 2 - 6} fontSize={12} textAnchor="middle" fill="#e6e8ea" fontWeight={700}>
        {alto ? 'Disipador' : 'ARCTIC'}
      </text>
      <text x={fx + fw / 2} y={zona.y + zona.h / 2 + 12} fontSize={11} textAnchor="middle" fill="#b9bdc2">{texto}</text>
    </g>
  );
}

function corto(id: string | undefined): string {
  if (!id) return '';
  const c = componente((MODULOS_RAM[id] ?? id) as IdComponente);
  return c.prueba ? `${c.referencia} (prueba)` : c.referencia;
}

interface Props {
  e: ArmadoEstado;
  /** En el chasis los cabezales se ven conectados por los cables que dibuja el chasis. */
  enChasis?: boolean;
}

export function Placa({ e, enChasis = false }: Props) {
  const cpu = e.piezas.socket;
  const cpuPrueba = !!cpu && componente(cpu as IdComponente).prueba;
  const m2Tapada = !e.flags['m2-disipador-fuera'] || e.flags['m2-fijar'];
  const s = z('socket');
  const conectado = (cable: string, destino: string) => e.cables[cable] === destino;
  return (
    <g>
      {/* PCB */}
      <g filter={M.sombra}>
        <rect x={PLACA.x} y={PLACA.y} width={PLACA.w} height={PLACA.h} rx={8} fill={M.pcb} />
      </g>
      <rect x={PLACA.x} y={PLACA.y} width={PLACA.w} height={PLACA.h} rx={8} fill={M.pistas} opacity={0.55} />
      <rect x={PLACA.x + 1} y={PLACA.y + 1} width={PLACA.w - 2} height={PLACA.h - 2} rx={8} fill="none" stroke="#585e66" strokeWidth={2} />
      {/* agujeros de montaje */}
      {[[765, 58], [765, 572], [248, 345], [565, 347], [248, 572]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={8} fill={M.metal} stroke="#6f737a" />
          <circle cx={x} cy={y} r={3.5} fill="#101113" />
        </g>
      ))}

      {/* Panel trasero (cubierta de puertos) con las salidas de video */}
      <g filter={M.sombraSuave}>
        <rect x={222} y={46} width={52} height={290} rx={4} fill={M.metalOscuro} stroke="#24262a" />
        {[60, 92, 210, 240, 270, 300].map((y) => (
          <rect key={y} x={230} y={y} width={36} height={20} rx={3} fill="#111214" stroke="#4b4f55" />
        ))}
        <rect x={z('PLACA_VIDEO').x + 4} y={z('PLACA_VIDEO').y + 8} width={z('PLACA_VIDEO').w + 4} height={z('PLACA_VIDEO').h - 16} rx={3} fill="#0d0e10" stroke="#8a8e94" />
        <Serigrafia x={248} y={z('PLACA_VIDEO').y + z('PLACA_VIDEO').h / 2 + 4} texto="HDMI·DP" ancla="middle" tam={9} />
      </g>

      {/* Disipadores de los VRM */}
      <g filter={M.sombraSuave}>
        <rect x={312} y={60} width={150} height={38} rx={5} fill={M.metal} stroke="#7a7e84" />
        <rect x={318} y={66} width={138} height={26} rx={3} fill={M.aletas} opacity={0.7} />
        <rect x={280} y={108} width={34} height={180} rx={5} fill={M.metal} stroke="#7a7e84" />
        <rect x={285} y={114} width={24} height={168} rx={3} fill={M.aletasH} opacity={0.7} />
      </g>
      {/* Condensadores */}
      {[[292, 300], [308, 300], [292, 316], [536, 300], [536, 284], [700, 315]].map(([cx, cy]) => (
        <Condensador key={`${cx}-${cy}`} cx={cx!} cy={cy!} />
      ))}
      {/* Disipador del chipset */}
      <g filter={M.sombraSuave}>
        <rect x={582} y={396} width={104} height={46} rx={6} fill={M.metal} stroke="#7a7e84" />
        <text x={634} y={424} fontSize={12} textAnchor="middle" fill="#3a3d42" fontWeight={700}>B850</text>
      </g>

      {/* Conectores de energía */}
      <Cabezal zona={z('EPS8')} cols={4} conectado={conectado('cable-eps', 'EPS8')} />
      <Serigrafia x={z('EPS8').x} y={z('EPS8').y + z('EPS8').h + 12} texto="EPS 8 pines" tam={9} />
      <g>
        <rect x={z('ATX24').x} y={z('ATX24').y} width={z('ATX24').w} height={z('ATX24').h} rx={3} fill="#e4e6e9" stroke="#8a8e94" />
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x={z('ATX24').x + 7 + (i % 2) * 17} y={z('ATX24').y + 6 + Math.floor(i / 2) * 11.7} width={11} height={8} rx={1.5} fill="#2a2c30" />
        ))}
        {conectado('cable-24', 'ATX24') && <rect x={z('ATX24').x - 3} y={z('ATX24').y - 3} width={z('ATX24').w + 6} height={z('ATX24').h + 6} rx={4} fill="#202225" stroke="#55595f" />}
        <Serigrafia x={z('ATX24').x + z('ATX24').w / 2} y={z('ATX24').y + z('ATX24').h + 14} texto="24 pines" ancla="middle" tam={9} />
      </g>

      {/* Ranuras PCIe */}
      <g>
        <rect x={z('PCIE_SUP').x - 3} y={z('PCIE_SUP').y - 3} width={z('PCIE_SUP').w + 6} height={z('PCIE_SUP').h + 6} rx={4} fill={M.metal} stroke="#6f737a" />
        <rect x={z('PCIE_SUP').x} y={z('PCIE_SUP').y} width={z('PCIE_SUP').w} height={z('PCIE_SUP').h} rx={2} fill={M.plastico} />
        <rect x={z('PCIE_SUP').x + 30} y={z('PCIE_SUP').y + z('PCIE_SUP').h / 2 - 1.5} width={z('PCIE_SUP').w - 60} height={3} fill={M.dorado} opacity={0.8} />
        <Serigrafia x={z('PCIE_SUP').x} y={z('PCIE_SUP').y - 6} texto="PCIe 5.0 ×16 (reforzada)" tam={9} />
        <rect x={z('PCIE_INF').x} y={z('PCIE_INF').y} width={z('PCIE_INF').w} height={z('PCIE_INF').h} rx={2} fill={M.plastico} />
        <rect x={z('PCIE_INF').x + 30} y={z('PCIE_INF').y + z('PCIE_INF').h / 2 - 1.5} width={z('PCIE_INF').w - 60} height={3} fill={M.dorado} opacity={0.6} />
        <Serigrafia x={z('PCIE_INF').x} y={z('PCIE_INF').y - 6} texto="PCIe inferior" tam={9} />
      </g>

      {/* Ranuras M.2 y SSD */}
      <RanuraM2 zona={z('M2_1')} etiqueta="M.2_1 (PCIe 5.0)" />
      <RanuraM2 zona={z('M2_2')} etiqueta="M.2_2 (PCIe 4.0)" />
      <RanuraM2 zona={z('M2_3')} etiqueta="M.2_3 (PCIe 4.0)" />
      {(['M2_1', 'M2_2', 'M2_3'] as const).map((k) => e.piezas[k] && <Ssd key={k} zona={z(k)} prueba={false} />)}
      {e.flags['m2-disipador-fuera'] && !e.flags['m2-plastico'] && (
        <g>
          <rect x={z('M2_1').x + 20} y={z('M2_1').y + 6} width={z('M2_1').w - 40} height={z('M2_1').h - 12} rx={3} fill="#e8eaed" opacity={0.85} />
          <text x={z('M2_1').x + z('M2_1').w / 2} y={z('M2_1').y + z('M2_1').h / 2 + 4} fontSize={10} textAnchor="middle" fill="#3a3d42">
            almohadilla térmica con plástico
          </text>
        </g>
      )}
      {m2Tapada && <DisipadorM2 zona={z('M2_1')} ssdDebajo={!!e.flags['m2-fijar']} />}

      {/* Cabezales inferiores */}
      {([['AUDIO', 5, 'Audio HD'], ['USBC', 5, 'USB-C'], ['USB3', 10, 'USB 3'], ['CHA_FAN', 4, 'CHA_FAN'], ['PANEL', 5, 'Panel frontal']] as const).map(([k, cols, txt]) => (
        <g key={k}>
          <Cabezal zona={z(k)} cols={cols} conectado={enChasis && Object.values(e.cables).includes(k)} />
          <Serigrafia x={z(k).x} y={z(k).y - 5} texto={txt} tam={9} />
        </g>
      ))}
      <Cabezal zona={z('CPU_FAN')} filas={1} cols={4} conectado={conectado('cable-cooler-fan', 'CPU_FAN')} />
      <Serigrafia x={z('CPU_FAN').x} y={z('CPU_FAN').y + z('CPU_FAN').h + 12} texto="CPU_FAN" tam={9} />

      {/* Memoria */}
      {(['A1', 'A2', 'B1', 'B2'] as const).map((k) => {
        const zz = z(k);
        return (
          <g key={k}>
            <rect x={zz.x} y={zz.y} width={zz.w} height={zz.h} rx={2} fill={M.plastico} stroke="#000" />
            <rect x={zz.x + zz.w / 2 - 1.5} y={zz.y + 12} width={3} height={zz.h - 24} fill="#050506" />
            <rect x={zz.x - 1} y={zz.y - 4} width={zz.w + 2} height={9} rx={2} fill="#9fa3a9" />
            <rect x={zz.x - 1} y={zz.y + zz.h - 5} width={zz.w + 2} height={9} rx={2} fill="#9fa3a9" />
            <Serigrafia x={zz.x + zz.w / 2} y={zz.y + zz.h + 18} texto={k} ancla="middle" tam={9} />
          </g>
        );
      })}
      {(['A1', 'A2', 'B1', 'B2'] as const).map((k) => {
        const mod = e.piezas[k];
        return mod ? <ModuloRam key={`m-${k}`} zona={z(k)} ddr4={MODULOS_RAM[mod] !== 'ram'} /> : null;
      })}

      {/* Socket AM5 */}
      <g filter={M.sombraSuave}>
        <rect x={s.x - 8} y={s.y - 8} width={s.w + 16} height={s.h + 16} rx={4} fill={M.metal} stroke="#6f737a" strokeWidth={1.5} />
        <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={cpu ? '#2a2c30' : M.pines} />
        {/* triángulo de referencia del socket */}
        <path d={`M ${s.x - 6} ${s.y + s.h + 6} l 16 0 l -16 -16 z`} fill="#f1f2f3" stroke="#6f737a" />
      </g>
      {!cpu && <Serigrafia x={s.x + s.w / 2} y={s.y + s.h / 2 + 4} texto="Socket AM5" ancla="middle" tam={11} />}
      {cpu && (
        <g filter={M.sombraSuave}>
          <rect x={s.x + 10} y={s.y + 10} width={s.w - 20} height={s.h - 20} rx={8} fill={M.metal} stroke="#7a7e84" />
          <rect x={s.x + 22} y={s.y + 22} width={s.w - 44} height={s.h - 44} rx={6} fill="none" stroke="#a7abb0" />
          <text x={s.x + s.w / 2} y={s.y + s.h / 2 - 10} fontSize={13} textAnchor="middle" fill="#2a2c30" fontWeight={700}>
            {cpuPrueba ? 'INTEL' : 'AMD RYZEN 5'}
          </text>
          <text x={s.x + s.w / 2} y={s.y + s.h / 2 + 10} fontSize={12} textAnchor="middle" fill="#2a2c30">
            {cpuPrueba ? 'Core Ultra 5 245K' : '9600X'}
          </text>
          <path d={`M ${s.x + 14} ${s.y + s.h - 14} l 18 0 l -18 -18 z`} fill={M.dorado} />
        </g>
      )}
      {/* Placa de carga y palanca */}
      {cpu && !e.palancaArriba && (
        <rect x={s.x + 2} y={s.y + 2} width={s.w - 4} height={s.h - 4} rx={4} fill="none" stroke="#c4c8cc" strokeWidth={6} opacity={0.9} />
      )}
      {(() => {
        const p = z('palanca');
        return e.palancaArriba ? (
          <g>
            <line x1={p.x + 11} y1={p.y + p.h} x2={p.x + 64} y2={p.y - 24} stroke="#d8dbdf" strokeWidth={6} strokeLinecap="round" />
            <line x1={p.x + 11} y1={p.y + p.h} x2={p.x + 64} y2={p.y - 24} stroke="#6f737a" strokeWidth={1.5} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <line x1={p.x + 11} y1={p.y + p.h} x2={p.x + 11} y2={p.y} stroke="#d8dbdf" strokeWidth={6} strokeLinecap="round" />
            <line x1={p.x + 11} y1={p.y + p.h} x2={p.x + 11} y2={p.y} stroke="#6f737a" strokeWidth={1.5} strokeLinecap="round" />
          </g>
        );
      })()}
      {/* Soportes: los de plástico de AM5 (se retiran) y los del Freezer 36 */}
      {!e.flags['soportes-plastico'] && !e.piezas.disipador && (
        <g fill="#141517" stroke="#3a3d42">
          <rect x={s.x - 22} y={s.y - 10} width={12} height={s.h + 20} rx={3} />
          <rect x={s.x + s.w + 30} y={s.y - 10} width={12} height={s.h + 20} rx={3} />
        </g>
      )}
      {e.flags['soportes-freezer'] && !e.piezas.disipador && (
        <g fill={M.metal} stroke="#6f737a">
          <rect x={s.x - 14} y={s.y - 22} width={s.w + 28} height={9} rx={3} />
          <rect x={s.x - 14} y={s.y + s.h + 13} width={s.w + 28} height={9} rx={3} />
        </g>
      )}
      {e.flags.pasta && !e.piezas.disipador && (
        <ellipse cx={s.x + s.w / 2} cy={s.y + s.h / 2 + 30} rx={6} ry={5} fill="#d5d7da" stroke="#8a8e94" />
      )}

      {/* Disipador */}
      {e.piezas.disipador && (
        <Freezer zona={z('disipador')} texto={corto(e.piezas.disipador).replace('Arctic ', '')} alto={e.piezas.disipador !== 'cooler'} />
      )}
      {e.cables['cable-cooler-fan'] && (
        <path d={`M ${z('disipador').x + z('disipador').w - 20} ${z('disipador').y + 8} Q ${z('CPU_FAN').x + 50} ${z('disipador').y - 20} ${z('CPU_FAN').x + z('CPU_FAN').w / 2} ${z('CPU_FAN').y + z('CPU_FAN').h / 2}`}
          stroke="#121315" strokeWidth={4} fill="none" strokeLinecap="round" />
      )}

      {/* Serigrafía del modelo */}
      <Serigrafia x={770} y={582} texto="PRIME B850M-A WIFI" ancla="end" tam={12} />
    </g>
  );
}
