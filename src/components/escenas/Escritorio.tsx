import type { ArmadoEstado } from '../../logic/armado';
import { CableTrenzado, Defs, M, curva } from './Defs';
import { ESCRITORIO, type Zona } from './zonas';

/** Teclas del MK540 en el dibujo: filas de la distribución en español (anchos en unidades), en x de 214 a 452. */
const FILAS_2D: number[][] = [
  [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.25, -3.5, 1, 1, 1],
  [1.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75, -1.25, 1, -1.25, 1, 1, 1, 1],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25, -0.25, 1, 1, 1, -0.25, 2, 1],
];
const TECLAS = (() => {
  const u = 238 / 22.75;
  const out: { x: number; y: number; w: number; h: number }[] = [];
  FILAS_2D.forEach((fila, f) => {
    let cx = 0;
    fila.forEach((w, i) => {
      if (w < 0) {
        cx -= w;
        return;
      }
      // "+" e "Intro" del teclado numérico ocupan dos filas
      const alta = (f === 2 || f === 4) && i === fila.length - 1;
      out.push({ x: 214 + cx * u, y: 537 + f * 8.6 + (f > 0 ? 2 : 0), w: w * u - 1.4, h: alta ? 15.8 : 7.2 });
      cx += w;
    });
  });
  return out;
})();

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
      <defs>
        <linearGradient id="g-luz-mesa" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.12" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1000} height={625} fill={M.pared} />
      {/* Escritorio de madera */}
      <rect x={0} y={420} width={1000} height={205} fill={M.madera} />
      <rect x={0} y={420} width={1000} height={205} fill="url(#g-luz-mesa)" />
      <rect x={0} y={420} width={1000} height={5} fill="#a98a64" />

      {/* Monitor ProArt: base rectangular y columna oscuras, bisel fino en tres lados y "mentón" abajo */}
      <g filter={M.sombra}>
        <path d="M 412 436 L 588 436 L 568 414 L 432 414 Z" fill={M.metalOscuro} stroke="#2a2c30" />
        <rect x={476} y={300} width={48} height={116} rx={4} fill={M.metalOscuro} stroke="#2a2c30" />
        <ellipse cx={500} cy={372} rx={9} ry={14} fill="#0d0e10" />
        <rect x={264} y={26} width={472} height={292} rx={6} fill="#141518" />
      </g>
      <rect x={266} y={300} width={468} height={18} rx={3} fill="#1b1c1f" />
      <rect x={268} y={28} width={464} height={270} rx={2} fill={encendido && conGpu ? '#1a2128' : M.pantalla} />
      {encendido && conGpu && (
        <g>
          <rect x={268} y={28} width={464} height={270} rx={2} fill="url(#g-vidrio)" />
          <text x={500} y={156} fontSize={18} fill="#e6e8ea" textAnchor="middle">Señal recibida</text>
          <text x={500} y={182} fontSize={12} fill="#b9bdc2" textAnchor="middle">DisplayPort · 2560 × 1440</text>
        </g>
      )}
      {!encendido && <rect x={268} y={28} width={464} height={270} rx={2} fill="url(#g-vidrio)" opacity={0.6} />}
      <text x={500} y={313} fontSize={9} fill="#9a9ea4" textAnchor="middle">ASUS ProArt PA278QGV · 27"</text>
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={690 + i * 7} y={319} width={4} height={2} rx={1} fill="#2a2c30" />)}
      {encendido && <circle cx={724} cy={309} r={2.5} fill="#f2f3f5" filter={M.brillo} />}

      {/* Tableta Wacom One M: área activa con las esquinas marcadas, y el lápiz */}
      <g filter={M.sombra}>
        <rect x={505} y={450} width={220} height={136} rx={12} fill="#1b1d20" stroke="#2c2f33" />
        <rect x={525} y={466} width={180} height={104} rx={3} fill="#25282c" />
        {[[525, 466, 1, 1], [705, 466, -1, 1], [525, 570, 1, -1], [705, 570, -1, -1]].map(([x, y, sx, sy]) => (
          <path key={`${x}-${y}`} d={`M ${x! + 3 * sx!} ${y! + 12 * sy!} V ${y! + 3 * sy!} H ${x! + 12 * sx!}`} stroke="#8d939a" strokeWidth={1.5} fill="none" />
        ))}
        <rect x={716} y={452} width={10} height={4} rx={1} fill="#050506" />
        <g transform="rotate(4 740 523)">
          <rect x={736} y={462} width={8} height={112} rx={4} fill="#2a2c30" stroke="#3a3d42" />
          <path d="M 736 574 L 740 586 L 744 574 Z" fill="#15161a" />
          <rect x={736} y={462} width={8} height={10} rx={3} fill="#8b8f95" />
          <rect x={738.5} y={530} width={3} height={14} rx={1.5} fill="#15161a" />
        </g>
      </g>
      <text x={548} y={462} fontSize={9} fill="#9fa3a9">Wacom One</text>

      {/* Teclado MK540 (tamaño completo, con teclado numérico y apoyamuñecas) y mouse */}
      <g filter={M.sombraSuave}>
        <rect x={208} y={532} width={250} height={74} rx={7} fill="#1c1d20" stroke="#2c2f33" />
        <rect x={212} y={590} width={242} height={13} rx={5} fill="#232528" />
        {TECLAS.map((t, i) => (
          <g key={i}>
            <rect x={t.x} y={t.y} width={t.w} height={t.h} rx={1.6} fill="#2e3035" />
            <rect x={t.x + 0.8} y={t.y + 0.6} width={t.w - 1.6} height={t.h - 2.2} rx={1.2} fill="#3c3f44" />
          </g>
        ))}
      </g>
      <g filter={M.sombraSuave}>
        <path d="M 476 548 C 492 548, 494 566, 492 580 C 490 594, 462 594, 460 580 C 458 566, 460 548, 476 548 Z" fill="#1d1e22" stroke="#2f3236" />
        <path d="M 476 549 V 566" stroke="#0b0c0d" strokeWidth={1} />
        <rect x={474} y={553} width={4} height={8} rx={2} fill="#4a4d52" />
      </g>
      <text x={332} y={526} fontSize={11} fill="#6b5a45" textAnchor="middle">Teclado y mouse MK540</text>

      {/* UPS Wattana: frente de piano negro con la pantalla y el botón */}
      <g filter={M.sombra}>
        <rect x={Z.UPS!.x} y={Z.UPS!.y} width={Z.UPS!.w} height={Z.UPS!.h} rx={8} fill={M.piano} stroke="#0c0d0f" />
        <rect x={Z.UPS!.x + 4} y={Z.UPS!.y + 4} width={Z.UPS!.w - 8} height={22} rx={6} fill="#ffffff" opacity={0.05} />
        <rect x={Z.UPS!.x + 26} y={Z.UPS!.y + 18} width={98} height={42} rx={5} fill="#2a2c30" />
        <rect x={Z.UPS!.x + 30} y={Z.UPS!.y + 22} width={90} height={34} rx={3} fill={encendido ? '#2a3b2f' : '#121315'} stroke="#3b3e43" />
        <text x={Z.UPS!.x + 75} y={Z.UPS!.y + 44} fontSize={12} textAnchor="middle" fill={encendido ? '#bfe3c6' : '#55595f'}>{encendido ? 'EN LÍNEA' : '— — —'}</text>
        <circle cx={Z.UPS!.x + 75} cy={Z.UPS!.y + 92} r={15} fill="none" stroke={encendido ? '#4cc26a' : '#2f4a37'} strokeWidth={2} />
        <circle cx={Z.UPS!.x + 75} cy={Z.UPS!.y + 92} r={12} fill={M.metalOscuro} stroke="#6f737a" strokeWidth={1} />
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
