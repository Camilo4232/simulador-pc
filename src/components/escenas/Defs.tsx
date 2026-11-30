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
      {/* Malla frontal del chasis */}
      <pattern id="p-malla" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill="#26282c" />
        <rect width="8" height="2" fill="#3b3e43" />
        <rect width="2" height="8" fill="#3b3e43" />
      </pattern>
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

/** Ventilador visto de frente: marco cuadrado, aspas curvas y buje. */
export function VentiladorFrente({ cx, cy, r, girando = false }: { cx: number; cy: number; r: number; girando?: boolean }) {
  const aspas = 7;
  return (
    <g filter={M.sombraSuave}>
      <rect x={cx - r * 1.08} y={cy - r * 1.08} width={r * 2.16} height={r * 2.16} rx={r * 0.18} fill="#1c1e21" stroke="#3a3d42" strokeWidth={2} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => (
        <circle key={`${sx}${sy}`} cx={cx + sx! * r * 0.9} cy={cy + sy! * r * 0.9} r={r * 0.07} fill="#4a4d52" />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="#101113" />
      <g className={girando ? 'girando' : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: aspas }, (_, i) => (
          <path
            key={i}
            d={`M ${cx} ${cy - r * 0.25} C ${cx + r * 0.35} ${cy - r * 0.55}, ${cx + r * 0.75} ${cy - r * 0.55}, ${cx + r * 0.92} ${cy - r * 0.12} C ${cx + r * 0.6} ${cy - r * 0.18}, ${cx + r * 0.3} ${cy - r * 0.08}, ${cx} ${cy - r * 0.25} Z`}
            fill="#3c3f44"
            stroke="#56595e"
            strokeWidth={1}
            transform={`rotate(${(360 / aspas) * i} ${cx} ${cy})`}
          />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={r * 0.3} fill="url(#g-buje)" stroke="#55595f" strokeWidth={1.5} />
    </g>
  );
}

/** Cable trenzado: curva oscura con un brillo encima. */
export function CableTrenzado({ d, grosor = 6 }: { d: string; grosor?: number }) {
  return (
    <g filter={M.sombraSuave}>
      <path d={d} stroke="#16171a" strokeWidth={grosor} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#4b4f55" strokeWidth={grosor * 0.35} fill="none" strokeLinecap="round" strokeDasharray="3 4" />
    </g>
  );
}

/** Curva entre dos puntos (para cables). */
export function curva(x1: number, y1: number, x2: number, y2: number, comba = 0.5): string {
  const mx = x1 + (x2 - x1) * comba;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}
