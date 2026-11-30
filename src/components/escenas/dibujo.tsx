// Piezas de dibujo comunes (SVG). Escala de grises; el color queda para los estados.
import type { Zona } from './zonas';

export const C = {
  fondo: '#ffffff',
  mesa: '#f1f1f1',
  placa: '#d6d6d6',
  placaBorde: '#4a4a4a',
  pieza: '#9a9a9a',
  piezaOscura: '#3c3c3c',
  linea: '#222222',
  texto: '#111111',
  suave: '#bdbdbd',
  cable: '#555555',
};

export function Caja({ x, y, w, h, fill = C.pieza, stroke = C.linea, texto, tam = 13, colorTexto = C.texto, rx = 3, sw = 1.5 }: {
  x: number; y: number; w: number; h: number; fill?: string; stroke?: string; texto?: string; tam?: number;
  colorTexto?: string; rx?: number; sw?: number;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={sw} rx={rx} />
      {texto && (
        <text x={x + w / 2} y={y + h / 2} fontSize={tam} textAnchor="middle" dominantBaseline="middle" fill={colorTexto}>
          {texto}
        </text>
      )}
    </g>
  );
}

/** Dibuja la zona como pieza (usa las coordenadas de la zona). */
export function EnZona({ z, ...resto }: { z: Zona | undefined; fill?: string; texto?: string; tam?: number; colorTexto?: string; stroke?: string }) {
  if (!z) return null;
  return <Caja x={z.x} y={z.y} w={z.w} h={z.h} {...resto} />;
}

export function Ventilador({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#e9e9e9" stroke={C.linea} strokeWidth={1.5} />
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          d={`M ${cx} ${cy} q ${r * 0.5} ${-r * 0.2} ${r * 0.8} ${r * 0.1}`}
          stroke={C.piezaOscura}
          strokeWidth={2}
          fill="none"
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.18} fill={C.piezaOscura} />
    </g>
  );
}

/** Cable conectado: una curva entre dos puntos. */
export function Cable({ x1, y1, x2, y2, grosor = 4 }: { x1: number; y1: number; x2: number; y2: number; grosor?: number }) {
  const mx = (x1 + x2) / 2;
  return <path d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} stroke={C.cable} strokeWidth={grosor} fill="none" strokeLinecap="round" />;
}

export const centro = (z: Zona | undefined): [number, number] => (z ? [z.x + z.w / 2, z.y + z.h / 2] : [0, 0]);

export function porId(zonas: Zona[]): Record<string, Zona> {
  return Object.fromEntries(zonas.map((z) => [z.id, z]));
}
