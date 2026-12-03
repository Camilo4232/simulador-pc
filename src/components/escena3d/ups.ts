// UPS Wattana ST-U-1200 Ultra, hecha en código y medida en las fotos de producto de las tiendas que la venden (de
// frente, de atrás y de lado), con las medidas de la ficha de Castor Data: 15,5 × 21,5 × 33,5 cm. Sin logo: la marca
// va solo como texto.
//
// Lo que se ve en las fotos:
// - Frente: una placa lisa arriba con tres luces (falla, batería y línea) y el botón plateado; debajo y a la izquierda,
//   una zona de hoyuelos; abajo, la tapa de la base con la marca.
// - Costados: se quiebran a media altura (ahí es más ancha) y tienen 22 ranuras arriba y 22 abajo.
// - Atrás: el ventilador con su rejilla de alambre, el fusible de rearme, la salida del cable de poder, el USB-B, el
//   tornillo de tierra, dos RJ45 (IN y OUT), dos tomas blancas (solo supresión) y seis negras (con batería).
//
// Ejes: x a lo ancho, y hacia arriba desde la mesa, z hacia el frente. El origen está en la mesa, bajo el centro.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano } from './acabados';
import { UPS3D } from './medidas';

const { ancho: A, alto: H, fondo: D } = UPS3D;
/** Media sección (x a cada lado), medida de frente y de atrás: más ancha a media altura, donde se quiebran los costados. */
const SECCION = { abajo: 7.2, medio: A / 2, arriba: 7.55, radio: 0.5 };
const BISEL = 0.35;
/** Píxeles por centímetro de las texturas del frente y de atrás. */
const PX = 40;

/** Media anchura de la caja a la altura y. */
function mitad(y: number): number {
  const t = y / (H / 2);
  return y < H / 2 ? SECCION.abajo + (SECCION.medio - SECCION.abajo) * t : SECCION.medio + (SECCION.arriba - SECCION.medio) * (t - 1);
}

/** La sección de la caja (frente y atrás), metida `dentro` hacia adentro: el bisel de la extrusión la devuelve a su tamaño. */
function seccion(dentro: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = Math.max(0.05, SECCION.radio - dentro);
  const ab = SECCION.abajo - dentro;
  const me = SECCION.medio - dentro;
  const ar = SECCION.arriba - dentro;
  const y0 = dentro;
  const y1 = H - dentro;
  s.moveTo(-ab, y0);
  s.lineTo(ab, y0);
  s.lineTo(me, H / 2);
  s.lineTo(ar, y1 - r);
  s.quadraticCurveTo(ar, y1, ar - r, y1);
  s.lineTo(-ar + r, y1);
  s.quadraticCurveTo(-ar, y1, -ar, y1 - r);
  s.lineTo(-me, H / 2);
  s.closePath();
  return s;
}

/** Rectángulo redondeado extruido de z = 0 a z = prof (hacia +z), centrado en x e y. */
function placa(w: number, h: number, prof: number, r: number, mat: THREE.Material): THREE.Mesh {
  const b = Math.min(0.04, prof / 3);
  const s = new THREE.Shape();
  const x0 = -w / 2 + b;
  const y0 = -h / 2 + b;
  const x1 = w / 2 - b;
  const y1 = h / 2 - b;
  const rr = Math.max(0.01, r - b);
  s.moveTo(x0 + rr, y0);
  s.lineTo(x1 - rr, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + rr);
  s.lineTo(x1, y1 - rr);
  s.quadraticCurveTo(x1, y1, x1 - rr, y1);
  s.lineTo(x0 + rr, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - rr);
  s.lineTo(x0, y0 + rr);
  s.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: prof - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, b);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const guardadas = new Map<string, THREE.CanvasTexture>();
/** Textura dibujada en un canvas (una sola vez por clave). `color` false: datos lineales (mapa de relieve). */
function lienzo(clave: string, w: number, h: number, color: boolean, dibujar: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  let t = guardadas.get(clave);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) throw new Error('Canvas 2D no disponible');
    dibujar(g);
    t = new THREE.CanvasTexture(c);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    guardadas.set(clave, t);
  }
  return t;
}

// --- Frente --------------------------------------------------------------------------------------------------------

/** Zona de hoyuelos del frente (en L): a la izquierda de la placa de arriba y toda la parte del medio. */
const REJILLA = { x0: -7.0, x1: 4.74, y0: 6.71, y1: 16.6, xTira: -5.15, yTira: 21.0 };
const enRejilla = (x: number, y: number, m = 0) =>
  (x >= REJILLA.x0 + m && x <= REJILLA.x1 - m && y >= REJILLA.y0 + m && y <= REJILLA.y1) ||
  (x >= REJILLA.x0 + m && x <= REJILLA.xTira - m && y >= REJILLA.y1 - m && y <= REJILLA.yTira - m);
/** Placa lisa de arriba, con las luces y el botón. */
const PLACA = { x: 0, y: 18.95, ancho: 10.0, alto: 4.34, sale: 0.14 };
const LUCES = { x: [-2.6, -1.68, -0.78], y: 19.83, iconos: 19.15 };
const BOTON = { x: 1.52, y: 19.41 };
/** Unión de la tapa de la base, a 5 cm de la mesa, y la marca en ella. */
const BASE = { y: 5.0, marca: 1.2 };

/** Recorre los centros de los hoyuelos: filas cada 0,27 cm, columnas cada 0,57 cm, alternadas. */
function hoyuelos(cada: (x: number, y: number) => void) {
  for (let j = 0; REJILLA.y0 + 0.17 + j * 0.27 <= REJILLA.yTira - 0.12; j++) {
    const y = REJILLA.y0 + 0.17 + j * 0.27;
    for (let x = REJILLA.x0 + 0.17 + (j % 2) * 0.285; x <= REJILLA.x1; x += 0.57) {
      if (enRejilla(x, y, 0.13)) cada(x, y);
    }
  }
}

/** Contorno de la zona de hoyuelos, en píxeles de la textura del frente. */
function caminoRejilla(g: CanvasRenderingContext2D) {
  const p = (x: number, y: number): [number, number] => [(x + A / 2) * PX, (H - y) * PX];
  g.beginPath();
  g.moveTo(...p(REJILLA.x0, REJILLA.yTira));
  g.lineTo(...p(REJILLA.xTira, REJILLA.yTira));
  g.lineTo(...p(REJILLA.xTira, REJILLA.y1));
  g.lineTo(...p(REJILLA.x1, REJILLA.y1));
  g.lineTo(...p(REJILLA.x1, REJILLA.y0));
  g.lineTo(...p(REJILLA.x0, REJILLA.y0));
  g.closePath();
}

function texturasFrente(marca: string): { color: THREE.CanvasTexture; relieve: THREE.CanvasTexture } {
  const w = Math.round(A * PX);
  const h = Math.round(H * PX);
  const px = (x: number) => (x + A / 2) * PX;
  const py = (y: number) => (H - y) * PX;
  const color = lienzo(`ups-frente-${marca}`, w, h, true, (g) => {
    g.fillStyle = '#18191b';
    g.fillRect(0, 0, w, h);
    caminoRejilla(g);
    g.fillStyle = '#151618';
    g.fill();
    hoyuelos((x, y) => {
      const gr = g.createRadialGradient(px(x), py(y) - 1, 0, px(x), py(y), 0.13 * PX);
      gr.addColorStop(0, '#0a0a0b');
      gr.addColorStop(1, '#151618');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(px(x), py(y), 0.13 * PX, 0, Math.PI * 2);
      g.fill();
    });
    // Unión de la tapa de la base
    g.fillStyle = '#0b0b0c';
    g.fillRect(0, py(BASE.y) - 1, w, 2);
    g.fillStyle = '#24262a';
    g.fillRect(0, py(BASE.y) + 1, w, 1);
    // La marca, solo como texto
    g.fillStyle = '#e6e6e4';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 25px "Segoe UI", Arial, sans-serif';
    g.letterSpacing = '3px';
    g.fillText(marca, w / 2, py(BASE.marca));
  });
  const relieve = lienzo('ups-frente-relieve', w, h, false, (g) => {
    g.fillStyle = 'rgb(200,200,200)';
    g.fillRect(0, 0, w, h);
    // La zona de hoyuelos está un poco hundida
    g.filter = 'blur(1.2px)';
    caminoRejilla(g);
    g.fillStyle = 'rgb(168,168,168)';
    g.fill();
    g.filter = 'none';
    hoyuelos((x, y) => {
      const gr = g.createRadialGradient(px(x), py(y), 0, px(x), py(y), 0.125 * PX);
      gr.addColorStop(0, 'rgb(70,70,70)');
      gr.addColorStop(0.7, 'rgb(140,140,140)');
      gr.addColorStop(1, 'rgb(168,168,168)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(px(x), py(y), 0.125 * PX, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = 'rgb(110,110,110)';
    g.fillRect(0, py(BASE.y) - 1, w, 2);
  });
  return { color, relieve };
}

/** Íconos bajo las luces (falla, batería, línea), en gris claro sobre transparente. */
function texturaIconos(): THREE.CanvasTexture {
  return lienzo('ups-iconos', 224, 40, true, (g) => {
    g.strokeStyle = '#a4a7ab';
    g.fillStyle = '#a4a7ab';
    g.lineWidth = 2.4;
    g.lineJoin = 'round';
    const cx = (x: number) => 112 + (x - LUCES.x[1]!) * 80;
    // Falla: triángulo con signo de admiración
    const a = cx(LUCES.x[0]!);
    g.beginPath();
    g.moveTo(a, 8);
    g.lineTo(a + 12, 31);
    g.lineTo(a - 12, 31);
    g.closePath();
    g.stroke();
    g.fillRect(a - 1.2, 15, 2.4, 9);
    g.fillRect(a - 1.2, 26, 2.4, 2.4);
    // Batería
    const b = cx(LUCES.x[1]!);
    g.strokeRect(b - 13, 14, 26, 15);
    g.fillRect(b - 9, 10, 5, 4);
    g.fillRect(b + 4, 10, 5, 4);
    g.fillRect(b - 9, 20.5, 6, 2);
    g.fillRect(b + 3, 20.5, 6, 2);
    g.fillRect(b + 5, 18.5, 2, 6);
    // Línea: una onda
    const c = cx(LUCES.x[2]!);
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const x = c - 12 + i;
      const y = 21 - Math.sin((i / 24) * Math.PI * 2) * 6;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  });
}

function texturaEncendido(): THREE.CanvasTexture {
  return lienzo('ups-simbolo-encendido', 64, 64, true, (g) => {
    g.strokeStyle = '#8d9094';
    g.lineWidth = 4.5;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(32, 34, 16, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75 + Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(32, 12);
    g.lineTo(32, 32);
    g.stroke();
  });
}

// --- Atrás ---------------------------------------------------------------------------------------------------------

/**
 * Lo de atrás, medido en la foto de atrás. `x` va como se ve desde atrás (positivo a la derecha, que es −x del modelo)
 * e `y` desde la mesa.
 */
const ATRAS = {
  ventilador: { x: -0.67, y: 15.58, ancho: 7.4, alto: 7.6, radio: 3.5, tornillos: 3.16 },
  rearme: { x: -5.67, y: 15.56 },
  cordon: { x: -6.37, y: 11.77 },
  columna: { x0: 3.63, x1: 5.95, y0: 11.37, y1: 20.38 },
  usb: { x: 4.6, y: 18.37 },
  tierra: { x: 4.6, y: 16.37 },
  rj45: { x: 4.55, y: [14.82, 12.9] },
  blancas: { x: [-2.39, 1.1], y: 9.41, ancho: 3.16, alto: 3.2, marco: { x0: -4.2, x1: 2.9, y0: 7.62, y1: 11.29 } },
  negras: { x: [-3.25, 0.13, 3.46], y: [5.38, 2.03], lado: 3.0, marco: { x0: -4.99, x1: 5.2, y0: 0.24, y1: 7.2 } },
};
/** Las tomas sobresalen esto del panel de atrás. */
const SALE_TOMA = 0.3;

function texturaAtras(): THREE.CanvasTexture {
  const w = Math.round(A * PX);
  const h = Math.round(H * PX);
  // x como se ve desde atrás
  const px = (x: number) => (x + A / 2) * PX;
  const py = (y: number) => (H - y) * PX;
  return lienzo('ups-atras', w, h, true, (g) => {
    g.fillStyle = '#17181a';
    g.fillRect(0, 0, w, h);
    // Placa de atrás, un poco hundida dentro del borde de la carcasa
    g.beginPath();
    const borde = 0.65;
    const lado = (y: number) => mitad(y) - BISEL - borde;
    g.moveTo(px(-lado(0.4)), py(0.4));
    for (const y of [H / 2, H - 0.75]) g.lineTo(px(-lado(y)), py(y));
    for (const y of [H - 0.75, H / 2, 0.4]) g.lineTo(px(lado(y)), py(y));
    g.closePath();
    g.fillStyle = '#141517';
    g.fill();
    g.strokeStyle = '#0a0a0b';
    g.lineWidth = 2;
    g.stroke();
    // Columna de puertos (USB-B, tierra y RJ45), hundida
    const c = ATRAS.columna;
    g.fillStyle = '#0f1011';
    g.fillRect(px(c.x0), py(c.y1), (c.x1 - c.x0) * PX, (c.y1 - c.y0) * PX);
    g.strokeStyle = '#26282b';
    g.lineWidth = 1.5;
    g.strokeRect(px(c.x0), py(c.y1), (c.x1 - c.x0) * PX, (c.y1 - c.y0) * PX);
    // Marcos de las tomas
    for (const m of [ATRAS.blancas.marco, ATRAS.negras.marco]) {
      g.fillStyle = '#0d0e0f';
      g.fillRect(px(m.x0), py(m.y1), (m.x1 - m.x0) * PX, (m.y1 - m.y0) * PX);
      g.strokeStyle = '#25272a';
      g.strokeRect(px(m.x0), py(m.y1), (m.x1 - m.x0) * PX, (m.y1 - m.y0) * PX);
    }
    // Rótulos: USB, IN y OUT
    g.fillStyle = '#8e9195';
    g.strokeStyle = '#8e9195';
    g.lineWidth = 1.6;
    const ux = px(ATRAS.usb.x);
    const uy = py(ATRAS.usb.y + 1.05);
    g.beginPath();
    g.moveTo(ux, uy + 7);
    g.lineTo(ux, uy - 7);
    g.moveTo(ux, uy + 2);
    g.lineTo(ux - 5, uy - 2);
    g.moveTo(ux, uy + 4);
    g.lineTo(ux + 5, uy);
    g.stroke();
    g.beginPath();
    g.arc(ux, uy + 8, 2, 0, Math.PI * 2);
    g.fill();
    g.font = '600 11px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [texto, y] of [['IN', ATRAS.rj45.y[0]!], ['OUT', ATRAS.rj45.y[1]!]] as const) {
      g.save();
      g.translate(px(ATRAS.rj45.x + 1.05), py(y));
      g.rotate(Math.PI / 2);
      g.fillText(texto, 0, 0);
      g.restore();
    }
  });
}

/** Cara de una toma NEMA 5-15R: el hueco de tierra arriba (o a la izquierda, `girada`) y las dos ranuras. */
function texturaToma(clave: string, cara: string, hueco: string, girada: boolean): THREE.CanvasTexture {
  return lienzo(clave, 128, 128, true, (g) => {
    g.fillStyle = cara;
    g.fillRect(0, 0, 128, 128);
    // Bisel suave del borde
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 3;
    g.strokeRect(3, 3, 122, 122);
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 126, 126);
    if (girada) {
      g.translate(64, 64);
      g.rotate(-Math.PI / 2);
      g.translate(-64, -64);
    }
    g.fillStyle = hueco;
    g.beginPath();
    g.moveTo(55, 30);
    g.lineTo(73, 30);
    g.lineTo(73, 41);
    g.arc(64, 41, 9, 0, Math.PI);
    g.closePath();
    g.fill();
    g.beginPath();
    g.roundRect(34, 62, 8, 32, 2);
    g.roundRect(86, 66, 7, 26, 2);
    g.fill();
  });
}

// --- La UPS --------------------------------------------------------------------------------------------------------

export interface UpsModelo {
  grupo: THREE.Group;
  /** La luz verde de línea: se prende cuando el equipo está encendido. */
  luz: THREE.Mesh;
  /** Centro de la cara de la toma con batería donde se enchufa la torre (local). */
  toma: THREE.Vector3;
}

/**
 * La UPS. `nombre` es la referencia (la marca sale de su primera palabra). `bordeAtras`, si se da, es la z (local) del
 * borde de atrás de la mesa: el cable de poder cuelga por ahí.
 */
export function crearUps(nombre: string, bordeAtras?: number): UpsModelo {
  const g = new THREE.Group();
  const marca = (nombre.split(' ')[0] ?? nombre).toUpperCase();
  const { normal, rugosidad } = mapasGrano(0.8);
  const plastico = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55, metalness: 0.05, normalMap: normal, roughnessMap: rugosidad });
  plastico.normalScale.set(0.22, 0.22);

  // Caja: la sección extruida de atrás hacia adelante, con los cantos de adelante y de atrás redondeados
  const caja = new THREE.ExtrudeGeometry(seccion(BISEL), { depth: D - 2 * BISEL, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL, bevelSegments: 4, curveSegments: 10 });
  caja.translate(0, 0, -D / 2 + BISEL);
  const cuerpo = new THREE.Mesh(caja, plastico);
  cuerpo.castShadow = true;
  cuerpo.receiveShadow = true;
  g.add(cuerpo);

  // Caras de adelante y de atrás: la misma sección, con su textura
  const cara = (frente: boolean, mat: THREE.Material) => {
    const geo = new THREE.ShapeGeometry(seccion(BISEL), 10);
    if (!frente) geo.rotateY(Math.PI);
    geo.translate(0, 0, frente ? D / 2 + 0.004 : -D / 2 - 0.004);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      uv.setXY(i, frente ? (x + A / 2) / A : (A / 2 - x) / A, pos.getY(i) / H);
    }
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  };
  const frente = texturasFrente(marca);
  cara(true, new THREE.MeshStandardMaterial({ map: frente.color, bumpMap: frente.relieve, bumpScale: 2.2, roughness: 0.6, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1 }));
  cara(false, new THREE.MeshStandardMaterial({ map: texturaAtras(), roughness: 0.62, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1 }));

  // Ranuras de los costados: 22 arriba (desde el canto) y 22 abajo, de atrás hacia adelante
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.95 });
  const ranuras: { y0: number; y1: number }[] = [
    { y0: H - 3.47, y1: H - 0.85 },
    { y0: 0.26, y1: 4.6 },
  ];
  const ranura = new THREE.BoxGeometry(0.12, 1, 0.38);
  const instancias = new THREE.InstancedMesh(ranura, oscuro, 22 * ranuras.length * 2);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let k = 0;
  for (const lado of [-1, 1]) {
    for (const r of ranuras) {
      const yc = (r.y0 + r.y1) / 2;
      const pendiente = (mitad(r.y1) - mitad(r.y0)) / (r.y1 - r.y0);
      q.setFromEuler(new THREE.Euler(0, 0, -lado * Math.atan(pendiente)));
      for (let i = 0; i < 22; i++) {
        const z = -D / 2 + 6.63 + i * 1.023;
        m4.compose(new THREE.Vector3(lado * (mitad(yc) - 0.045), yc, z), q, new THREE.Vector3(1, r.y1 - r.y0, 1));
        instancias.setMatrixAt(k++, m4);
      }
    }
  }
  g.add(instancias);
  // Unión de las dos mitades de la carcasa, en el quiebre de los costados
  for (const lado of [-1, 1]) {
    const union = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, D - 1.2), oscuro);
    union.position.set(lado * (SECCION.medio + 0.002), H / 2, 0);
    g.add(union);
  }

  // Frente: la placa lisa de arriba, las tres luces y el botón plateado
  const zf = D / 2;
  const satin = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.5, metalness: 0.05 });
  const tapa = placa(PLACA.ancho, PLACA.alto, PLACA.sale, 0.3, satin);
  tapa.position.set(PLACA.x, PLACA.y, zf);
  g.add(tapa);
  const zp = zf + PLACA.sale;
  const iconos = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.5), new THREE.MeshStandardMaterial({ map: texturaIconos(), transparent: true, roughness: 0.5 }));
  iconos.position.set(LUCES.x[1]!, LUCES.iconos, zp + 0.003);
  g.add(iconos);
  const aro = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.35, metalness: 0.3 });
  // Rojo (falla), amarillo (batería) y verde (línea)
  const colores = [0xc0261d, 0xd2b81c, 0x168a3c];
  const lentes: THREE.Mesh[] = [];
  for (let i = 0; i < LUCES.x.length; i++) {
    const x = LUCES.x[i]!;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 24), aro);
    base.rotation.x = Math.PI / 2;
    base.position.set(x, LUCES.y, zp + 0.02);
    g.add(base);
    const c = colores[i]!;
    // Prendida, la verde brilla en un verde saturado (mundo.ts sube su intensidad)
    const lente = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: c, emissive: i === 2 ? 0x18ff52 : c, emissiveIntensity: 0, roughness: 0.22, metalness: 0 }),
    );
    lente.rotation.x = Math.PI / 2;
    lente.scale.set(1, 0.6, 1);
    lente.position.set(x, LUCES.y, zp + 0.04);
    g.add(lente);
    lentes.push(lente);
  }
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.7 }));
  hueco.position.set(BOTON.x, BOTON.y, zp + 0.003);
  g.add(hueco);
  // Perfil de abajo hacia la punta (en ese orden las caras miran hacia afuera)
  const perfil = [[0.85, 0], [0.85, 0.16], [0.79, 0.28], [0.62, 0.37], [0.35, 0.41], [0, 0.42]].map(([r, y]) => new THREE.Vector2(r, y));
  const boton = new THREE.Mesh(new THREE.LatheGeometry(perfil, 40), new THREE.MeshStandardMaterial({ color: 0xc9cbcd, metalness: 0.85, roughness: 0.28 }));
  boton.rotation.x = Math.PI / 2;
  boton.position.set(BOTON.x, BOTON.y, zp);
  boton.castShadow = true;
  g.add(boton);
  const simbolo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardMaterial({ map: texturaEncendido(), transparent: true, roughness: 0.3, metalness: 0.6 }));
  simbolo.position.set(BOTON.x, BOTON.y, zp + 0.425);
  g.add(simbolo);

  // Atrás (x de ATRAS como se ve desde atrás: en el modelo es −x)
  const za = -D / 2;
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd3d5d8, metalness: 1, roughness: 0.3 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.5 });
  const enAtras = <T extends THREE.Object3D>(o: T, x: number, y: number, sale: number): T => {
    o.position.set(-x, y, za - sale);
    g.add(o);
    return o;
  };
  // Ventilador: marco cuadrado con su hueco, aspas, centro con etiqueta y rejilla de alambre con cuatro tornillos
  const v = ATRAS.ventilador;
  const marco = new THREE.Shape();
  marco.moveTo(-v.ancho / 2, -v.alto / 2);
  marco.lineTo(v.ancho / 2, -v.alto / 2);
  marco.lineTo(v.ancho / 2, v.alto / 2);
  marco.lineTo(-v.ancho / 2, v.alto / 2);
  marco.closePath();
  marco.holes.push(new THREE.Path().absarc(0, 0, v.radio, 0, Math.PI * 2, true));
  const marcoGeo = new THREE.ExtrudeGeometry(marco, { depth: 0.25, bevelEnabled: false, curveSegments: 40 });
  marcoGeo.translate(0, 0, -0.25);
  enAtras(new THREE.Mesh(marcoGeo, negro), v.x, v.y, 0);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(v.radio, 40), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 }));
  fondo.rotation.y = Math.PI;
  enAtras(fondo, v.x, v.y, 0.01);
  const aspa = new THREE.BoxGeometry(0.95, 2.05, 0.04);
  aspa.translate(0, 1.5 + 1.0, 0);
  const aspas = new THREE.MeshStandardMaterial({ color: 0x0e0f10, roughness: 0.7 });
  for (let i = 0; i < 7; i++) {
    const a = new THREE.Mesh(aspa, aspas);
    // Inclinada 0,5 rad sobre su eje largo y repartida alrededor del centro
    a.rotation.set(0, 0.5, (i / 7) * Math.PI * 2, 'ZYX');
    enAtras(a, v.x, v.y, 0.09);
  }
  const etiqueta = lienzo('ups-etiqueta-ventilador', 128, 128, true, (c) => {
    c.fillStyle = '#e9e6df';
    c.beginPath();
    c.arc(64, 64, 63, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#d9772e';
    c.lineWidth = 16;
    c.beginPath();
    c.arc(64, 64, 42, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#8b8e92';
    for (let i = 0; i < 5; i++) c.fillRect(44, 50 + i * 6, 40 - (i % 2) * 10, 2);
  });
  const centro = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 36), [
    new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ map: etiqueta, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.6 }),
  ]);
  centro.rotation.x = -Math.PI / 2;
  enAtras(centro, v.x, v.y, 0.1);
  for (const r of [3.45, 2.7, 1.95, 1.2]) enAtras(new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 64), cromo), v.x, v.y, 0.33);
  const t = v.tornillos;
  for (const s of [-1, 1]) {
    const alambre = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2 * t * Math.SQRT2, 8), cromo);
    alambre.rotation.z = s * Math.PI / 4;
    enAtras(alambre, v.x, v.y, 0.33);
  }
  for (const [dx, dy] of [[-t, -t], [t, -t], [-t, t], [t, t]] as const) {
    const tornillo = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 20), cromo);
    tornillo.rotation.x = Math.PI / 2;
    enAtras(tornillo, v.x + dx, v.y + dy, 0.33);
  }
  // Fusible de rearme: aro moleteado y botón
  const moleteado = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 28), new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.55, flatShading: true }));
  moleteado.rotation.x = Math.PI / 2;
  enAtras(moleteado, ATRAS.rearme.x, ATRAS.rearme.y, 0.15);
  const rearme = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.6, 24), new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.3 }));
  rearme.rotation.x = Math.PI / 2;
  enAtras(rearme, ATRAS.rearme.x, ATRAS.rearme.y, 0.3);
  // USB-B, tornillo de tierra y los dos RJ45
  enAtras(new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.1, 0.14, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xa2a5a9, metalness: 0.9, roughness: 0.35 })), ATRAS.usb.x, ATRAS.usb.y, 0.07);
  const bocaUsb = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.8), oscuro);
  bocaUsb.rotation.y = Math.PI;
  enAtras(bocaUsb, ATRAS.usb.x, ATRAS.usb.y, 0.145);
  enAtras(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.06), new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.5 })), ATRAS.usb.x, ATRAS.usb.y + 0.12, 0.16);
  const tierra = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.15, 24), cromo);
  tierra.rotation.x = Math.PI / 2;
  enAtras(tierra, ATRAS.tierra.x, ATRAS.tierra.y, 0.075);
  for (const s of [0, 1]) {
    const ranuraCruz = new THREE.Mesh(new THREE.BoxGeometry(s ? 0.08 : 0.42, s ? 0.42 : 0.08, 0.04), oscuro);
    enAtras(ranuraCruz, ATRAS.tierra.x, ATRAS.tierra.y, 0.15);
  }
  for (const y of ATRAS.rj45.y) {
    enAtras(new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.25, 0.16, 2, 0.05), negro), ATRAS.rj45.x, y, 0.08);
    const boca = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.8), oscuro);
    boca.rotation.y = Math.PI;
    enAtras(boca, ATRAS.rj45.x, y + 0.05, 0.165);
    const muesca = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.22), oscuro);
    muesca.rotation.y = Math.PI;
    enAtras(muesca, ATRAS.rj45.x, y - 0.45, 0.165);
  }
  // Tomas: dos blancas (solo supresión de picos) y seis negras (con batería), giradas con la tierra a la izquierda
  const cuerpoToma = (w: number, h: number, color: number, mapa: THREE.Texture, x: number, y: number) => {
    enAtras(new THREE.Mesh(new RoundedBoxGeometry(w, h, SALE_TOMA, 2, 0.08), new THREE.MeshStandardMaterial({ color, roughness: 0.45 })), x, y, SALE_TOMA / 2);
    const frenteToma = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.45 }));
    frenteToma.rotation.y = Math.PI;
    enAtras(frenteToma, x, y, SALE_TOMA + 0.003);
  };
  const blanca = texturaToma('ups-toma-blanca', '#e9e8e3', '#1b1c1e', false);
  for (const x of ATRAS.blancas.x) cuerpoToma(ATRAS.blancas.ancho, ATRAS.blancas.alto, 0xe9e8e3, blanca, x, ATRAS.blancas.y);
  const negra = texturaToma('ups-toma-negra', '#202124', '#010101', true);
  for (const y of ATRAS.negras.y) for (const x of ATRAS.negras.x) cuerpoToma(ATRAS.negras.lado, ATRAS.negras.lado, 0x202124, negra, x, y);

  // Cable de poder: sale por un pasacables, baja a la mesa, pasa por detrás de la UPS y cuelga por el borde de la mesa
  const goma = new THREE.MeshPhysicalMaterial({ color: 0x131416, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  const pasacables = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.8, 20), goma);
  pasacables.rotation.x = -Math.PI / 2;
  enAtras(pasacables, ATRAS.cordon.x, ATRAS.cordon.y, 0.4);
  const cx = -ATRAS.cordon.x;
  const z0 = za - 0.75;
  const puntos = [
    new THREE.Vector3(cx, ATRAS.cordon.y, z0),
    new THREE.Vector3(cx + 0.2, ATRAS.cordon.y - 0.5, z0 - 1.2),
    new THREE.Vector3(cx + 0.1, 6.5, z0 - 2.6),
    new THREE.Vector3(cx - 0.8, 0.4, z0 - 3.2),
    new THREE.Vector3(cx - 4, 0.4, z0 - 3.0),
    new THREE.Vector3(-4, 0.4, z0 - 4.2),
  ];
  if (bordeAtras !== undefined) {
    puntos.push(
      new THREE.Vector3(-4.6, 0.4, bordeAtras + 2),
      new THREE.Vector3(-4.6, 0.1, bordeAtras + 0.2),
      new THREE.Vector3(-4.6, -2, bordeAtras - 0.6),
      new THREE.Vector3(-4.6, -30, bordeAtras - 1),
    );
  } else {
    puntos.push(new THREE.Vector3(-4.8, 0.4, z0 - 12));
  }
  const cordon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos, false, 'centripetal'), 160, 0.38, 12, false), goma);
  cordon.castShadow = true;
  g.add(cordon);

  // Toma con batería de arriba, la de la izquierda vista desde atrás: ahí se enchufa la torre
  const toma = new THREE.Vector3(-ATRAS.negras.x[0]!, ATRAS.negras.y[0]!, za - SALE_TOMA);
  return { grupo: g, luz: lentes[2]!, toma };
}
