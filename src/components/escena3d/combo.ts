// Combo Logitech MK540 Advanced (teclado y mouse), hecho en código. Medidas de la ficha de Logitech: teclado de
// 457,3 × 193,5 × 24 mm y mouse de 111,5 × 61,8 × 39,2 mm. Lo demás se midió en las fotos de producto de Logitech, que
// se usaron solo como referencia: la posición de cada tecla (detectada en la foto de arriba), el perfil de cuña del
// teclado (foto de costado) y la silueta del mouse. La distribución es la de español de Latinoamérica, como se vende en
// Colombia (ISO: Enter alto y "<" junto al Shift izquierdo). Sin el logo de la marca.
//
// Ejes: x a lo ancho, y hacia arriba desde el escritorio, z hacia quien escribe. El origen de cada pieza queda en el
// escritorio, bajo el centro de su huella. En los datos, "c" es la distancia en cm desde el borde de atrás del teclado
// y "x" desde su borde izquierdo; en el mouse, "d" es la distancia desde la punta.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mapasGrano, texturaDibujada } from './acabados';

type Tabla = [number, number][];

/** Interpolación lineal en una tabla ordenada [clave, valor]. */
function tramo(t: Tabla, c: number): number {
  if (c <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [c1, v1] = t[i]!;
    if (c <= c1) {
      const [c0, v0] = t[i - 1]!;
      return v0 + ((v1 - v0) * (c - c0)) / (c1 - c0);
    }
  }
  return t[t.length - 1]![1];
}

/** Como `tramo`, pero con una curva suave (Hermite cúbica) entre los puntos, para superficies sin quiebres. */
function suave(t: Tabla, c: number): number {
  const n = t.length;
  if (c <= t[0]![0]) return t[0]![1];
  if (c >= t[n - 1]![0]) return t[n - 1]![1];
  let i = 0;
  while (c > t[i + 1]![0]) i++;
  const [x0, y0] = t[Math.max(0, i - 1)]!;
  const [x1, y1] = t[i]!;
  const [x2, y2] = t[i + 1]!;
  const [x3, y3] = t[Math.min(n - 1, i + 2)]!;
  const h = x2 - x1;
  const m1 = (y2 - y0) / (x2 - x0);
  const m2 = (y3 - y1) / (x3 - x1);
  const u = (c - x1) / h;
  const [u2, u3] = [u * u, u * u * u];
  return (2 * u3 - 3 * u2 + 1) * y1 + (u3 - 2 * u2 + u) * h * m1 + (-2 * u3 + 3 * u2) * y2 + (u3 - u2) * h * m2;
}

/**
 * Superficie hecha con anillos (secciones transversales) que avanzan en z: cada franja une el punto j con el k de
 * todos los anillos. Los puntos de un anillo van en sentido horario vistos desde +z (arriba de izquierda a derecha,
 * baja por la derecha, vuelve por abajo y sube por la izquierda), así las normales salen hacia afuera.
 */
function franja(anillos: THREE.Vector3[][], j: number, k: number, uv: (p: THREE.Vector3) => [number, number]): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  anillos.forEach((a, i) => {
    for (const p of [a[j]!, a[k]!]) {
      pos.push(p.x, p.y, p.z);
      uvs.push(...uv(p));
    }
    if (i > 0) {
      const b = (i - 1) * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Como `franja`, pero de los puntos j0…j1 seguidos y con los vértices compartidos, para que la superficie se vea lisa. */
function rejilla(anillos: THREE.Vector3[][], j0: number, j1: number, uv: (p: THREE.Vector3) => [number, number]): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const n = j1 - j0 + 1;
  anillos.forEach((a, i) => {
    for (let j = j0; j <= j1; j++) {
      const p = a[j]!;
      pos.push(p.x, p.y, p.z);
      uvs.push(...uv(p));
    }
    if (i > 0) {
      for (let j = 0; j < n - 1; j++) {
        const b = (i - 1) * n + j;
        idx.push(b, b + n, b + 1, b + 1, b + n, b + n + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tapa de un anillo (abanico desde su centro); `atras` la orienta hacia −z. */
function tapa(anillo: THREE.Vector3[], atras: boolean): THREE.BufferGeometry {
  const centro = anillo.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(anillo.length);
  const pos: number[] = [centro.x, centro.y, centro.z];
  for (const p of anillo) pos.push(p.x, p.y, p.z);
  const idx: number[] = [];
  for (let j = 0; j < anillo.length; j++) {
    const a = 1 + j;
    const b = 1 + ((j + 1) % anillo.length);
    if (atras) idx.push(0, a, b);
    else idx.push(0, b, a);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((anillo.length + 1) * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Rectángulo de esquinas redondeadas centrado en el origen, en el plano (x, y) de una Shape. */
function rectRedondeado(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const [a, b] = [w / 2, h / 2];
  const rr = Math.min(r, a, b);
  s.moveTo(-a + rr, -b);
  s.lineTo(a - rr, -b);
  s.quadraticCurveTo(a, -b, a, -b + rr);
  s.lineTo(a, b - rr);
  s.quadraticCurveTo(a, b, a - rr, b);
  s.lineTo(-a + rr, b);
  s.quadraticCurveTo(-a, b, -a, b - rr);
  s.lineTo(-a, -b + rr);
  s.quadraticCurveTo(-a, -b, -a + rr, -b);
  return s;
}

/** Losa de `alto` con bisel, a partir de una Shape en planta (la y de la Shape es −z); la base queda en y = 0. */
function losaDeForma(forma: THREE.Shape, alto: number, bisel: number, curvas = 6): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: Math.max(0.005, alto - 2 * bisel), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: curvas,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bisel, 0);
  return geo;
}

// --- Teclado: medidas ------------------------------------------------------------------------------------------------

const T = { ancho: 45.73, fondo: 19.35 };
/** Radio de las esquinas en planta: atrás y en el apoyamuñecas (foto de arriba). */
const R_ATRAS = 1.3;
const R_FRENTE = 2.2;
/** Perfil del costado, de la foto de perfil (c → alto sobre el escritorio): arriba, costura oscuro/claro y abajo. */
const ARRIBA: Tabla = [[0, 1.98], [0.3, 2.1], [0.8, 2.13], [2.56, 2.04], [14.37, 1.7], [15, 1.61], [16, 1.47], [17, 1.26], [18, 0.98], [18.8, 0.75], [19.35, 0.49]];
const COSTURA: Tabla = [[0, 1.9], [0.35, 1.77], [2.1, 1.28], [14, 0.85], [18.8, 0.35], [19.35, 0.3]];
const ABAJO: Tabla = [[0, 1.93], [0.35, 1.06], [0.7, 0.52], [1.05, 0.11], [4.0, 0.1], [4.15, 0.24], [16.7, 0.24], [18.1, 0.26], [19.35, 0.36]];
/** Bandeja negra brillante donde van las teclas (foto de arriba). */
const BANDEJA = { x0: 1.11, x1: 44.8, c0: 2.56, c1: 14.37 };
/** Alturas sobre la bandeja: marcos de las islas de teclas y teclas. */
const MARCO = { y0: 0.03, y1: 0.19, margen: 0.17 };
const TECLA = { y0: 0.12, alto: 0.24 };
const TOPE_TECLAS = TECLA.y0 + TECLA.alto;

function semiancho(c: number): number {
  const m = T.ancho / 2;
  if (c < R_ATRAS) {
    const d = R_ATRAS - c;
    return m - R_ATRAS + Math.sqrt(Math.max(0, R_ATRAS * R_ATRAS - d * d));
  }
  const f = T.fondo - R_FRENTE;
  if (c > f) {
    const d = c - f;
    return m - R_FRENTE + Math.sqrt(Math.max(0, R_FRENTE * R_FRENTE - d * d));
  }
  return m;
}

// --- Teclado: distribución -------------------------------------------------------------------------------------------

type Icono = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => void;

interface Tecla {
  x0: number;
  x1: number;
  c0: number;
  c1: number;
  /** Isla (marco negro) a la que pertenece. */
  isla: string;
  /** Leyendas: una o dos (la de arriba primero). */
  t?: string[];
  al?: 'i' | 'd';
  /** Ícono pequeño a la derecha (teclas F) o en lugar del texto. */
  ic?: Icono;
  enter?: boolean;
}

const ICONOS: Record<string, Icono> = {
  calculadora: (g, x, y, s) => {
    g.lineWidth = s * 0.08;
    g.strokeRect(x - s * 0.28, y - s * 0.4, s * 0.56, s * 0.8);
    g.fillRect(x - s * 0.18, y - s * 0.3, s * 0.36, s * 0.14);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(x - s * 0.18 + j * s * 0.13, y - s * 0.06 + i * s * 0.14, s * 0.08, s * 0.08);
  },
  bateria: (g, x, y, s) => {
    g.fillRect(x - s * 0.32, y - s * 0.16, s * 0.56, s * 0.32);
    g.fillRect(x + s * 0.24, y - s * 0.07, s * 0.08, s * 0.14);
  },
  candado: (g, x, y, s) => {
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.arc(x, y - s * 0.08, s * 0.16, Math.PI, 0);
    g.stroke();
    g.fillRect(x - s * 0.25, y - s * 0.08, s * 0.5, s * 0.38);
  },
  casa: (g, x, y, s) => {
    g.lineWidth = s * 0.08;
    g.beginPath();
    g.moveTo(x - s * 0.32, y - s * 0.02);
    g.lineTo(x, y - s * 0.32);
    g.lineTo(x + s * 0.32, y - s * 0.02);
    g.moveTo(x - s * 0.22, y - s * 0.1);
    g.lineTo(x - s * 0.22, y + s * 0.28);
    g.lineTo(x + s * 0.22, y + s * 0.28);
    g.lineTo(x + s * 0.22, y - s * 0.1);
    g.stroke();
  },
  documento: (g, x, y, s) => {
    g.lineWidth = s * 0.08;
    g.strokeRect(x - s * 0.3, y - s * 0.32, s * 0.5, s * 0.64);
    g.fillRect(x + s * 0.08, y - s * 0.04, s * 0.3, s * 0.08);
    g.fillRect(x + s * 0.19, y - s * 0.15, s * 0.08, s * 0.3);
  },
  redactar: (g, x, y, s) => {
    g.lineWidth = s * 0.08;
    g.strokeRect(x - s * 0.36, y - s * 0.2, s * 0.62, s * 0.48);
    g.beginPath();
    g.moveTo(x - s * 0.05, y + s * 0.1);
    g.lineTo(x + s * 0.36, y - s * 0.32);
    g.stroke();
  },
  menu: (g, x, y, s) => {
    g.lineWidth = s * 0.07;
    g.strokeRect(x - s * 0.3, y - s * 0.24, s * 0.6, s * 0.48);
    for (let i = 0; i < 3; i++) g.fillRect(x - s * 0.18, y - s * 0.12 + i * s * 0.12, s * 0.36, s * 0.05);
  },
  guardar: (g, x, y, s) => {
    g.lineWidth = s * 0.08;
    g.strokeRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6);
    g.fillRect(x - s * 0.16, y - s * 0.3, s * 0.3, s * 0.2);
    g.fillRect(x - s * 0.18, y + s * 0.06, s * 0.36, s * 0.24);
  },
};

/** Texto de un ícono de las teclas F (los atajos de la segunda función), en la letra del sistema. */
const conTexto = (t: string): Icono => (g, x, y, s) => {
  g.font = `400 ${Math.round(s * 0.62)}px "Segoe UI Symbol", "Segoe UI", sans-serif`;
  g.fillText(t, x, y);
};

/** Las 108 teclas del MK540 en español de Latinoamérica (posiciones en cm medidas en la foto de arriba). */
function distribucion(): Tecla[] {
  const L: Tecla[] = [];
  const serie = (isla: string, x0: number, paso: number, ancho: number, c0: number, c1: number, ley: (string | string[])[]) =>
    ley.forEach((l, i) => L.push({ x0: x0 + i * paso, x1: x0 + i * paso + ancho, c0, c1, isla, t: Array.isArray(l) ? l : [l] }));
  const una = (isla: string, x0: number, x1: number, c0: number, c1: number, t?: string[], extra: Partial<Tecla> = {}) =>
    L.push({ x0, x1, c0, c1, isla, t, ...extra });

  // Fila de funciones (más baja): Esc, F1–F12 en tres grupos, Impr/Bloq/Pausa y las cuatro teclas de atajos
  const [f0, f1] = [3.0, 3.93];
  una('esc', 1.56, 3.12, f0, f1, ['Esc']);
  // Atajos de la foto: atrás, adelante, nuevo, cerrar, buscar, alejar, acercar, redactar, guardar, imprimir, ajustes y
  // suspender
  const atajosF: Icono[] = [
    conTexto('←'), conTexto('→'), ICONOS.documento!, conTexto('✕'), conTexto('⌕'), conTexto('⊖'), conTexto('⊕'),
    ICONOS.redactar!, ICONOS.guardar!, conTexto('⎙'), conTexto('⚙'), conTexto('☾'),
  ];
  [5.38, 13.83, 22.28].forEach((x0, grupo) => {
    for (let i = 0; i < 4; i++) {
      const n = grupo * 4 + i;
      L.push({ x0: x0 + i * 1.975, x1: x0 + i * 1.975 + 1.61, c0: f0, c1: f1, isla: `f${grupo}`, t: [`F${n + 1}`], ic: atajosF[n] });
    }
  });
  serie('impr', 30.73, 1.91, 1.56, f0, f1, [['Impr', 'Pant'], ['Bloq', 'Despl'], ['Pausa', 'Inter']]);
  (['calculadora', 'bateria', 'candado', 'casa'] as const).forEach((n, i) =>
    L.push({ x0: 36.95 + i * 1.91, x1: 36.95 + i * 1.91 + 1.6, c0: f0, c1: f1, isla: 'atajos', ic: ICONOS[n] }));

  // Bloque principal (ISO)
  const P = 1.909;
  const filas = [[4.67, 6.27], [6.62, 8.18], [8.49, 10.09], [10.4, 12.0], [12.31, 13.9]] as const;
  const [r1, r2, r3, r4, r5] = filas;
  una('principal', 1.52, 3.16, r1[0], r1[1], ['°', '|']);
  serie('principal', 3.51, P, 1.56, r1[0], r1[1], [['!', '1'], ['"', '2'], ['#', '3'], ['$', '4'], ['%', '5'], ['&', '6'], ['/', '7'], ['(', '8'], [')', '9'], ['=', '0'], ['?', "'"], ['¡', '¿']]);
  una('principal', 26.37, 29.84, r1[0], r1[1], ['⟵'], { al: 'd' });
  una('principal', 1.52, 4.09, r2[0], r2[1], ['Tab ⇆'], { al: 'i' });
  serie('principal', 4.44, P, 1.56, r2[0], r2[1], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', ['¨', '´'], ['*', '+']]);
  una('principal', 27.34, 29.84, r2[0], r3[1], ['Intro', '↵'], { al: 'd', enter: true });
  una('principal', 1.52, 4.21, r3[0], r3[1], ['Bloq', 'Mayús'], { al: 'i' });
  serie('principal', 4.95, P, 1.56, r3[0], r3[1], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ', ['[', '{'], [']', '}']]);
  una('principal', 1.52, 3.62, r4[0], r4[1], ['⇧'], { al: 'i' });
  una('principal', 3.97, 5.53, r4[0], r4[1], ['>', '<']);
  serie('principal', 5.88, P, 1.56, r4[0], r4[1], ['Z', 'X', 'C', 'V', 'B', 'N', 'M', [';', ','], [':', '.'], ['_', '-']]);
  una('principal', 24.97, 29.84, r4[0], r4[1], ['⇧'], { al: 'd' });
  una('principal', 1.56, 4.6, r5[0], r5[1], ['Ctrl'], { al: 'i' });
  una('principal', 4.95, 6.93, r5[0], r5[1], ['Win']);
  una('principal', 7.32, 9.35, r5[0], r5[1], ['Alt']);
  una('principal', 9.7, 20.76, r5[0], r5[1]);
  una('principal', 21.11, 23.64, r5[0], r5[1], ['Alt Gr']);
  una('principal', 23.96, 26.49, r5[0], r5[1], ['Fn']);
  una('principal', 26.84, 29.84, r5[0], r5[1], ['Ctrl'], { ic: ICONOS.menu });

  // Navegación y flechas (T invertida)
  serie('nav', 30.69, P, 1.6, r1[0], r1[1], [['Insert'], ['Inicio'], ['Re', 'Pág']]);
  serie('nav', 30.69, P, 1.6, r2[0], r2[1], [['Supr'], ['Fin'], ['Av', 'Pág']]);
  una('arriba', 32.6, 34.2, r4[0], r4[1], ['▲']);
  serie('flechas', 30.69, P, 1.6, r5[0], 13.94, ['◀', '▼', '▶']);

  // Teclado numérico
  una('num', 36.95, 38.53, r1[0], 5.88, ['Bloq', 'Num']);
  serie('num', 38.87, P, 1.56, r1[0], r1[1], ['/', '*']);
  una('num', 42.69, 44.33, r1[0], r1[1], ['−']);
  serie('num', 36.97, P, 1.56, r2[0], r2[1], [['7', 'Inicio'], ['8', '▲'], ['9', 'Re Pág']]);
  una('num', 42.69, 44.33, r2[0], r3[1], ['+']);
  serie('num', 36.97, P, 1.56, r3[0], r3[1], [['4', '◀'], ['5'], ['6', '▶']]);
  serie('num', 36.95, P, 1.56, r4[0], r4[1], [['1', 'Fin'], ['2', '▼'], ['3', 'Av Pág']]);
  una('num', 42.65, 44.29, r4[0], 13.91, ['Intro']);
  una('num', 36.93, 40.43, r5[0], 13.94, ['0', 'Ins'], { al: 'i' });
  una('num', 40.78, 42.34, r5[0], 13.94, ['.', 'Supr']);
  return L;
}

// --- Teclado: piezas -------------------------------------------------------------------------------------------------

/** Carcasa: arriba gris mate con grano, cantos oscuros brillantes y la parte de abajo blanca grisácea (foto de perfil). */
function carcasa(): THREE.Group {
  const filas = new Set<number>();
  for (let i = 0; i <= 14; i++) filas.add(+(R_ATRAS * (1 - Math.cos(((i / 14) * Math.PI) / 2))).toFixed(4));
  for (let c = 1.5; c < T.fondo - R_FRENTE; c += 0.25) filas.add(+c.toFixed(4));
  for (const c of [4.0, 4.15]) filas.add(c);
  for (let i = 0; i <= 18; i++) filas.add(+(T.fondo - R_FRENTE + R_FRENTE * Math.sin(((i / 18) * Math.PI) / 2)).toFixed(4));
  const cs = [...filas].sort((a, b) => a - b);
  const anillos = cs.map((c) => {
    const a = semiancho(c);
    const z = c - T.fondo / 2;
    const arriba = tramo(ARRIBA, c);
    const abajo = Math.min(tramo(ABAJO, c), arriba - 0.04);
    const chv = Math.min(0.15, (arriba - abajo) * 0.35);
    const ch = Math.min(0.22, a * 0.5);
    const costura = Math.min(arriba - chv - 0.005, Math.max(abajo + 0.005, tramo(COSTURA, c)));
    const v = (x: number, y: number) => new THREE.Vector3(x, y, z);
    return [v(-a + ch, arriba), v(a - ch, arriba), v(a, arriba - chv), v(a, costura), v(a, abajo), v(-a, abajo), v(-a, costura), v(-a, arriba - chv)];
  });
  const plano = (p: THREE.Vector3): [number, number] => [p.x, p.z];
  const costado = (p: THREE.Vector3): [number, number] => [p.z, p.y];
  const { normal, rugosidad } = mapasGrano(0.8);
  const mate = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.78, metalness: 0.02, normalMap: normal, roughnessMap: rugosidad });
  mate.normalScale.set(0.25, 0.25);
  const brillo = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.22, metalness: 0.05 });
  const claro = new THREE.MeshStandardMaterial({ color: 0xcfd1d3, roughness: 0.55 });
  const por = (pares: [number, number][], uv: (p: THREE.Vector3) => [number, number]) => mergeGeometries(pares.map(([j, k]) => franja(anillos, j, k, uv)))!;
  const g = new THREE.Group();
  g.add(malla(franja(anillos, 0, 1, plano), mate));
  g.add(malla(por([[1, 2], [2, 3], [6, 7], [7, 0]], costado), brillo));
  g.add(malla(por([[3, 4], [4, 5], [5, 6]], costado), claro));
  g.add(malla(mergeGeometries([tapa(anillos[0]!, true), tapa(anillos[anillos.length - 1]!, false)])!, brillo));
  // Gomas: dos atrás (bajo las patas plegadas) y dos adelante, bajo el apoyamuñecas
  const goma = new THREE.MeshStandardMaterial({ color: 0x9a9da1, roughness: 0.9 });
  for (const [x, c, alto] of [[-19, 2.4, 0.1], [19, 2.4, 0.1], [-18, 17.3, 0.25], [18, 17.3, 0.25]] as const) {
    const p = malla(new THREE.CylinderGeometry(0.45, 0.45, alto, 20), goma, false);
    p.position.set(x, alto / 2, c - T.fondo / 2);
    g.add(p);
  }
  return g;
}

/** Islas de teclas (marcos negros), teclas, leyendas e indicadores, sobre la bandeja inclinada. */
function teclas(): THREE.Group {
  const g = new THREE.Group();
  const lista = distribucion();
  const X = (x: number) => x - T.ancho / 2;
  const Z = (c: number) => c - BANDEJA.c0;

  // Bandeja negra brillante
  const bw = BANDEJA.x1 - BANDEJA.x0;
  const bd = BANDEJA.c1 - BANDEJA.c0;
  const bandeja = malla(losaDeForma(rectRedondeado(bw, bd, 0.5), MARCO.y0, 0, 8), new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.1, metalness: 0.1 }));
  bandeja.position.set(X((BANDEJA.x0 + BANDEJA.x1) / 2), 0, Z((BANDEJA.c0 + BANDEJA.c1) / 2));
  g.add(bandeja);

  // Islas: el contorno de sus teclas con un margen
  const islas = new Map<string, [number, number, number, number]>();
  for (const t of lista) {
    const b = islas.get(t.isla) ?? [Infinity, Infinity, -Infinity, -Infinity];
    islas.set(t.isla, [Math.min(b[0], t.x0), Math.min(b[1], t.c0), Math.max(b[2], t.x1), Math.max(b[3], t.c1)]);
  }
  const marcos: THREE.BufferGeometry[] = [];
  for (const [x0, c0, x1, c1] of islas.values()) {
    const m = MARCO.margen;
    const geo = losaDeForma(rectRedondeado(x1 - x0 + 2 * m, c1 - c0 + 2 * m, 0.24), MARCO.y1 - MARCO.y0, 0.03, 4);
    geo.translate(X((x0 + x1) / 2), MARCO.y0, Z((c0 + c1) / 2));
    marcos.push(geo);
  }
  g.add(malla(mergeGeometries(marcos)!, new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.45 })));

  // Teclas: losas con bisel y los costados un poco inclinados; la de Intro, en L
  const cache = new Map<string, THREE.BufferGeometry>();
  const capas: THREE.BufferGeometry[] = [];
  for (const t of lista) {
    const w = t.x1 - t.x0;
    const d = t.c1 - t.c0;
    let geo: THREE.BufferGeometry;
    if (t.enter) {
      // Intro ISO: arriba de 27,34 a 29,84; abajo, desde 27,81 (en coordenadas de la forma, y = −c)
      const s = new THREE.Shape();
      const [b, xa, xb, xc] = [0.05, 27.34, 27.81, 29.84];
      const [ca, cb, cc] = [t.c0, 8.18 + 0.15, t.c1];
      s.moveTo(xa + b, -ca - b);
      s.lineTo(xc - b, -ca - b);
      s.lineTo(xc - b, -cc + b);
      s.lineTo(xb + b, -cc + b);
      s.lineTo(xb + b, -cb + b);
      s.lineTo(xa + b, -cb + b);
      s.closePath();
      // La forma queda en x desde el borde izquierdo y z = c; se pasa a coordenadas de la bandeja
      geo = losaDeForma(s, TECLA.alto, b, 2);
      geo.translate(-T.ancho / 2, TECLA.y0, -BANDEJA.c0);
      capas.push(geo);
      continue;
    }
    const clave = `${w.toFixed(2)}x${d.toFixed(2)}`;
    let base = cache.get(clave);
    if (!base) {
      const b = 0.05;
      base = losaDeForma(rectRedondeado(w - 2 * b, d - 2 * b, 0.16), TECLA.alto, b, 3);
      // Costados inclinados: la cara de arriba es 0,07 cm más chica por lado
      const p = base.attributes.position as THREE.BufferAttribute;
      const [kx, kz] = [Math.max(0.5, (w / 2 - 0.07) / (w / 2)), Math.max(0.5, (d / 2 - 0.07) / (d / 2))];
      for (let i = 0; i < p.count; i++) {
        const f = p.getY(i) / TECLA.alto;
        p.setXYZ(i, p.getX(i) * (1 - (1 - kx) * f), p.getY(i), p.getZ(i) * (1 - (1 - kz) * f));
      }
      base.computeVertexNormals();
      cache.set(clave, base);
    }
    capas.push(base.clone().translate(X((t.x0 + t.x1) / 2), TECLA.y0, Z((t.c0 + t.c1) / 2)));
  }
  g.add(malla(mergeGeometries(capas)!, new THREE.MeshStandardMaterial({ color: 0x232528, roughness: 0.58 })));

  // Indicadores: la barrita bajo Bloq Num y la de Bloq Mayús
  const luz = new THREE.MeshStandardMaterial({ color: 0x3a3d41, roughness: 0.4 });
  for (const [x0, x1, c0, c1] of [[36.95, 38.53, 6.0, 6.27], [4.3, 4.6, 8.55, 10.03]] as const) {
    const b = malla(new THREE.BoxGeometry(x1 - x0, 0.03, c1 - c0), luz, false);
    b.position.set(X((x0 + x1) / 2), MARCO.y1 + 0.015, Z((c0 + c1) / 2));
    g.add(b);
  }

  // Leyendas: un plano transparente justo sobre las teclas, con todos los textos en su lugar
  const PX = 64;
  const ley = texturaDibujada('mk540-leyendas-latam', Math.round(T.ancho * PX), Math.round(bd * PX), (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#e4e7ea';
    c.strokeStyle = '#e4e7ea';
    c.textBaseline = 'middle';
    const letra = (tam: number) => `400 ${Math.round(tam * PX)}px "Segoe UI", "Segoe UI Symbol", Arial, sans-serif`;
    for (const t of lista) {
      const cx = ((t.x0 + t.x1) / 2) * PX;
      const cy = ((t.c0 + t.c1) / 2 - BANDEJA.c0) * PX;
      const ancho = (t.x1 - t.x0) * PX;
      const textos = t.t ?? [];
      const xi = t.x0 * PX + 0.32 * PX;
      const xd = t.x1 * PX - 0.32 * PX;
      if (textos[0]?.startsWith('F') && t.ic) {
        // Tecla F: el nombre a la izquierda y el atajo abajo a la derecha
        c.textAlign = 'center';
        c.font = letra(0.44);
        c.fillText(textos[0], cx - ancho * 0.16, cy - 0.06 * PX);
        t.ic(c, cx + ancho * 0.24, cy + 0.14 * PX, 0.4 * PX);
        continue;
      }
      if (t.ic && !textos.length) {
        t.ic(c, cx, cy, 0.55 * PX);
        continue;
      }
      const largo = Math.max(...textos.map((s) => s.length), 0);
      c.textAlign = t.al === 'i' ? 'left' : t.al === 'd' ? 'right' : 'center';
      const x = t.al === 'i' ? xi : t.al === 'd' ? xd : cx;
      if (textos.length === 1 && largo <= 2) {
        c.font = letra(textos[0]!.length === 1 && /[A-ZÑ]/.test(textos[0]!) ? 0.68 : 0.52);
        c.fillText(textos[0]!, x, cy);
      } else if (textos.length === 2 && textos[0]!.length <= 2 && textos[1]!.length <= 2) {
        c.font = letra(0.48);
        c.fillText(textos[0]!, x, cy - 0.3 * PX);
        c.fillText(textos[1]!, x, cy + 0.27 * PX);
      } else if (textos.length === 2 && textos[0]!.length <= 2) {
        // Numérico: el número arriba y la segunda función abajo, más chica
        c.font = letra(0.48);
        c.fillText(textos[0]!, x, cy - 0.26 * PX);
        c.font = letra(0.32);
        c.fillText(textos[1]!, x, cy + 0.3 * PX);
      } else {
        c.font = letra(0.34);
        textos.forEach((s, i) => c.fillText(s, x, cy + (i - (textos.length - 1) / 2) * 0.36 * PX));
      }
      if (t.ic) t.ic(c, xd - 0.15 * PX, cy + 0.24 * PX, 0.4 * PX);
    }
    // Relieves de F, J y el 5 del numérico: una rayita bajo la letra
    for (const [x, cc] of [[4.95 + 3 * 1.909, 9.29], [4.95 + 6 * 1.909, 9.29], [36.97 + 1.909, 9.29]] as const) {
      c.fillRect((x + 0.78 - 0.2) * PX, (cc - BANDEJA.c0 + 0.52) * PX, 0.4 * PX, 0.04 * PX);
    }
  });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(T.ancho, bd), new THREE.MeshStandardMaterial({
    map: ley, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  plano.rotation.x = -Math.PI / 2;
  plano.position.set(0, TOPE_TECLAS + 0.003, bd / 2);
  plano.renderOrder = 1;
  g.add(plano);
  return g;
}

/** Ícono de un botón redondo de la franja de arriba. */
function texturaBoton(nombre: string): THREE.CanvasTexture {
  return texturaDibujada(`mk540-boton-${nombre}`, 128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.fillStyle = '#c8ccd0';
    g.strokeStyle = '#c8ccd0';
    g.lineWidth = 6;
    const m = w / 2;
    const triangulo = (x: number, dir: number) => {
      g.beginPath();
      g.moveTo(x, m - 16);
      g.lineTo(x + dir * 20, m);
      g.lineTo(x, m + 16);
      g.closePath();
      g.fill();
    };
    const parlante = () => {
      g.beginPath();
      g.moveTo(m - 26, m - 9);
      g.lineTo(m - 16, m - 9);
      g.lineTo(m - 2, m - 22);
      g.lineTo(m - 2, m + 22);
      g.lineTo(m - 16, m + 9);
      g.lineTo(m - 26, m + 9);
      g.closePath();
      g.fill();
    };
    if (nombre === 'anterior') {
      triangulo(m + 2, -1);
      triangulo(m + 22, -1);
    } else if (nombre === 'siguiente') {
      triangulo(m - 22, 1);
      triangulo(m - 2, 1);
    } else if (nombre === 'pausa') {
      triangulo(m - 20, 1);
      g.fillRect(m + 6, m - 16, 6, 32);
      g.fillRect(m + 16, m - 16, 6, 32);
    } else {
      parlante();
      if (nombre === 'silencio') {
        g.beginPath();
        g.moveTo(m + 8, m - 10);
        g.lineTo(m + 26, m + 10);
        g.moveTo(m + 26, m - 10);
        g.lineTo(m + 8, m + 10);
        g.stroke();
      } else {
        const ondas = nombre === 'subir' ? 2 : 1;
        for (let i = 0; i < ondas; i++) {
          g.beginPath();
          g.arc(m - 2, m, 12 + i * 11, -Math.PI / 4, Math.PI / 4);
          g.stroke();
        }
      }
    }
  });
}

/** Franja de arriba: botones de música y volumen, la luz de la batería y el interruptor. */
function franjaDeArriba(): THREE.Group {
  const g = new THREE.Group();
  const c = 1.44;
  const y = tramo(ARRIBA, c);
  const aro = new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.35 });
  const cuerpo = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.5 });
  const botones: [number, string][] = [[10.17, 'anterior'], [12.12, 'pausa'], [14.07, 'siguiente'], [31.48, 'silencio'], [33.38, 'bajar'], [35.29, 'subir']];
  for (const [x, nombre] of botones) {
    const b = new THREE.Group();
    b.add(malla(new THREE.CylinderGeometry(0.5, 0.52, 0.06, 40), aro, false).translateY(0.03));
    b.add(malla(new THREE.CylinderGeometry(0.4, 0.42, 0.12, 40), cuerpo, false).translateY(0.06));
    const icono = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshStandardMaterial({ map: texturaBoton(nombre), transparent: true, roughness: 0.5 }));
    icono.rotation.x = -Math.PI / 2;
    icono.position.y = 0.123;
    b.add(icono);
    b.position.set(x - T.ancho / 2, y - 0.01, c - T.fondo / 2);
    g.add(b);
  }
  // Luz de la batería (rayita) e interruptor deslizante encendido: la marca verde a la izquierda y la perilla a la derecha
  const luz = malla(new THREE.BoxGeometry(0.3, 0.02, 0.07), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.4 }), false);
  luz.position.set(39.66 - T.ancho / 2, y, c - T.fondo / 2);
  g.add(luz);
  const ranura = malla(new RoundedBoxGeometry(1.05, 0.06, 0.46, 2, 0.02), aro, false);
  ranura.position.set(41.49 - T.ancho / 2, y, c - T.fondo / 2);
  g.add(ranura);
  const verde = malla(new THREE.BoxGeometry(0.16, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: 0x35c252, emissive: 0x0e4a1a, roughness: 0.4 }), false);
  verde.position.set(41.1 - T.ancho / 2, y + 0.02, c - T.fondo / 2);
  g.add(verde);
  const perilla = malla(new RoundedBoxGeometry(0.55, 0.1, 0.36, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.45 }), false);
  perilla.position.set(41.7 - T.ancho / 2, y + 0.04, c - T.fondo / 2);
  g.add(perilla);
  return g;
}

/** Teclado MK540: carcasa en cuña, franja de botones y la bandeja inclinada con las teclas. */
export function teclado(): THREE.Group {
  const g = new THREE.Group();
  g.add(carcasa(), franjaDeArriba());
  // La bandeja sigue la pendiente de la carcasa entre su borde de atrás y el apoyamuñecas
  const y0 = tramo(ARRIBA, BANDEJA.c0);
  const pendiente = (tramo(ARRIBA, BANDEJA.c1) - y0) / (BANDEJA.c1 - BANDEJA.c0);
  const t = teclas();
  t.position.set(0, y0, BANDEJA.c0 - T.fondo / 2);
  t.rotation.x = Math.atan(-pendiente);
  g.add(t);
  return g;
}

// --- Mouse ------------------------------------------------------------------------------------------------------------

const M = { largo: 11.15, ancho: 6.18, alto: 3.92 };
/** Medio ancho medido en la foto de arriba (d desde la punta → cm), en la escala de la foto (11,06 cm de largo). */
const SEMI: Tabla = [
  [0, 0], [0.06, 0.62], [0.27, 1.6], [0.55, 2.14], [0.82, 2.51], [1.09, 2.75], [1.36, 2.9], [1.64, 2.98], [1.91, 3.04],
  [2.45, 3.075], [3.0, 3.04], [3.54, 3.0], [4.09, 2.9], [4.64, 2.8], [5.18, 2.7], [5.45, 2.65], [5.73, 2.67], [6.27, 2.77],
  [6.82, 2.88], [7.36, 2.98], [7.91, 3.04], [8.45, 3.04], [9.0, 2.94], [9.54, 2.77], [9.82, 2.61], [10.09, 2.4], [10.36, 2.1],
  [10.63, 1.7], [10.91, 1.03], [11.02, 0.5], [11.06, 0],
];
/** Alto en la línea del centro (d → cm): baja adelante, la joroba atrás (39,2 mm de la ficha). */
const LOMO: Tabla = [[0, 0.95], [0.3, 1.4], [1.0, 1.85], [2.0, 2.3], [3.0, 2.72], [4.0, 3.1], [5.0, 3.45], [6.0, 3.72], [7.0, 3.9], [7.6, 3.92], [8.5, 3.82], [9.5, 3.4], [10.3, 2.7], [10.8, 1.85], [11.15, 0.95]];
/** Medio ancho de la cubierta clara de arriba (botones y palma); afuera quedan los costados oscuros. */
const CUBIERTA: Tabla = [[0, 3.2], [2.4, 3.2], [3.0, 2.55], [4.3, 2.14], [5.8, 1.83], [7.5, 1.99], [9.2, 1.75], [9.8, 1.3], [10.05, 0]];
/** Medio ancho del mouse a `d` cm de la punta, con la silueta de la foto llevada a las medidas de la ficha. */
const semiMouse = (d: number) => Math.max(0, suave(SEMI, (d * 11.06) / M.largo) * (M.ancho / 6.15));

function texturaMouse(): THREE.CanvasTexture {
  const PX = 100;
  const W = Math.round(M.ancho * PX);
  const H = Math.round(M.largo * PX);
  return texturaDibujada('mk540-mouse', W, H, (g) => {
    const X = (x: number) => W / 2 + x * PX;
    const Y = (d: number) => d * PX;
    g.fillStyle = '#1c1d20';
    g.fillRect(0, 0, W, H);
    // Vetas finas en los costados (las del agarre del pulgar)
    g.strokeStyle = '#25272b';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(X(s * 3.1), Y(4.2 + i * 0.5));
        g.quadraticCurveTo(X(s * 2.3), Y(5.6 + i * 0.45), X(s * 2.6), Y(7.4 + i * 0.4));
        g.stroke();
      }
    }
    // Cubierta de arriba, un poco más clara, con su junta
    g.fillStyle = '#323438';
    g.strokeStyle = '#0d0e10';
    g.lineWidth = 3;
    g.beginPath();
    const borde = (d: number) => Math.max(0, Math.min(tramo(CUBIERTA, d), semiMouse(d) - 0.14));
    for (let d = 0.1; d <= 10.05; d += 0.05) g.lineTo(X(-borde(d)), Y(d));
    for (let d = 10.05; d >= 0.1; d -= 0.05) g.lineTo(X(borde(d)), Y(d));
    g.closePath();
    g.fill();
    g.stroke();
    // Pieza de atrás (la tapa de las pilas) y la raya entre los botones, con el hueco de la rueda
    g.beginPath();
    g.moveTo(X(-2.2), Y(10.45));
    g.quadraticCurveTo(X(0), Y(10.75), X(2.2), Y(10.45));
    g.stroke();
    g.fillStyle = '#0a0a0b';
    g.fillRect(X(-0.03), Y(0), 0.06 * PX, Y(6.3));
    g.beginPath();
    g.roundRect(X(-0.45), Y(1.02), 0.9 * PX, 1.5 * PX, 0.4 * PX);
    g.fill();
  });
}

/** Mouse del MK540 (como el M310): cubierta gris con costados oscuros y la base blanca grisácea que asoma abajo. */
export function mouse(): THREE.Group {
  const g = new THREE.Group();
  const semi = semiMouse;
  const falda = (d: number) => 0.42 + 0.22 * (d / M.largo);
  const N = 41;
  const vs = Array.from({ length: N }, (_, j) => Math.sin(((j / (N - 1)) * 2 - 1) * (Math.PI / 2)));
  const ds: number[] = [];
  for (let i = 0; i <= 90; i++) ds.push(M.largo * (0.5 - 0.5 * Math.cos((i / 90) * Math.PI)));
  const anillos = ds.map((d) => {
    const w = semi(d);
    const z = d - M.largo / 2;
    const f = falda(d);
    const lomo = Math.max(f, suave(LOMO, d));
    const arriba = vs.map((v) => new THREE.Vector3(v * w, f + (lomo - f) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2.4)), 0.5), z));
    const lado = (s: number) => [new THREE.Vector3(s * Math.max(0, w - 0.04), f * 0.55, z), new THREE.Vector3(s * Math.max(0, w - 0.3), 0.06, z)];
    const [d1, d2] = lado(1);
    const [i1, i2] = lado(-1);
    return [...arriba, d1!, d2!, i2!, i1!];
  });
  const plano = (p: THREE.Vector3): [number, number] => [p.x / M.ancho + 0.5, 1 - (p.z + M.largo / 2) / M.largo];
  const arriba = rejilla(anillos, 0, N - 1, plano);
  // La base clara: del borde derecho de la cubierta baja, pasa por debajo y sube por la izquierda
  const base = anillos.map((a) => [a[N - 1]!, a[N]!, a[N + 1]!, a[N + 2]!, a[N + 3]!, a[0]!]);
  const abajo = rejilla(base, 0, 5, () => [0, 0]);
  g.add(malla(arriba, new THREE.MeshStandardMaterial({ map: texturaMouse(), roughness: 0.5, metalness: 0.02 })));
  g.add(malla(abajo, new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.5 })));
  // Rueda de goma, asomando 0,18 cm por su hueco
  const dRueda = 1.77;
  const yLomo = suave(LOMO, dRueda);
  const rueda = malla(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 28), new THREE.MeshStandardMaterial({ color: 0x3b3d41, roughness: 0.85 }));
  rueda.rotation.z = Math.PI / 2;
  rueda.position.set(0, yLomo - 0.44, dRueda - M.largo / 2);
  g.add(rueda);
  return g;
}
