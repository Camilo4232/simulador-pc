import type { ArmadoEstado } from '../../logic/armado';
import { Defs, M } from './Defs';
import { Placa, PLACA } from './Placa';
import { MESA_INICIO } from './zonas';

const caja = MESA_INICIO.find((z) => z.id === 'caja')!;
const bolsa = MESA_INICIO.find((z) => z.id === 'bolsa')!;

/** Caja de cartón de la placa (vista desde arriba). */
function Caja({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g filter={M.sombra}>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={M.carton} stroke="#a9a59e" strokeWidth={2} />
      <rect x={x + 14} y={y + 14} width={w - 28} height={h - 28} rx={4} fill="none" stroke="#bdb9b2" strokeDasharray="10 6" />
      <text x={x + w / 2} y={y + h - 26} fontSize={15} textAnchor="middle" fill="#6d6963" letterSpacing="0.12em">ASUS PRIME B850M-A WIFI</text>
    </g>
  );
}

/** Mesa de trabajo con tapete antiestático (pasos 1 a 5). La placa, vista desde arriba. Esquema, no a escala. */
export function MesaDeTrabajo({ e }: { e: ArmadoEstado }) {
  const placa = e.piezas.caja === 'board';
  return (
    <>
      <Defs />
      <rect x={0} y={0} width={1000} height={625} fill={M.esd} />
      <rect x={0} y={0} width={1000} height={625} fill="url(#g-vidrio)" opacity={0.25} />
      {!placa && (
        <g>
          <Caja x={caja.x} y={caja.y} w={caja.w} h={caja.h} />
          <text x={caja.x + caja.w / 2} y={caja.y + caja.h / 2} fontSize={22} textAnchor="middle" fill="#55514b">Caja de la placa</text>
          {/* bolsa antiestática: plástico gris translúcido con brillo y cierre */}
          <g filter={M.sombra}>
            <rect x={bolsa.x} y={bolsa.y} width={bolsa.w} height={bolsa.h} rx={14} fill="#8e959c" opacity={0.9} />
          </g>
          <rect x={bolsa.x} y={bolsa.y} width={bolsa.w} height={bolsa.h} rx={14} fill={M.vidrio} />
          <rect x={bolsa.x + 8} y={bolsa.y + 14} width={bolsa.w - 16} height={8} rx={3} fill="#6f767d" />
          <path d={`M ${bolsa.x + 30} ${bolsa.y + 60} l 40 300`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={10} />
          <text x={bolsa.x + bolsa.w / 2} y={bolsa.y + bolsa.h / 2} fontSize={18} textAnchor="middle" fill="#1d1f22">Bolsa</text>
          <text x={bolsa.x + bolsa.w / 2} y={bolsa.y + bolsa.h / 2 + 24} fontSize={18} textAnchor="middle" fill="#1d1f22">antiestática</text>
          <text x={bolsa.x + bolsa.w / 2} y={bolsa.y + bolsa.h / 2 + 52} fontSize={12} textAnchor="middle" fill="#2b2e33">(por fuera es conductora)</text>
        </g>
      )}
      {placa && (
        <g>
          <Caja x={PLACA.x - 50} y={PLACA.y - 20} w={PLACA.w + 100} h={PLACA.h + 30} />
          <Placa e={e} />
        </g>
      )}
    </>
  );
}
