import type { ArmadoEstado } from '../../logic/armado';
import { C, Cable, Caja, EnZona, centro, porId } from './dibujo';
import { ESCRITORIO } from './zonas';

const Z = porId(ESCRITORIO);

/** Escritorio con los periféricos (paso 12). La torre se ve por detrás (panel trasero). Esquema, no a escala. */
export function Escritorio({ e }: { e: ArmadoEstado }) {
  const mon = e.cables['cable-monitor'];
  const encendido = !!e.flags.encendido;
  return (
    <g>
      <rect x={0} y={0} width={1000} height={625} fill={C.mesa} />
      {/* Escritorio */}
      <rect x={0} y={585} width={1000} height={40} fill="#cfcfcf" stroke={C.linea} />
      {/* Monitor */}
      <rect x={280} y={30} width={440} height={270} fill={encendido ? '#2b2b2b' : '#3c3c3c'} stroke={C.linea} strokeWidth={4} rx={6} />
      <text x={500} y={160} fontSize={16} fill="#fff" textAnchor="middle">ASUS ProArt PA278QGV</text>
      <text x={500} y={184} fontSize={13} fill="#ddd" textAnchor="middle">27", 2560 × 1440, 120 Hz</text>
      {encendido && <text x={500} y={215} fontSize={14} fill="#fff" textAnchor="middle">Señal recibida</text>}
      <rect x={480} y={300} width={40} height={110} fill={C.pieza} stroke={C.linea} />
      <rect x={410} y={405} width={180} height={16} fill={C.pieza} stroke={C.linea} rx={4} />
      <text x={500} y={322} fontSize={11} textAnchor="middle">DP 1.4 · HDMI 2.1</text>

      {/* Tableta y combo */}
      <Caja x={330} y={440} w={210} h={110} fill="#e9e9e9" texto="Wacom One M" tam={14} />
      <Caja x={560} y={545} w={240} h={34} fill="#e9e9e9" texto="Teclado MK540" tam={13} />
      <ellipse cx={840} cy={560} rx={22} ry={16} fill="#e9e9e9" stroke={C.linea} />

      {/* Torre, vista trasera */}
      <rect x={760} y={150} width={180} height={430} fill="#f7f7f7" stroke={C.linea} strokeWidth={3} rx={6} />
      <text x={850} y={170} fontSize={12} textAnchor="middle">Torre (vista trasera)</text>
      <rect x={775} y={185} width={90} height={190} fill="#e0e0e0" stroke={C.linea} />
      <text x={820} y={200} fontSize={10} textAnchor="middle">panel trasero placa</text>
      <EnZona z={Z.PLACA_VIDEO} fill={C.suave} texto="Video placa" tam={10} />
      <EnZona z={Z.USB_TORRE} fill={C.suave} texto="USB" tam={11} />
      <rect x={775} y={400} width={150} height={70} fill="#d0d0d0" stroke={C.linea} />
      <text x={850} y={415} fontSize={10} textAnchor="middle">RTX 5060: 3 × DP 2.1b + HDMI</text>
      <EnZona z={Z.GPU_DP} fill={C.piezaOscura} texto="DP" tam={11} colorTexto="#fff" />
      <rect x={775} y={490} width={150} height={70} fill={C.piezaOscura} stroke={C.linea} />
      <text x={850} y={530} fontSize={11} fill="#fff" textAnchor="middle">Fuente</text>
      {encendido && <circle cx={920} cy={170} r={6} fill="#1b7a38" />}

      {/* UPS */}
      <EnZona z={Z.UPS} fill={C.piezaOscura} texto="UPS Wattana" tam={14} colorTexto="#fff" />
      <text x={115} y={565} fontSize={11} fill="#fff" textAnchor="middle">1.200 VA / 600 W</text>

      {/* Cables conectados */}
      {mon && <Cable x1={500} y1={410} x2={centro(Z[mon])[0]} y2={centro(Z[mon])[1]} grosor={5} />}
      {e.cables.tablet && <Cable x1={540} y1={480} x2={centro(Z.USB_TORRE)[0]} y2={centro(Z.USB_TORRE)[1] - 10} grosor={3} />}
      {e.cables.combo && <Cable x1={700} y1={545} x2={centro(Z.USB_TORRE)[0]} y2={centro(Z.USB_TORRE)[1] + 10} grosor={2} />}
      {e.cables['cable-torre'] && <Cable x1={850} y1={560} x2={centro(Z.UPS)[0] + 60} y2={centro(Z.UPS)[1]} grosor={5} />}
    </g>
  );
}
