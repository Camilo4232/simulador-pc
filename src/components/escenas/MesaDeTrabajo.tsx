import type { ArmadoEstado } from '../../logic/armado';
import { MODULOS_RAM } from '../../logic/armado';
import { componente, type IdComponente } from '../../data/componentes';
import { C, EnZona, Ventilador, porId } from './dibujo';
import { MESA, MESA_INICIO } from './zonas';

const Z = porId(MESA);
const ZI = porId(MESA_INICIO);

/** Nombre corto de la pieza instalada (con aviso si es de prueba). */
function corto(id: string | undefined): string {
  if (!id) return '';
  const c = componente((MODULOS_RAM[id] ?? id) as IdComponente);
  return c.prueba ? `${c.referencia} (prueba)` : c.referencia;
}

/** Placa vista desde arriba sobre su caja (pasos 1 a 5). Esquema, no a escala. */
export function MesaDeTrabajo({ e }: { e: ArmadoEstado }) {
  const placa = e.piezas.caja === 'board';
  return (
    <g>
      <rect x={0} y={0} width={1000} height={625} fill={C.mesa} />
      {!placa && (
        <g>
          <EnZona z={ZI.caja} fill="#e4e4e4" texto="Caja de la placa" tam={20} />
          <g>
            <rect x={ZI.bolsa?.x} y={ZI.bolsa?.y} width={ZI.bolsa?.w} height={ZI.bolsa?.h} fill="#cfcfcf" stroke={C.linea} strokeDasharray="8 6" rx={12} />
            <text x={860} y={320} fontSize={18} textAnchor="middle">Bolsa</text>
            <text x={860} y={344} fontSize={18} textAnchor="middle">antiestática</text>
          </g>
        </g>
      )}
      {placa && <Placa e={e} />}
    </g>
  );
}

function Placa({ e }: { e: ArmadoEstado }) {
  const pasta = e.flags.pasta;
  const m2Tapada = !e.flags['m2-disipador-fuera'] || e.flags['m2-fijar'];
  return (
    <g>
      {/* Caja debajo y placa */}
      <rect x={170} y={20} width={660} height={590} fill="#e4e4e4" stroke={C.suave} rx={6} />
      <rect x={220} y={40} width={560} height={550} fill={C.placa} stroke={C.placaBorde} strokeWidth={3} rx={6} />
      <text x={760} y={580} fontSize={12} textAnchor="end" fill={C.placaBorde}>ASUS Prime B850M-A WiFi (micro-ATX)</text>

      {/* Salidas de video de la placa (panel trasero, borde izquierdo) */}
      <EnZona z={Z.PLACA_VIDEO} fill={C.suave} texto="Video" tam={11} />

      {/* Conectores */}
      <EnZona z={Z.EPS8} fill={C.pieza} texto="EPS 8" tam={12} />
      <EnZona z={Z.CPU_FAN} fill={e.cables['cable-cooler-fan'] === 'CPU_FAN' ? C.piezaOscura : C.pieza} texto="CPU_FAN" tam={12}
        colorTexto={e.cables['cable-cooler-fan'] === 'CPU_FAN' ? '#fff' : C.texto} />
      <EnZona z={Z.ATX24} fill={C.pieza} texto="24" tam={13} />
      {(['AUDIO', 'USBC', 'USB3', 'CHA_FAN', 'PANEL'] as const).map((k) => (
        <EnZona key={k} z={Z[k]} fill={C.pieza} texto={Z[k]?.etiqueta} tam={11} />
      ))}

      {/* Ranuras PCIe */}
      <EnZona z={Z.PCIE_SUP} fill="#b8b8b8" texto="PCIe 5.0 ×16 (reforzada)" tam={12} />
      <EnZona z={Z.PCIE_INF} fill="#c9c9c9" texto="PCIe inferior" tam={12} />

      {/* Ranuras M.2 */}
      {(['M2_1', 'M2_2', 'M2_3'] as const).map((k) => (
        <g key={k}>
          <EnZona z={Z[k]} fill="#c4c4c4" texto={e.piezas[k] ? `${Z[k]?.etiqueta}: ${corto(e.piezas[k])}` : Z[k]?.etiqueta} tam={12} />
        </g>
      ))}
      {m2Tapada && Z.M2_1 && (
        <g>
          <rect x={Z.M2_1.x - 4} y={Z.M2_1.y - 4} width={Z.M2_1.w + 8} height={Z.M2_1.h + 8} fill="#7c7c7c" stroke={C.linea} rx={3} />
          {Array.from({ length: 10 }, (_, i) => (
            <line key={i} x1={Z.M2_1!.x + 10 + i * 22} y1={Z.M2_1!.y} x2={Z.M2_1!.x + 10 + i * 22} y2={Z.M2_1!.y + Z.M2_1!.h} stroke="#5a5a5a" strokeWidth={3} />
          ))}
          <text x={Z.M2_1.x + Z.M2_1.w / 2} y={Z.M2_1.y + Z.M2_1.h / 2 + 4} textAnchor="middle" fontSize={12} fill="#fff">
            {e.flags['m2-fijar'] ? 'Disipador M.2 (SSD debajo)' : 'Disipador M.2_1'}
          </text>
        </g>
      )}
      {e.flags['m2-disipador-fuera'] && !e.flags['m2-plastico'] && Z.M2_1 && (
        <text x={Z.M2_1.x + Z.M2_1.w + 8} y={Z.M2_1.y + 22} fontSize={11}>almohadilla con plástico</text>
      )}

      {/* Memoria */}
      {(['A1', 'A2', 'B1', 'B2'] as const).map((k) => {
        const zz = Z[k];
        if (!zz) return null;
        const mod = e.piezas[k];
        return (
          <g key={k}>
            <rect x={zz.x} y={zz.y} width={zz.w} height={zz.h} fill={mod ? C.piezaOscura : '#b0b0b0'} stroke={C.linea} rx={2} />
            {mod && (
              <text x={zz.x + zz.w / 2} y={zz.y + zz.h / 2} fontSize={11} fill="#fff" textAnchor="middle"
                transform={`rotate(-90 ${zz.x + zz.w / 2} ${zz.y + zz.h / 2})`}>
                {MODULOS_RAM[mod] === 'ram' ? 'DDR5 16 GB' : 'DDR4 (prueba)'}
              </text>
            )}
            <text x={zz.x + zz.w / 2} y={zz.y + zz.h + 14} fontSize={12} textAnchor="middle">{k}</text>
          </g>
        );
      })}

      {/* Socket, procesador, disipador */}
      {Z.socket && (
        <g>
          <rect x={Z.socket.x} y={Z.socket.y} width={Z.socket.w} height={Z.socket.h} fill="#bdbdbd" stroke={C.linea} strokeWidth={2} />
          {!e.piezas.socket &&
            Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={Z.socket!.x + 10} y1={Z.socket!.y + 12 + i * 13} x2={Z.socket!.x + Z.socket!.w - 10} y2={Z.socket!.y + 12 + i * 13}
                stroke="#9a9a9a" strokeDasharray="2 3" />
            ))}
          {!e.piezas.socket && <text x={Z.socket.x + Z.socket.w / 2} y={Z.socket.y + Z.socket.h / 2} textAnchor="middle" fontSize={14}>Socket AM5</text>}
          {/* triángulo de referencia del socket (esquina inferior izquierda) */}
          <path d={`M ${Z.socket.x + 4} ${Z.socket.y + Z.socket.h - 4} l 18 0 l -18 -18 z`} fill={C.linea} />
          {e.piezas.socket && (
            <g>
              <rect x={Z.socket.x + 12} y={Z.socket.y + 12} width={Z.socket.w - 24} height={Z.socket.h - 24} fill="#e6e6e6" stroke={C.linea} strokeWidth={2} />
              <text x={Z.socket.x + Z.socket.w / 2} y={Z.socket.y + Z.socket.h / 2 - 8} textAnchor="middle" fontSize={13}>
                {corto(e.piezas.socket).split(' ').slice(0, 2).join(' ')}
              </text>
              <text x={Z.socket.x + Z.socket.w / 2} y={Z.socket.y + Z.socket.h / 2 + 10} textAnchor="middle" fontSize={13}>
                {corto(e.piezas.socket).split(' ').slice(2).join(' ')}
              </text>
              <path d={`M ${Z.socket.x + 16} ${Z.socket.y + Z.socket.h - 16} l 16 0 l -16 -16 z`} fill="#8a6d1f" />
            </g>
          )}
          {/* palanca */}
          {Z.palanca && (e.palancaArriba ? (
            <line x1={Z.palanca.x + 11} y1={Z.palanca.y + Z.palanca.h} x2={Z.palanca.x + 60} y2={Z.palanca.y - 20} stroke={C.linea} strokeWidth={6} strokeLinecap="round" />
          ) : (
            <line x1={Z.palanca.x + 11} y1={Z.palanca.y + Z.palanca.h} x2={Z.palanca.x + 11} y2={Z.palanca.y} stroke={C.linea} strokeWidth={6} strokeLinecap="round" />
          ))}
          {/* soportes de plástico de AM5 o del Freezer 36 */}
          {!e.flags['soportes-plastico'] && !e.piezas.disipador && (
            <g fill="#8c8c8c">
              <rect x={Z.socket.x - 14} y={Z.socket.y - 6} width={12} height={Z.socket.h + 12} />
              <rect x={Z.socket.x + Z.socket.w + 24} y={Z.socket.y - 6} width={12} height={Z.socket.h + 12} />
            </g>
          )}
          {e.flags['soportes-freezer'] && !e.piezas.disipador && (
            <g fill={C.piezaOscura}>
              <rect x={Z.socket.x - 10} y={Z.socket.y - 14} width={Z.socket.w + 20} height={8} />
              <rect x={Z.socket.x - 10} y={Z.socket.y + Z.socket.h + 6} width={Z.socket.w + 20} height={8} />
            </g>
          )}
          {pasta && !e.piezas.disipador && <circle cx={Z.socket.x + Z.socket.w / 2} cy={Z.socket.y + Z.socket.h / 2 + 24} r={5} fill="#9e9e9e" stroke={C.linea} />}
        </g>
      )}
      {e.piezas.disipador && Z.disipador && (
        <g>
          <rect x={Z.disipador.x} y={Z.disipador.y} width={Z.disipador.w} height={Z.disipador.h} fill="#8f8f8f" stroke={C.linea} strokeWidth={2} rx={6} />
          <Ventilador cx={Z.disipador.x + 55} cy={Z.disipador.y + Z.disipador.h / 2} r={42} />
          <Ventilador cx={Z.disipador.x + 145} cy={Z.disipador.y + Z.disipador.h / 2} r={42} />
          <text x={Z.disipador.x + Z.disipador.w / 2} y={Z.disipador.y + 18} textAnchor="middle" fontSize={13} fill="#fff">
            {corto(e.piezas.disipador)}
          </text>
          {e.cables['cable-cooler-fan'] && Z.CPU_FAN && (
            <path d={`M ${Z.disipador.x + Z.disipador.w - 20} ${Z.disipador.y + 10} Q ${Z.CPU_FAN.x + 40} ${Z.disipador.y - 10} ${Z.CPU_FAN.x + Z.CPU_FAN.w / 2} ${Z.CPU_FAN.y + Z.CPU_FAN.h}`}
              stroke={C.cable} strokeWidth={4} fill="none" />
          )}
        </g>
      )}
    </g>
  );
}
