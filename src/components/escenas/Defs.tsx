// Recursos de dibujo compartidos por las escenas (degradados, texturas y sombras). Se repiten idénticos en cada SVG.
// Paleta de materiales en grises (PCB oscuro, metal, plástico negro) y dorado solo para contactos y pines.

export const M = {
  metal: 'url(#g-metal)',
  metalV: 'url(#g-metal-v)',
  metalOscuro: 'url(#g-metal-oscuro)',
  pcb: 'url(#g-pcb)',
  plastico: 'url(#g-plastico)',
  oscuro: 'url(#g-oscuro)',
  dorado: 'url(#g-dorado)',
  pantalla: 'url(#g-pantalla)',
  mesa: 'url(#g-mesa)',
  pared: 'url(#g-pared)',
  carton: 'url(#g-carton)',
  vidrio: 'url(#g-vidrio)',
  pistas: 'url(#p-pistas)',
  pines: 'url(#p-pines)',
  aletas: 'url(#p-aletas)',
  aletasH: 'url(#p-aletas-h)',
  rejilla: 'url(#p-rejilla)',
  malla: 'url(#p-malla)',
  madera: 'url(#p-madera)',
  piano: 'url(#g-piano)',
  esd: 'url(#p-esd)',
  sombra: 'url(#f-sombra)',
  sombraSuave: 'url(#f-sombra-suave)',
  brillo: 'url(#f-brillo)',
};

export const TEXTO_SERIGRAFIA = '#c8ccd2';

export function Defs() {
  return (
    <defs>
      <linearGradient id="g-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6f7f8" />
        <stop offset="0.45" stopColor="#b9bdc2" />
        <stop offset="0.6" stopColor="#e3e5e8" />
        <stop offset="1" stopColor="#9da1a7" />
      </linearGradient>
      <linearGradient id="g-metal-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#eef0f2" />
        <stop offset="0.5" stopColor="#b3b7bc" />
        <stop offset="1" stopColor="#8e9298" />
      </linearGradient>
      <linearGradient id="g-metal-oscuro" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#6b7077" />
        <stop offset="0.5" stopColor="#43474d" />
        <stop offset="1" stopColor="#5a5e64" />
      </linearGradient>
      <linearGradient id="g-pcb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3a3f45" />
        <stop offset="1" stopColor="#202327" />
      </linearGradient>
      <linearGradient id="g-plastico" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#151618" />
        <stop offset="0.5" stopColor="#2b2d31" />
        <stop offset="1" stopColor="#121314" />
      </linearGradient>
      <linearGradient id="g-oscuro" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4b4f55" />
        <stop offset="1" stopColor="#1e2023" />
      </linearGradient>
      <linearGradient id="g-dorado" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f1d78a" />
        <stop offset="0.5" stopColor="#c69c3a" />
        <stop offset="1" stopColor="#e5c46b" />
      </linearGradient>
      <linearGradient id="g-pantalla" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#353b44" />
        <stop offset="1" stopColor="#0d0f12" />
      </linearGradient>
      <linearGradient id="g-mesa" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9d6d1" />
        <stop offset="1" stopColor="#b9b5ae" />
      </linearGradient>
      <linearGradient id="g-pared" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f3f5" />
        <stop offset="1" stopColor="#dfe2e6" />
      </linearGradient>
      <linearGradient id="g-carton" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e9e7e3" />
        <stop offset="1" stopColor="#cfccc6" />
      </linearGradient>
      <linearGradient id="g-vidrio" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.08" />
        <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.22" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
      </linearGradient>
      <radialGradient id="g-buje" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#5d6168" />
        <stop offset="1" stopColor="#1b1d20" />
      </radialGradient>

      {/* Pistas de la placa */}
      <pattern id="p-pistas" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M0 12 H22 L34 24 H60 M0 40 H14 L26 52 H60 M44 0 V10 L52 18 V60" stroke="#4a5057" strokeWidth="1.2" fill="none" opacity="0.7" />
        <circle cx="22" cy="12" r="1.6" fill="#59606a" />
        <circle cx="26" cy="52" r="1.6" fill="#59606a" />
      </pattern>
      {/* Pines dorados del socket */}
      <pattern id="p-pines" width="7" height="7" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#2a2c30" />
        <circle cx="3.5" cy="3.5" r="1.4" fill="#d4b057" />
      </pattern>
      {/* Aletas de disipador (verticales y horizontales) */}
      <pattern id="p-aletas" width="6" height="10" patternUnits="userSpaceOnUse">
        <rect width="6" height="10" fill="#c9ccd0" />
        <rect width="2" height="10" fill="#8d9197" />
      </pattern>
      <pattern id="p-aletas-h" width="10" height="5" patternUnits="userSpaceOnUse">
        <rect width="10" height="5" fill="#cfd2d6" />
        <rect width="10" height="1.6" fill="#8f9399" />
      </pattern>
      {/* Rejilla de ventilación */}
      <pattern id="p-rejilla" width="9" height="9" patternUnits="userSpaceOnUse">
        <rect width="9" height="9" fill="#2a2c30" />
        <circle cx="4.5" cy="4.5" r="2.4" fill="#0e0f11" />
      </pattern>
      {/* Malla frontal del chasis: chapa perforada con agujeros redondos en tresbolillo (deja ver lo que hay detrás) */}
      <pattern id="p-malla" width="7" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0 H7 V6 H0 Z M3.5 3 m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0 Z M0 0 m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0 Z M7 0 m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0 Z M0 6 m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0 Z M7 6 m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0 Z"
          fill="#2e3136" fillRule="evenodd" />
      </pattern>
      {/* Madera clara del escritorio: vetas largas y onduladas */}
      <pattern id="p-madera" width="420" height="60" patternUnits="userSpaceOnUse">
        <rect width="420" height="60" fill="#c9a77f" />
        <path d="M0 8 C 80 4, 160 14, 240 9 S 380 4, 420 8" stroke="#b38f66" strokeWidth="3" fill="none" opacity="0.7" />
        <path d="M0 22 C 100 26, 180 16, 260 21 S 360 28, 420 22" stroke="#bd9a71" strokeWidth="1.5" fill="none" />
        <path d="M0 34 C 60 30, 150 40, 230 35 S 350 30, 420 34" stroke="#ad8960" strokeWidth="2.2" fill="none" opacity="0.6" />
        <path d="M0 48 C 90 52, 200 44, 280 49 S 380 54, 420 48" stroke="#b8956b" strokeWidth="1.2" fill="none" />
        <ellipse cx="300" cy="35" rx="16" ry="3.5" fill="none" stroke="#a98458" strokeWidth="1.2" opacity="0.6" />
      </pattern>
      <linearGradient id="g-piano" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3a3d42" />
        <stop offset="0.35" stopColor="#141518" />
        <stop offset="0.7" stopColor="#0b0c0e" />
        <stop offset="1" stopColor="#25272b" />
      </linearGradient>
      <linearGradient id="g-aspa" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4a4e54" />
        <stop offset="1" stopColor="#202226" />
      </linearGradient>
      {/* Tapete antiestático de la mesa */}
      <pattern id="p-esd" width="50" height="50" patternUnits="userSpaceOnUse">
        <rect width="50" height="50" fill="#5d6166" />
        <path d="M0 0 H50 M0 0 V50" stroke="#6b7076" strokeWidth="1" />
      </pattern>

      <filter id="f-sombra" x="-10%" y="-10%" width="130%" height="130%">
        <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity="0.45" />
      </filter>
      <filter id="f-sombra-suave" x="-10%" y="-10%" width="130%" height="130%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000" floodOpacity="0.4" />
      </filter>
      <filter id="f-brillo" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

/** Ventilador visto de frente (RS120): marco cuadrado con esquinas redondeadas, pared circular, 9 aspas curvas y buje. */
export function VentiladorFrente({ cx, cy, r, girando = false }: { cx: number; cy: number; r: number; girando?: boolean }) {
  const aspas = 9;
  return (
    <g filter={M.sombraSuave}>
      <rect x={cx - r * 1.08} y={cy - r * 1.08} width={r * 2.16} height={r * 2.16} rx={r * 0.12} fill="#17181b" stroke="#2f3236" strokeWidth={2} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => (
        <g key={`${sx}${sy}`}>
          <circle cx={cx + sx! * r * 0.9} cy={cy + sy! * r * 0.9} r={r * 0.09} fill="#0e0f11" stroke="#3a3d42" strokeWidth={1} />
          <circle cx={cx + sx! * r * 0.9} cy={cy + sy! * r * 0.9} r={r * 0.035} fill="#55595f" />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={r * 1.0} fill="#0b0c0d" />
      <circle cx={cx} cy={cy} r={r * 0.99} fill="none" stroke="#33363b" strokeWidth={r * 0.04} />
      <g className={girando ? 'girando' : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: aspas }, (_, i) => (
          <path
            key={i}
            d={`M ${cx + r * 0.05} ${cy - r * 0.3} C ${cx + r * 0.32} ${cy - r * 0.62}, ${cx + r * 0.7} ${cy - r * 0.66}, ${cx + r * 0.95} ${cy - r * 0.28} C ${cx + r * 0.68} ${cy - r * 0.3}, ${cx + r * 0.36} ${cy - r * 0.2}, ${cx + r * 0.05} ${cy - r * 0.3} Z`}
            fill="url(#g-aspa)"
            stroke="#5a5e64"
            strokeWidth={0.8}
            transform={`rotate(${(360 / aspas) * i} ${cx} ${cy})`}
          />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={r * 0.32} fill="url(#g-buje)" stroke="#45484d" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={r * 0.21} fill="none" stroke="#6b6f75" strokeWidth={1} opacity={0.8} />
    </g>
  );
}

/** Cable con funda trenzada: curva oscura con dos hilos cruzados encima (el tejido) y un brillo. */
export function CableTrenzado({ d, grosor = 6 }: { d: string; grosor?: number }) {
  const paso = Math.max(3, grosor * 0.7);
  return (
    <g filter={M.sombraSuave}>
      <path d={d} stroke="#121315" strokeWidth={grosor} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#3a3d42" strokeWidth={grosor * 0.7} fill="none" strokeDasharray={`${paso * 0.5} ${paso * 0.5}`} opacity={0.55} />
      <path d={d} stroke="#2a2c30" strokeWidth={grosor * 0.7} fill="none" strokeDasharray={`${paso * 0.5} ${paso * 0.5}`} strokeDashoffset={paso * 0.5} opacity={0.5} />
      <path d={d} stroke="#6a6e74" strokeWidth={Math.max(0.8, grosor * 0.16)} fill="none" strokeLinecap="round" opacity={0.45} transform={`translate(0 ${-grosor * 0.18})`} />
    </g>
  );
}

/** Curva entre dos puntos (para cables). */
export function curva(x1: number, y1: number, x2: number, y2: number, comba = 0.5): string {
  const mx = x1 + (x2 - x1) * comba;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}
