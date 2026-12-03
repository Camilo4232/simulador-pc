// Monitor ASUS ProArt PA278QGV (27", 2560 × 1440) hecho en código. Medidas del fabricante: panel de 61,22 × 36,29 ×
// 4,69 cm, área visible de 59,67 × 33,57 cm, con base 61,22 × 53,61 × 19,04 cm en lo más alto y 13 cm de ajuste de
// altura. Lo demás se midió en las fotos de producto de ASUS, usadas solo como referencia: el marco fino con el mentón
// gris cepillado y sus botones a la derecha (encendido, cinco teclas y el joystick), la espalda con la banda de estrías,
// la carcasa central con sus ranuras, el bloque de puertos de abajo (HDMI, DisplayPort, USB-B, dos USB-A, audífonos,
// interruptor y entrada de corriente), dos USB-A debajo del borde izquierdo, la placa de montaje, la columna plateada
// ovalada e inclinada hacia atrás con su paso de cables y la base rectangular. Sin el logo de la marca.
//
// Sistema del monitor: origen en el escritorio bajo el centro de la pantalla, en el plano MONITOR.z; x a la derecha de
// quien lo mira de frente, y hacia arriba y z hacia el usuario. La pantalla queda en z = 1,22 (la BIOS en HTML va justo
// delante, en z = 1,3: ver mundo.ts).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BASE_MONITOR, MONITOR } from './medidas';
import { lienzo, textura } from './texturas';

const PANEL = { ancho: 61.22, alto: 36.29, grueso: 4.69 };
/** Cara de adelante del marco y plano de la pantalla. */
const ZF = 1.28;
const Z_PANTALLA = 1.22;
/** Bordes: los lados y arriba son finos; abajo, el mentón. */
const BORDE = (PANEL.ancho - MONITOR.ancho) / 2;
const YB = MONITOR.centroY - MONITOR.alto / 2 - (PANEL.alto - MONITOR.alto - BORDE);
const YT = YB + PANEL.alto;
const MENTON = MONITOR.centroY - MONITOR.alto / 2 - YB;
/** Grosor del borde del panel; la espalda sube hasta ESPALDA en el centro. */
const CANTO = 1.25;
const ESPALDA = 3.45;
/** Carcasa central de atrás (más alta) y bloque de puertos de abajo. */
const CARCASA = { ancho: 49.6, y0: YT - 28.4, y1: YT - 6.5, fondo: 3.85 };
const BLOQUE = { ancho: 37.5, y1: YT - 28.2 };
/** Altura de los puertos de atrás (centro de la banda) y la x de cada uno, mirando el monitor de frente. */
const Y_PUERTOS = YB + 6.3;
const PUERTOS = { candado: 15.7, interruptor: 11.6, usbB: 7.4, hdmi: -6.6, dp: -9.1, usbA: [-11.4, -13.1], audio: -14.8, corriente: -16.6 };
/** Botones del mentón: encendido, cinco teclas y el joystick, cada 1,79 cm; la luz va a la izquierda del encendido. */
const BOTONES_X = [18.1, 19.89, 21.68, 23.47, 25.26, 27.05];
const JOYSTICK_X = 28.84;
const LUZ_X = 16.4;
/** Columna: ovalada (5,4 × 4,6 cm), inclinada 5° hacia atrás, hasta 39 cm sobre el escritorio. */
const COLUMNA = { rx: 2.7, rz: 2.3, arriba: 39, pie: BASE_MONITOR.frente - 13.8, inclinacion: Math.tan((5 * Math.PI) / 180) };
/** Centro de la placa de montaje (el soporte rápido de la columna). */
const Y_PLACA = YT - 17.6;

const zColumna = (y: number) => COLUMNA.pie - COLUMNA.inclinacion * (y - BASE_MONITOR.alto);
const suave = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

function malla(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Rectángulo redondeado (de x0, y0 a x1, y1) en una forma o un camino. */
function rect<T extends THREE.Path>(p: T, x0: number, y0: number, x1: number, y1: number, r = 0): T {
  const rr = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  p.moveTo(x0 + rr, y0);
  p.lineTo(x1 - rr, y0);
  if (rr) p.quadraticCurveTo(x1, y0, x1, y0 + rr);
  p.lineTo(x1, y1 - rr);
  if (rr) p.quadraticCurveTo(x1, y1, x1 - rr, y1);
  p.lineTo(x0 + rr, y1);
  if (rr) p.quadraticCurveTo(x0, y1, x0, y1 - rr);
  p.lineTo(x0, y0 + rr);
  if (rr) p.quadraticCurveTo(x0, y0, x0 + rr, y0);
  return p;
}

// --- Texturas -------------------------------------------------------------------------------------------------------------

/**
 * Estrías verticales finas de la espalda (una cada 0,4 cm), como mapa de normales: de lejos los mipmaps lo promedian a
 * plano y no hace moiré (un mapa de relieve sí lo hacía).
 */
function texturaEstrias(): THREE.CanvasTexture {
  const [c, g] = lienzo(32, 4);
  const img = g.createImageData(32, 4);
  for (let x = 0; x < 32; x++) {
    const nx = 0.26 * Math.sin((2 * Math.PI * (x + 0.5)) / 32);
    const nz = Math.sqrt(1 - nx * nx);
    for (let y = 0; y < 4; y++) {
      const i = (y * 32 + x) * 4;
      img.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[i + 1] = 128;
      img.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = textura(c, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(PANEL.ancho / 0.4, 1);
  return t;
}

/** Mentón: gris oscuro cepillado en horizontal. */
function texturaMenton(): THREE.CanvasTexture {
  const [c, g] = lienzo(2048, 64);
  g.fillStyle = '#2b2c30';
  g.fillRect(0, 0, c.width, c.height);
  let s = 7;
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const y = azar() * c.height;
    const claro = azar() > 0.5;
    g.strokeStyle = claro ? `rgba(255,255,255,${0.012 + azar() * 0.02})` : `rgba(0,0,0,${0.03 + azar() * 0.05})`;
    g.lineWidth = 0.4 + azar() * 0.5;
    const x = azar() * c.width;
    g.beginPath();
    g.moveTo(x - 600, y);
    g.lineTo(x + 600, y);
    g.stroke();
  }
  // Canto de abajo un poco más claro (el chaflán que toma la luz)
  const grad = g.createLinearGradient(0, c.height - 10, 0, c.height);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(255,255,255,0.12)');
  g.fillStyle = grad;
  g.fillRect(0, c.height - 10, c.width, 10);
  return textura(c);
}

/** Cara de atrás de la carcasa central: mate, con la fila de ranuras de ventilación por arriba y los lados. */
function texturaCarcasa(ancho: number, alto: number): THREE.CanvasTexture {
  const k = 24;
  const [c, g] = lienzo(Math.round(ancho * k), Math.round(alto * k));
  g.fillStyle = '#1f2023';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#0a0a0b';
  const ranura = (x: number, y: number, w: number, h: number) => g.fillRect(x * k - (w * k) / 2, y * k - (h * k) / 2, w * k, h * k);
  // Fila de arriba (en el lienzo, y hacia abajo) y columnas de los lados
  for (let x = 1.0; x <= ancho - 1.0; x += 0.42) ranura(x, 0.38, 0.2, 0.26);
  for (let y = 1.0; y <= alto - 1.2; y += 0.42) {
    ranura(0.38, y, 0.26, 0.2);
    ranura(ancho - 0.38, y, 0.26, 0.2);
  }
  return textura(c);
}

/** Icono de encendido, claro sobre transparente. */
function texturaIconoEncendido(): THREE.CanvasTexture {
  const [c, g] = lienzo(64, 64);
  g.strokeStyle = '#c9cbcf';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(32, 34, 18, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75 + Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(32, 10);
  g.lineTo(32, 30);
  g.stroke();
  return textura(c);
}

/** Hueco del paso de cables de la columna (óvalo oscuro con su borde), sobre transparente. */
function texturaPasoCables(): THREE.CanvasTexture {
  const [c, g] = lienzo(128, 256);
  const ovalo = (inset: number) => {
    g.beginPath();
    g.roundRect(6 + inset, 4 + inset, 116 - 2 * inset, 248 - 2 * inset, (116 - 2 * inset) / 2);
  };
  g.fillStyle = '#8d9096';
  ovalo(0);
  g.fill();
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#060607');
  grad.addColorStop(0.75, '#141517');
  grad.addColorStop(1, '#3a3c40');
  g.fillStyle = grad;
  ovalo(8);
  g.fill();
  return textura(c);
}

// --- Partes ---------------------------------------------------------------------------------------------------------------

/** Espalda del panel: sube suave desde el canto (1,25 cm) hasta 3,45 cm, más largo desde arriba. Mira hacia −z. */
function geometriaEspalda(): THREE.BufferGeometry {
  const nx = 80;
  const ny = 48;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      const v = j / ny;
      const x = -PANEL.ancho / 2 + u * PANEL.ancho;
      const y = YB + v * PANEL.alto;
      const s = Math.min(suave((y - YB) / 3.5), suave((YT - y) / 13), suave((x + PANEL.ancho / 2) / 7), suave((PANEL.ancho / 2 - x) / 7));
      pos.push(x, y, ZF - CANTO - (ESPALDA - CANTO) * s);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Puertos de atrás: la banda hundida y cada conector, mirando hacia −z, en la cara de atrás del bloque. */
function puertosTraseros(zCara: number): THREE.Group {
  const g = new THREE.Group();
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8e9196, metalness: 0.8, roughness: 0.35 });
  const azul = new THREE.MeshStandardMaterial({ color: 0x1d55c9, roughness: 0.45 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55 });
  // Cada pieza es una forma plana mirando hacia −z (la forma se dibuja como se ve desde atrás: x hacia la izquierda)
  const poner = (forma: THREE.Shape, mat: THREE.Material, x: number, y: number, capa: number) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma, 8), mat);
    m.rotation.y = Math.PI;
    m.position.set(x, y, zCara - 0.004 - capa * 0.003);
    g.add(m);
    return m;
  };
  const caja = (w: number, h: number, r = 0.04) => rect(new THREE.Shape(), -w / 2, -h / 2, w / 2, h / 2, r);
  const y = Y_PUERTOS;
  poner(caja(BLOQUE.ancho - 1.4, 2.7, 0.25), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7 }), 0, y, 0);
  // HDMI: boca con las esquinas de abajo cortadas
  const hdmi = (w: number, h: number, c: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, h / 2);
    s.lineTo(w / 2, h / 2);
    s.lineTo(w / 2, -h / 2 + c);
    s.lineTo(w / 2 - c, -h / 2);
    s.lineTo(-w / 2 + c, -h / 2);
    s.lineTo(-w / 2, -h / 2 + c);
    s.closePath();
    return s;
  };
  poner(hdmi(1.52, 0.6, 0.18), metal, PUERTOS.hdmi, y, 1);
  poner(hdmi(1.38, 0.47, 0.13), oscuro, PUERTOS.hdmi, y, 2);
  poner(caja(1.0, 0.1, 0), negro, PUERTOS.hdmi, y + 0.06, 3);
  // DisplayPort: una sola esquina cortada (abajo a la derecha, vista desde atrás)
  const dp = (w: number, h: number, c: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, h / 2);
    s.lineTo(w / 2, h / 2);
    s.lineTo(w / 2, -h / 2 + c);
    s.lineTo(w / 2 - c, -h / 2);
    s.lineTo(-w / 2, -h / 2);
    s.closePath();
    return s;
  };
  poner(dp(1.7, 0.62, 0.22), metal, PUERTOS.dp, y, 1);
  poner(dp(1.56, 0.5, 0.17), oscuro, PUERTOS.dp, y, 2);
  poner(caja(1.15, 0.1, 0), negro, PUERTOS.dp, y + 0.04, 3);
  // Dos USB-A (lengüeta azul de USB 3) y el USB-B de subida
  for (const x of PUERTOS.usbA) {
    poner(caja(1.36, 0.6, 0.03), metal, x, y, 1);
    poner(caja(1.22, 0.48, 0.02), oscuro, x, y, 2);
    poner(caja(1.08, 0.16, 0), azul, x, y + 0.1, 3);
  }
  const usbB = new THREE.Shape();
  usbB.moveTo(-0.6, -0.45);
  usbB.lineTo(0.6, -0.45);
  usbB.lineTo(0.6, 0.15);
  usbB.lineTo(0.38, 0.15);
  usbB.lineTo(0.38, 0.52);
  usbB.lineTo(-0.38, 0.52);
  usbB.lineTo(-0.38, 0.15);
  usbB.lineTo(-0.6, 0.15);
  usbB.closePath();
  poner(usbB, metal, PUERTOS.usbB, y, 1);
  poner(caja(1.0, 0.75, 0.04), oscuro, PUERTOS.usbB, y - 0.05, 2);
  poner(caja(0.66, 0.3, 0.02), azul, PUERTOS.usbB, y - 0.05, 3);
  // Audífonos: aro y agujero
  const circulo = (r: number) => new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false);
  poner(circulo(0.34), metal, PUERTOS.audio, y, 1);
  poner(circulo(0.2), oscuro, PUERTOS.audio, y, 2);
  // Interruptor de corriente (balancín) y ranura del candado
  poner(caja(1.05, 0.72, 0.08), oscuro, PUERTOS.interruptor, y, 1);
  const balancin = malla(new RoundedBoxGeometry(0.9, 0.58, 0.22, 2, 0.06), negro, false);
  balancin.rotation.x = 0.12;
  balancin.position.set(PUERTOS.interruptor, y, zCara - 0.08);
  g.add(balancin);
  poner(caja(0.86, 0.46, 0.1), metal, PUERTOS.candado, y, 1);
  poner(caja(0.7, 0.3, 0.06), oscuro, PUERTOS.candado, y, 2);
  // Entrada de corriente (C14, de pie) con sus tres patas
  const c14 = new THREE.Shape();
  c14.moveTo(-0.62, -0.95);
  c14.lineTo(0.62, -0.95);
  c14.lineTo(0.62, 0.62);
  c14.lineTo(0.3, 0.95);
  c14.lineTo(-0.3, 0.95);
  c14.lineTo(-0.62, 0.62);
  c14.closePath();
  poner(c14, oscuro, PUERTOS.corriente, y, 1);
  const pata = new THREE.BoxGeometry(0.1, 0.32, 0.5);
  for (const [dx, dy] of [[0, 0.45], [-0.3, -0.35], [0.3, -0.35]] as const) {
    const p = malla(pata, metal, false);
    p.position.set(PUERTOS.corriente + dx, y + dy, zCara + 0.05);
    g.add(p);
  }
  return g;
}

// --- El monitor -----------------------------------------------------------------------------------------------------------

export interface MonitorModelo {
  grupo: THREE.Group;
  /** Pantalla (negra apagada; encendido, la BIOS en HTML va delante). */
  pantalla: THREE.Mesh;
  /** Centro de la entrada DisplayPort de atrás, en el sistema del monitor. */
  entrada: THREE.Vector3;
}

/** ASUS ProArt PA278QGV (ver la nota del principio). */
export function crearPa278qgv(): MonitorModelo {
  const g = new THREE.Group();
  const marcoMat = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.45, metalness: 0.1 });
  const espaldaMat = new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: 0.62, metalness: 0.15, normalMap: texturaEstrias() });
  const carcasaMat = new THREE.MeshStandardMaterial({ color: 0x1f2023, roughness: 0.72, metalness: 0.1 });
  const plata = new THREE.MeshStandardMaterial({ color: 0x9fa3a9, metalness: 0.72, roughness: 0.4 });
  const plataPulida = new THREE.MeshStandardMaterial({ color: 0xc6c9ce, metalness: 0.86, roughness: 0.2 });
  const grisOscuro = new THREE.MeshStandardMaterial({ color: 0x35373b, metalness: 0.55, roughness: 0.4 });

  // Marco: el contorno con la ventana de la pantalla, 1,25 cm de canto
  const b = 0.04;
  const contorno = rect(new THREE.Shape(), -PANEL.ancho / 2 + b, YB + b, PANEL.ancho / 2 - b, YT - b, 0.2);
  const yv0 = MONITOR.centroY - MONITOR.alto / 2;
  const yv1 = MONITOR.centroY + MONITOR.alto / 2;
  contorno.holes.push(rect(new THREE.Path(), -MONITOR.ancho / 2 - b, yv0 - b, MONITOR.ancho / 2 + b, yv1 + b));
  const marcoGeo = new THREE.ExtrudeGeometry(contorno, { depth: CANTO - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  marcoGeo.translate(0, 0, ZF - CANTO + b);
  g.add(malla(marcoGeo, marcoMat));

  // Pantalla (antirreflejo: mate, un brillo suave)
  const pantalla = malla(new THREE.PlaneGeometry(MONITOR.ancho, MONITOR.alto), new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.42, metalness: 0.1 }), false);
  pantalla.position.set(0, MONITOR.centroY, Z_PANTALLA);
  g.add(pantalla);

  // Mentón gris cepillado, con la línea negra fina sobre él
  const altoMenton = MENTON - 0.22;
  const menton = malla(new THREE.PlaneGeometry(PANEL.ancho - 0.14, altoMenton), new THREE.MeshStandardMaterial({ map: texturaMenton(), roughness: 0.38, metalness: 0.55 }), false);
  menton.position.set(0, YB + 0.07 + altoMenton / 2, ZF + 0.002);
  g.add(menton);
  // Botones: encendido (con su icono), cinco teclas con un cuadrito claro, el joystick y la luz de encendido
  const yBoton = YB + 0.07 + altoMenton / 2;
  const tecla = new RoundedBoxGeometry(0.64, 0.64, 0.14, 2, 0.06);
  const teclaMat = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.4, metalness: 0.3 });
  const marca = new THREE.MeshBasicMaterial({ color: 0x8f9297 });
  for (const [i, x] of BOTONES_X.entries()) {
    const t = malla(tecla, teclaMat, false);
    t.position.set(x, yBoton, ZF + 0.07);
    g.add(t);
    const icono = i === 0
      ? new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: texturaIconoEncendido(), transparent: true }))
      : new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), marca);
    icono.position.set(x, yBoton, ZF + 0.142);
    g.add(icono);
  }
  const joystick = malla(new THREE.CylinderGeometry(0.32, 0.34, 0.36, 24), teclaMat, false);
  joystick.rotation.x = Math.PI / 2;
  joystick.position.set(JOYSTICK_X, yBoton, ZF + 0.18);
  g.add(joystick);
  const luz = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshStandardMaterial({ color: 0x3a3c40, emissive: 0x000000, roughness: 0.3 }));
  luz.position.set(LUZ_X, yBoton, ZF + 0.004);
  luz.name = 'led-monitor';
  g.add(luz);

  // Espalda con estrías, carcasa central con sus ranuras y bloque de puertos
  g.add(malla(geometriaEspalda(), espaldaMat));
  const anchoC = CARCASA.ancho;
  const altoC = CARCASA.y1 - CARCASA.y0;
  const carcasaForma = rect(new THREE.Shape(), 0, 0, anchoC, altoC, 0.7);
  const carcasaGeo = new THREE.ExtrudeGeometry(carcasaForma, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 6 });
  carcasaGeo.translate(-anchoC / 2, CARCASA.y0, ZF - CARCASA.fondo + 0.12);
  const tapaCarcasa = new THREE.MeshStandardMaterial({ map: texturaCarcasa(anchoC, altoC), roughness: 0.72, metalness: 0.1 });
  // Las tapas de una ExtrudeGeometry llevan de UV las coordenadas de la forma (cm): se escala la textura a la carcasa
  tapaCarcasa.map!.repeat.set(1 / anchoC, 1 / altoC);
  g.add(malla(carcasaGeo, [tapaCarcasa, carcasaMat]));
  const altoBloque = BLOQUE.y1 - YB;
  const bloque = malla(new RoundedBoxGeometry(BLOQUE.ancho, altoBloque, PANEL.grueso - 2, 2, 0.3), carcasaMat);
  bloque.position.set(0, YB + altoBloque / 2, ZF - PANEL.grueso + (PANEL.grueso - 2) / 2);
  g.add(bloque);
  g.add(puertosTraseros(ZF - PANEL.grueso));

  // Dos USB-A debajo del borde izquierdo (mirando hacia abajo)
  const metal = new THREE.MeshStandardMaterial({ color: 0x8e9196, metalness: 0.8, roughness: 0.35 });
  for (const x of [-24.6, -22.6]) {
    const boca = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.6), metal);
    boca.rotation.x = Math.PI / 2;
    boca.position.set(x, YB - 0.003, ZF - 0.62);
    const hueco = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.46), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }));
    hueco.rotation.x = Math.PI / 2;
    hueco.position.set(x, YB - 0.006, ZF - 0.62);
    g.add(boca, hueco);
  }

  // Soporte: placa de montaje sobre la carcasa y el brazo que entra en la guía de la columna
  const zCarcasa = ZF - CARCASA.fondo;
  const placa = malla(new RoundedBoxGeometry(15.6, 12.2, 0.4, 2, 0.35), new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.6, metalness: 0.2 }));
  placa.position.set(0, Y_PLACA, zCarcasa - 0.2);
  g.add(placa);
  const frenteColumna = zColumna(Y_PLACA) + COLUMNA.rz;
  const largoBrazo = zCarcasa - 0.4 - (frenteColumna - 0.6);
  const brazo = malla(new RoundedBoxGeometry(4.2, 2.8, largoBrazo, 2, 0.25), grisOscuro);
  brazo.position.set(0, Y_PLACA + 0.8, zCarcasa - 0.4 - largoBrazo / 2);
  g.add(brazo);

  // Columna ovalada inclinada hacia atrás (el corte de arriba queda horizontal), con la guía oscura adelante y el paso
  // de cables atrás
  const inclinar = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -COLUMNA.inclinacion, 1, 0, 0, 0, 0, 1);
  const altoColumna = COLUMNA.arriba - BASE_MONITOR.alto;
  const columnaGeo = new THREE.CylinderGeometry(1, 1, altoColumna, 64, 1);
  columnaGeo.scale(COLUMNA.rx, 1, COLUMNA.rz);
  columnaGeo.translate(0, BASE_MONITOR.alto + altoColumna / 2, 0);
  columnaGeo.applyMatrix4(inclinar);
  columnaGeo.translate(0, 0, COLUMNA.pie + COLUMNA.inclinacion * BASE_MONITOR.alto);
  g.add(malla(columnaGeo, plataPulida));
  const tapaArriba = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x8b8e93, metalness: 0.7, roughness: 0.4 }));
  tapaArriba.rotation.x = -Math.PI / 2;
  tapaArriba.scale.set(COLUMNA.rx - 0.25, COLUMNA.rz - 0.25, 1);
  tapaArriba.position.set(0, COLUMNA.arriba + 0.004, zColumna(COLUMNA.arriba));
  g.add(tapaArriba);
  const guiaAlto = 16;
  const guiaY = COLUMNA.arriba - 1.2 - guiaAlto / 2;
  const guia = new THREE.Mesh(new THREE.PlaneGeometry(1.5, guiaAlto), new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 }));
  guia.rotation.x = -Math.atan(COLUMNA.inclinacion);
  guia.position.set(0, guiaY, zColumna(guiaY) + COLUMNA.rz + 0.012);
  g.add(guia);
  // Paso de cables: un parche de la misma columna, un poco más grande, con el óvalo dibujado
  const yPaso = BASE_MONITOR.alto + 9.4;
  const pasoGeo = new THREE.CylinderGeometry(1.004, 1.004, 5.6, 24, 1, true, Math.PI - 0.6, 1.2);
  pasoGeo.scale(COLUMNA.rx, 1, COLUMNA.rz);
  pasoGeo.translate(0, yPaso, 0);
  pasoGeo.applyMatrix4(inclinar);
  pasoGeo.translate(0, 0, COLUMNA.pie + COLUMNA.inclinacion * BASE_MONITOR.alto);
  g.add(new THREE.Mesh(pasoGeo, new THREE.MeshStandardMaterial({ map: texturaPasoCables(), transparent: true, alphaTest: 0.5, roughness: 0.5, metalness: 0.4 })));
  // Aro oscuro del giro, al pie de la columna
  const aro = malla(new THREE.CylinderGeometry(1, 1, 0.28, 48), new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: 0.5, metalness: 0.3 }), false);
  aro.scale.set(COLUMNA.rx + 0.35, 1, COLUMNA.rz + 0.35);
  aro.position.set(0, BASE_MONITOR.alto + 0.14, COLUMNA.pie);
  g.add(aro);

  // Base rectangular plateada con los bordes suavizados y una goma oscura debajo
  const { ancho: anchoBase, fondo: fondoBase, alto: altoBase, frente } = BASE_MONITOR;
  const bb = 0.25;
  const baseForma = rect(new THREE.Shape(), -anchoBase / 2 + bb, -fondoBase / 2 + bb, anchoBase / 2 - bb, fondoBase / 2 - bb, 1.4);
  const baseGeo = new THREE.ExtrudeGeometry(baseForma, { depth: altoBase - 0.15 - 2 * bb, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: 3, curveSegments: 10 });
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.translate(0, 0.15 + bb, frente - fondoBase / 2);
  g.add(malla(baseGeo, plata));
  const goma = malla(new RoundedBoxGeometry(anchoBase - 0.6, 0.16, fondoBase - 0.6, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.9 }), false);
  goma.position.set(0, 0.08, frente - fondoBase / 2);
  g.add(goma);

  return { grupo: g, pantalla, entrada: new THREE.Vector3(PUERTOS.dp, Y_PUERTOS, ZF - PANEL.grueso) };
}
