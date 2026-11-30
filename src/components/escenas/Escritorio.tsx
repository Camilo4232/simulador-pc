import type { ArmadoEstado } from '../../logic/armado';
import { CableTrenzado, Defs, M, curva } from './Defs';
import { ESCRITORIO, type Zona } from './zonas';

const Z: Record<string, Zona> = Object.fromEntries(ESCRITORIO.map((z) => [z.id, z]));
const c = (id: string): [number, number] => {
  const z = Z[id]!;
  return [z.x + z.w / 2, z.y + z.h / 2];
};

function Puerto({ x, y, w, h, tipo = 'usb' }: { x: number; y: number; w: number; h: number; tipo?: 'usb' | 'video' | 'red' }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={tipo === 'video' ? 2 : 1.5} fill="#0b0c0d" stroke="#8a8e94" strokeWidth={1} />
      {tipo === 'usb' && <rect x={x + 2} y={y + 2} width={w - 4} height={h * 0.4} fill="#c9ccd0" />}
    </g>
  );
}

/** Escritorio con los periféricos (paso 12). La torre se ve por detrás (panel trasero). Esquema, no a escala. */
export function Escritorio({ e }: { e: ArmadoEstado }) {
  const mon = e.cables['cable-monitor'];
  const encendido = !!e.flags.encendido;
  const conGpu = mon === 'GPU_DP';
  return (
    <>
      <Defs />
      <rect x={0} y={0} width={1000} height={625} fill={M.pared} />
      {/* Escritorio */}
      <rect x={0} y={420} width={1000} height={205} fill={M.mesa} />
      <rect x={0} y={420} width={1000} height={6} fill="#a8a49d" />

      {/* Monitor ProArt */}
      <g filter={M.sombra}>
        <rect x={470} y={318} width={60} height={92} fill={M.metalV} />
        <path d="M 420 432 L 580 432 L 560 412 L 440 412 Z" fill={M.metal} stroke="#7a7e84" />
        <rect x={262} y={24} width={476} height={298} rx={10} fill="#111214" />
      </g>
      <rect x={272} y={34} width={456} height={270} rx={3} fill={encendido && conGpu ? '#1a2128' : M.pantalla} />
      {encendido && conGpu && (
        <g>
          <rect x={272} y={34} width={456} height={270} rx={3} fill="url(#g-vidrio)" />
          <text x={500} y={160} fontSize={18} fill="#e6e8ea" textAnchor="middle">Señal recibida</text>
          <text x={500} y={186} fontSize={12} fill="#b9bdc2" textAnchor="middle">DisplayPort · 2560 × 1440</text>
        </g>
      )}
      {!encendido && <rect x={272} y={34} width={456} height={270} rx={3} fill="url(#g-vidrio)" opacity={0.6} />}
      <text x={500} y={316} fontSize={10} fill="#8f9399" textAnchor="middle">ASUS ProArt PA278QGV · 27"</text>
      {encendido && <circle cx={712} cy={314} r={3} fill="#f2f3f5" filter={M.brillo} />}

      {/* Tableta Wacom One M con lápiz */}
      <g filter={M.sombra}>
        <rect x={505} y={450} width={220} height={136} rx={12} fill="#1b1d20" />
        <rect x={525} y={466} width={180} height={104} rx={4} fill="#26292d" stroke="#3b3e43" />
        <line x1={736} y1={462} x2={744} y2={584} stroke="#2b2e33" strokeWidth={7} strokeLinecap="round" />
      </g>
      <text x={615} y={522} fontSize={12} fill="#9fa3a9" textAnchor="middle">Wacom One M</text>

      {/* Teclado MK540 y mouse */}
      <g filter={M.sombraSuave}>
        <rect x={212} y={540} width={240} height={62} rx={6} fill="#1f2125" />
        {Array.from({ length: 4 }, (_, f) =>
          Array.from({ length: 15 }, (_, k) => (
            <rect key={`${f}-${k}`} x={220 + k * 15} y={548 + f * 13} width={12} height={10} rx={2} fill="#3a3d42" />
          )),
        )}
        <ellipse cx={476} cy={570} rx={15} ry={23} fill="#1f2125" />
      </g>
      <text x={332} y={534} fontSize={11} fill="#55595f" textAnchor="middle">Teclado y mouse MK540</text>

      {/* UPS Wattana */}
      <g filter={M.sombra}>
        <rect x={Z.UPS!.x} y={Z.UPS!.y} width={Z.UPS!.w} height={Z.UPS!.h} rx={8} fill={M.oscuro} stroke="#0c0d0f" />
        <rect x={Z.UPS!.x + 30} y={Z.UPS!.y + 22} width={90} height={34} rx={4} fill={encendido ? '#2a3b2f' : '#121315'} stroke="#3b3e43" />
        <text x={Z.UPS!.x + 75} y={Z.UPS!.y + 44} fontSize={12} textAnchor="middle" fill={encendido ? '#bfe3c6' : '#55595f'}>{encendido ? 'EN LÍNEA' : '— — —'}</text>
        <circle cx={Z.UPS!.x + 75} cy={Z.UPS!.y + 92} r={14} fill="#1b1d20" stroke="#6f737a" strokeWidth={2} />
        <text x={Z.UPS!.x + 75} y={Z.UPS!.y + 132} fontSize={11} textAnchor="middle" fill="#d6d9dd">Wattana · 1.200 VA / 600 W</text>
      </g>

      {/* Torre, vista trasera */}
      <g filter={M.sombra}>
        <rect x={758} y={140} width={186} height={448} rx={8} fill="#17191c" stroke="#3b3e43" strokeWidth={2} />
      </g>
      <text x={851} y={160} fontSize={11} textAnchor="middle" fill="#b9bdc2">Torre (vista trasera)</text>
      {/* panel trasero de la placa */}
      <rect x={774} y={172} width={96} height={208} rx={3} fill={M.metalOscuro} stroke="#24262a" />
      <text x={822} y={186} fontSize={9} textAnchor="middle" fill="#d6d9dd">panel trasero de la placa</text>
      <rect x={Z.PLACA_VIDEO!.x} y={Z.PLACA_VIDEO!.y} width={Z.PLACA_VIDEO!.w} height={Z.PLACA_VIDEO!.h} rx={3} fill="#0d0e10" stroke="#8a8e94" />
      <text x={c('PLACA_VIDEO')[0]} y={c('PLACA_VIDEO')[1] + 4} fontSize={9} textAnchor="middle" fill="#d6d9dd">video placa</text>
      <rect x={Z.USB_TORRE!.x} y={Z.USB_TORRE!.y} width={Z.USB_TORRE!.w} height={Z.USB_TORRE!.h} rx={3} fill="#2b2e33" />
      {[0, 1, 2, 3].map((i) => <Puerto key={i} x={Z.USB_TORRE!.x + 4 + (i % 2) * 28} y={Z.USB_TORRE!.y + 6 + Math.floor(i / 2) * 22} w={24} h={14} />)}
      <Puerto x={784} y={200} w={24} h={18} tipo="red" />
      <Puerto x={816} y={200} w={24} h={14} />
      {/* ventilador trasero */}
      <circle cx={905} cy={235} r={30} fill={M.rejilla} stroke="#3b3e43" />
      {/* tarjeta gráfica: 3 DisplayPort + 1 HDMI */}
      <rect x={774} y={396} width={156} height={78} rx={3} fill={M.metal} stroke="#6f737a" />
      <text x={852} y={410} fontSize={9} textAnchor="middle" fill="#2a2c30">RTX 5060 · 3 × DP 2.1b + HDMI 2.1b</text>
      <rect x={Z.GPU_DP!.x} y={Z.GPU_DP!.y} width={Z.GPU_DP!.w} height={Z.GPU_DP!.h} rx={3} fill="#1b1d20" />
      {[0, 1, 2].map((i) => <rect key={i} x={Z.GPU_DP!.x + 4 + i * 18} y={Z.GPU_DP!.y + 6} width={14} height={14} rx={2} fill="#0b0c0d" stroke="#8a8e94" />)}
      <rect x={862} y={431} width={20} height={14} rx={2} fill="#0b0c0d" stroke="#8a8e94" />
      <rect x={890} y={420} width={30} height={46} rx={2} fill={M.rejilla} />
      {/* fuente */}
      <rect x={774} y={494} width={156} height={84} rx={4} fill={M.oscuro} stroke="#0c0d0f" />
      <circle cx={820} cy={536} r={32} fill={M.rejilla} stroke="#3b3e43" />
      <rect x={866} y={516} width={40} height={30} rx={3} fill="#0b0c0d" stroke="#8a8e94" />
      <text x={886} y={562} fontSize={9} textAnchor="middle" fill="#b9bdc2">CX650</text>
      {encendido && <circle cx={930} cy={152} r={4} fill="#4cc26a" filter={M.brillo} />}

      {/* Cables conectados */}
      {mon && <CableTrenzado grosor={6} d={curva(500, 410, c(mon)[0] - 20, c(mon)[1], 0.6)} />}
      {e.cables.tablet && <CableTrenzado grosor={3} d={curva(725, 470, c('USB_TORRE')[0] - 20, c('USB_TORRE')[1] - 8, 0.6)} />}
      {e.cables.combo && (
        <g>
          <rect x={c('USB_TORRE')[0] - 4} y={c('USB_TORRE')[1] + 6} width={18} height={10} rx={2} fill="#2b2e33" stroke="#8a8e94" />
          <text x={c('USB_TORRE')[0] + 5} y={c('USB_TORRE')[1] + 30} fontSize={9} textAnchor="middle" fill="#d6d9dd">receptor</text>
        </g>
      )}
      {e.cables['cable-torre'] && <CableTrenzado grosor={7} d={curva(886, 531, c('UPS')[0] + 60, c('UPS')[1] - 20, 0.5)} />}
    </>
  );
}
