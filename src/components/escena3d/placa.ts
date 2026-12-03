// Placa ASUS PRIME B850M-A WIFI hecha en código. Las posiciones salen del plano del manual del fabricante (sección
// 1.2, "Motherboard layout", a escala sobre los 24,4 cm de la placa). Lo que el plano no dibuja (el disipador de los
// VRM con la cubierta de los puertos, los condensadores, los agujeros y los adornos de la serigrafía) se midió en una
// foto de producto, usada solo como referencia. El modelo no lleva logos.
//
// Ejes, como en medidas.ts: x a la derecha (el panel trasero a la izquierda), z hacia el usuario (abajo en el plano) e
// y hacia arriba desde la cara del PCB. Las medidas "del plano" van en cm desde la esquina de arriba a la izquierda y
// se pasan a la placa con qx y qz.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FREEZER_TORNILLOS_X } from './freezer';
import {
  AGUJEROS, CONECTORES, DIMM, DISIPADOR_M2, ESCUDO_IO, GROSOR_PCB, M2, PALANCA, PCIE, PLACA_CM, RANURAS_DIMM, SOCKET,
  SOPORTES,
} from './medidas';
import type { Materiales } from './modelos';
import { azar, lienzo, textura, texturaPines } from './texturas';

export interface PlacaModelo {
  grupo: THREE.Group;
  palanca: THREE.Group;
  placaCarga: THREE.Group;
  soportesPlastico: THREE.Group;
  soportesFreezer: THREE.Group;
  disipadorM2: THREE.Group;
  pestillos: Record<string, [THREE.Object3D, THREE.Object3D]>;
  /** Posición (en la placa) de cada conector de ventilador, para dibujar el cable. */
  conectores: Record<string, THREE.Vector3>;
}

const MEDIA = PLACA_CM / 2;
const qx = (a: number) => a - MEDIA;
const qz = (b: number) => b - MEDIA;
/** Paso de los cabezales de pines (2,54 mm). */
const PASO = 0.254;

// --- Utilidades ------------------------------------------------------------------------------------------------------

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Caja de w × h × d apoyada en y = y0 y centrada en (x, z); con r > 0, de bordes redondeados. */
function caja(w: number, h: number, d: number, mat: THREE.Material, x = 0, y0 = 0, z = 0, r = 0.02): THREE.Mesh {
  const rr = Math.min(r, w / 2, h / 2, d / 2);
  const geo = rr > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const m = malla(geo, mat);
  m.position.set(x, y0 + h / 2, z);
  return m;
}

/** Caja entre dos esquinas del plano, de alto h desde y0. */
function cajaPlano(a0: number, b0: number, a1: number, b1: number, h: number, mat: THREE.Material, y0 = 0, r = 0.02): THREE.Mesh {
  return caja(a1 - a0, h, b1 - b0, mat, qx((a0 + a1) / 2), y0, qz((b0 + b1) / 2), r);
}

/** Plano horizontal con una textura (calcomanía o tapa), mirando hacia arriba a la altura y. */
function tapa(w: number, d: number, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const m = malla(geo, mat, false);
  m.position.set(x, y, z);
  return m;
}

/** Placa plana con un hueco rectangular, de grosor h (marcos del socket). */
function marco(ancho: number, fondo: number, huecoAncho: number, huecoFondo: number, h: number, mat: THREE.Material, dzHueco = 0): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-ancho / 2, -fondo / 2);
  s.lineTo(ancho / 2, -fondo / 2);
  s.lineTo(ancho / 2, fondo / 2);
  s.lineTo(-ancho / 2, fondo / 2);
  s.closePath();
  const hz = -dzHueco;
  const hueco = new THREE.Path();
  hueco.moveTo(-huecoAncho / 2, hz - huecoFondo / 2);
  hueco.lineTo(-huecoAncho / 2, hz + huecoFondo / 2);
  hueco.lineTo(huecoAncho / 2, hz + huecoFondo / 2);
  hueco.lineTo(huecoAncho / 2, hz - huecoFondo / 2);
  hueco.closePath();
  s.holes.push(hueco);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  // La forma se dibuja en (x, −z): al girarla queda acostada, con el grosor hacia arriba
  geo.rotateX(Math.PI / 2);
  geo.translate(0, h, 0);
  return malla(geo, mat);
}

/** Muchas piezas iguales en una sola malla instanciada por tipo (pines, condensadores, componentes chicos). */
class Lotes {
  private tipos = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; m: THREE.Matrix4[]; sombra: boolean }>();
  definir(clave: string, geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true) {
    this.tipos.set(clave, { geo, mat, m: [], sombra });
  }
  poner(clave: string, x: number, y: number, z: number, giroY = 0) {
    const t = this.tipos.get(clave);
    if (!t) throw new Error(`Lote sin definir: ${clave}`);
    t.m.push(new THREE.Matrix4().makeRotationY(giroY).setPosition(x, y, z));
  }
  armar(destino: THREE.Object3D) {
    for (const t of this.tipos.values()) {
      if (!t.m.length) continue;
      const im = new THREE.InstancedMesh(t.geo, t.mat, t.m.length);
      t.m.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = t.sombra;
      im.receiveShadow = true;
      destino.add(im);
    }
  }
}

// --- Texturas --------------------------------------------------------------------------------------------------------

/** Rectángulo del plano que ocupa una pieza (para no sembrar componentes chicos debajo). */
type Huella = [number, number, number, number];

/** Componentes chicos (resistencias y condensadores 0402) sembrados donde la placa queda libre, en el plano. */
interface Chico {
  a: number;
  b: number;
  giro: boolean;
  tipo: 0 | 1;
}

const OCUPADO: Huella[] = [
  [-0.8, -0.5, 7.9, 15.6], [3.7, -0.1, 7.0, 1.4], [9.4, 2.3, 17.1, 12.7], [18.2, -0.1, 22.1, 14.7], [22.7, -0.1, 24.4, 15.2],
  [3.4, 12.9, 13.6, 15.5], [3.9, 15.5, 14.8, 17.0], [3.9, 21.7, 14.8, 23.0], [17.2, 15.8, 22.3, 19.6], [1.4, 17.9, 4.0, 20.8],
  [4.0, 19.3, 12.9, 22.0], [15.0, 19.8, 23.9, 22.5], [1.5, 23.3, 24.4, 24.4], [7.6, 0.2, 15.9, 2.6], [14.5, -0.1, 18.5, 1.6],
  [13.5, 16.6, 15.2, 18.6], [0.9, 22.0, 3.4, 23.5], [7.8, 3.0, 9.4, 11.1], [16.8, 4.9, 18.4, 10.1], [0, 15.4, 2.2, 17.2],
];

function sembrarChicos(): Chico[] {
  const r = azar(2027);
  const libre = (a: number, b: number) => !OCUPADO.some(([a0, b0, a1, b1]) => a > a0 - 0.1 && a < a1 + 0.1 && b > b0 - 0.1 && b < b1 + 0.1);
  const lista: Chico[] = [];
  // En racimos: así se ven los grupos de componentes alrededor de los chips, no una lluvia pareja
  for (let k = 0; k < 120 && lista.length < 900; k++) {
    const ca = 0.4 + r() * 23.6;
    const cb = 0.4 + r() * 23.6;
    if (!libre(ca, cb)) continue;
    const giro = r() < 0.5;
    const n = 4 + Math.floor(r() * 10);
    for (let i = 0; i < n; i++) {
      const a = ca + (giro ? (i % 6) * 0.17 : Math.floor(i / 6) * 0.26) + (r() - 0.5) * 0.04;
      const b = cb + (giro ? Math.floor(i / 6) * 0.26 : (i % 6) * 0.17) + (r() - 0.5) * 0.04;
      if (libre(a, b)) lista.push({ a, b, giro, tipo: r() < 0.62 ? 0 : 1 });
    }
  }
  return lista;
}

/** Píxeles por cm del PCB. */
const N_PCB = 3072;
const PXCM = N_PCB / PLACA_CM;

/**
 * PCB negro con su serigrafía blanca (rótulos del plano, adornos diagonales, aros de los agujeros), pistas que se
 * adivinan bajo la máscara, vías y componentes chicos. Se dibuja dos veces: el color y la rugosidad (la serigrafía es
 * mate y la máscara brillante).
 */
function texturaPcb(chicos: Chico[]): { mapa: THREE.CanvasTexture; rugosidad: THREE.CanvasTexture } {
  const dibujar = (modo: 'color' | 'rugosidad') => {
    const color = modo === 'color';
    const C = color
      ? { base: '#0a0b0c', pista: '#131416', via: '#26282b', viaCentro: '#070707', seri: '#e6e7e8', aro: '#b9bcc0', hueco: '#050505', pad: '#9a9da1', chicoA: '#7d6a52', chicoB: '#1b1c1e' }
      : { base: '#8a8a8a', pista: '#7a7a7a', via: '#606060', viaCentro: '#a0a0a0', seri: '#c8c8c8', aro: '#3c3c3c', hueco: '#ffffff', pad: '#404040', chicoA: '#8a8a8a', chicoB: '#808080' };
    const [c, g] = lienzo(N_PCB, N_PCB);
    const p = (cm: number) => cm * PXCM;
    g.fillStyle = C.base;
    g.fillRect(0, 0, N_PCB, N_PCB);
    const r = azar(17);
    if (color) {
      // Laminado: manchas muy suaves
      for (let i = 0; i < 40; i++) {
        const x = r() * N_PCB;
        const y = r() * N_PCB;
        const rad = 200 + r() * 600;
        const gr = g.createRadialGradient(x, y, 10, x, y, rad);
        gr.addColorStop(0, `rgba(${r() < 0.5 ? '30,32,36' : '8,8,9'},0.35)`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }

    // Pistas bajo la máscara: haces paralelos (socket → memorias, socket → PCIe, chipset → SATA) y tramos sueltos a 45°
    g.strokeStyle = C.pista;
    g.lineCap = 'round';
    const haz = (puntos: [number, number][], n: number, sep: number, dx: number, dy: number, ancho = 2.2) => {
      g.lineWidth = ancho;
      for (let k = 0; k < n; k++) {
        g.beginPath();
        puntos.forEach(([a, b], i) => (i ? g.lineTo(p(a + dx * k * sep), p(b + dy * k * sep)) : g.moveTo(p(a + dx * k * sep), p(b + dy * k * sep))));
        g.stroke();
      }
    };
    haz([[16.2, 3.0], [17.0, 3.0], [17.6, 2.4], [18.3, 2.4]], 18, 0.055, 0, 1);
    haz([[16.2, 10.4], [17.2, 10.4], [17.8, 11.0], [18.3, 11.0]], 22, 0.055, 0, 1);
    haz([[16.4, 12.6], [16.4, 13.4], [15.6, 14.2], [15.6, 15.5]], 16, 0.05, 1, 0);
    haz([[19.2, 19.6], [19.2, 20.4], [18.4, 21.2], [18.4, 23.5]], 10, 0.06, 1, 0);
    haz([[14.9, 18.7], [15.6, 19.4], [20.0, 19.4]], 8, 0.06, 0, 1);
    haz([[4.2, 17.2], [12.6, 17.2], [13.2, 17.8], [13.2, 18.9]], 6, 0.07, 0, 1);
    for (let i = 0; i < 700; i++) {
      let x = r() * N_PCB;
      let y = r() * N_PCB;
      g.lineWidth = 1.5 + r() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        const largo = 15 + r() * 120;
        const dir = Math.floor(r() * 8) * (Math.PI / 4);
        x += Math.cos(dir) * largo;
        y += Math.sin(dir) * largo;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    // Vías
    for (let i = 0; i < 2600; i++) {
      const x = r() * N_PCB;
      const y = r() * N_PCB;
      g.fillStyle = C.via;
      g.beginPath();
      g.arc(x, y, 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = C.viaCentro;
      g.beginPath();
      g.arc(x, y, 1.1, 0, Math.PI * 2);
      g.fill();
    }

    // Componentes chicos: dos pads y el cuerpo
    for (const k of chicos) {
      const x = p(k.a);
      const y = p(k.b);
      const [w, h] = k.giro ? [0.06, 0.12] : [0.12, 0.06];
      g.fillStyle = C.pad;
      g.fillRect(x - p(w / 2) - 1.5, y - p(h / 2) - 1.5, p(w) + 3, p(h) + 3);
      g.fillStyle = k.tipo === 0 ? C.chicoA : C.chicoB;
      g.fillRect(x - p(w / 2) + (k.giro ? 0 : 2.5), y - p(h / 2) + (k.giro ? 2.5 : 0), p(w) - (k.giro ? 0 : 5), p(h) - (k.giro ? 5 : 0));
    }

    // Serigrafía: adornos (barras diagonales gruesas y líneas finas, como en la placa) y contornos
    g.strokeStyle = C.seri;
    g.fillStyle = C.seri;
    const barra = (a0: number, b0: number, a1: number, b1: number, grosor: number) => {
      g.lineWidth = p(grosor);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p(a0), p(b0));
      g.lineTo(p(a1), p(b1));
      g.stroke();
    };
    barra(13.43, 20.46, 14.83, 19.66, 0.34);
    barra(16.29, 21.31, 17.71, 20.11, 0.34);
    barra(19.78, 23.06, 22.4, 20.33, 0.36);
    barra(18.69, 22.62, 20.25, 21.05, 0.2);
    barra(0.96, 18.69, 1.93, 17.81, 0.4);
    barra(22.9, 21.3, 23.6, 20.6, 0.22);
    const fina = (puntos: [number, number][], grosor = 0.035) => {
      g.lineWidth = p(grosor);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      puntos.forEach(([a, b], i) => (i ? g.lineTo(p(a), p(b)) : g.moveTo(p(a), p(b))));
      g.stroke();
    };
    fina([[4.02, 21.31], [6.63, 18.7]]);
    fina([[4.5, 21.5], [7.4, 18.6], [7.4, 17.6]]);
    fina([[5.3, 21.5], [8.0, 18.8]]);
    fina([[0.45, 15.6], [0.45, 23.2]], 0.05);
    fina([[13.2, 18.9], [13.9, 18.9], [14.4, 19.4], [14.4, 21.4]]);
    fina([[21.2, 19.9], [21.9, 19.2], [23.5, 19.2]]);
    // Clip de papel junto a la M.2_2 y cápsula junto a la traba de la PCIe superior
    const capsula = (cx: number, cy: number, largo: number, alto: number, giro: number, grosor = 0.035) => {
      g.save();
      g.translate(p(cx), p(cy));
      g.rotate(giro);
      g.lineWidth = p(grosor);
      g.beginPath();
      g.roundRect(-p(largo / 2), -p(alto / 2), p(largo), p(alto), p(alto / 2));
      g.stroke();
      g.restore();
    };
    capsula(8.95, 18.95, 2.7, 0.62, -Math.PI / 4);
    capsula(9.2, 19.2, 1.9, 0.32, -Math.PI / 4);
    capsula(15.78, 16.12, 1.1, 0.5, 0);
    // Contornos de piezas: batería, SATA, cabezales, chips
    g.lineWidth = p(0.025);
    g.beginPath();
    g.arc(p(2.68), p(19.2), p(1.17), 0, Math.PI * 2);
    g.stroke();
    for (const [a0, b0, a1, b1] of [
      [16.1, 23.68, 17.81, 24.38], [17.77, 23.68, 19.48, 24.38], [19.44, 23.68, 21.15, 24.38], [21.11, 23.68, 22.82, 24.38],
      [22.76, 23.46, 24.2, 24.13], [12.96, 23.55, 16.04, 24.24], [6.42, 23.56, 7.91, 24.24], [1.67, 23.6, 3.15, 24.28],
      [13.6, 16.76, 15.05, 18.43], [23.28, 10.94, 24.16, 13.37],
    ] as Huella[]) g.strokeRect(p(a0), p(b0), p(a1 - a0), p(b1 - b0));
    // Triángulo de advertencia junto a la batería
    g.lineWidth = p(0.04);
    g.beginPath();
    g.moveTo(p(1.23), p(19.05));
    g.lineTo(p(1.66), p(19.8));
    g.lineTo(p(0.8), p(19.8));
    g.closePath();
    g.stroke();
    g.fillRect(p(1.21), p(19.3), p(0.04), p(0.3));
    g.fillRect(p(1.21), p(19.66), p(0.04), p(0.05));

    // Rótulos (los del plano)
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    const rotulo = (t: string, a: number, b: number, tam: number, vertical = false, peso = 600) => {
      g.save();
      g.translate(p(a), p(b));
      if (vertical) g.rotate(-Math.PI / 2);
      g.font = `${peso} ${Math.round(p(tam))}px "Bahnschrift", "Segoe UI", Arial, sans-serif`;
      g.fillText(t, 0, 0);
      g.restore();
    };
    for (const [t, a, b, v] of [
      ['CPU_12V_2', 4.2, 1.42, false], ['CPU_12V_1', 6.0, 1.42, false], ['CPU_OPT', 15.2, 1.12, false], ['CPU_FAN', 17.81, 1.72, false],
      ['AIO_PUMP', 17.81, 2.04, false], ['LGA1718', 15.0, 2.66, false], ['ATX_PWR', 22.96, 8.1, true], ['U5G_89', 23.0, 12.2, true],
      ['U5G_C10', 23.05, 14.3, true], ['ADD_GEN 2_2', 23.22, 1.6, true], ['ADD_GEN 2_1', 23.22, 3.66, true], ['TPM', 8.45, 11.55, false],
      ['CHA_FAN1', 3.45, 14.78, true], ['PCIEX16(G5)', 8.5, 17.05, false], ['PCIEX16(G4)', 11.2, 21.72, false],
      ['M.2_2(SOCKET3)', 13.0, 20.7, true], ['M.2_3(SOCKET3)', 22.55, 21.25, true], ['2280', 4.3, 21.15, false], ['2280', 15.43, 21.62, false],
      ['2260', 17.44, 21.62, false], ['2242', 19.23, 21.62, false], ['BATTERY', 1.95, 20.65, false], ['F_AUDIO', 2.4, 23.43, false],
      ['SPDIF_OUT', 4.12, 23.26, false], ['ADD_GEN 2_3', 5.5, 23.58, false], ['COM', 7.16, 23.43, false], ['CLRTC', 8.45, 23.55, false],
      ['CHASSIS', 9.1, 23.18, false], ['CHA_FAN2', 11.0, 23.07, false], ['CHA_FAN3', 12.18, 23.39, false], ['USB_1415', 13.68, 23.43, false],
      ['USB_1617', 15.32, 23.43, false], ['SATA6G_4', 16.94, 23.49, false], ['SATA6G_3', 18.6, 23.49, false], ['SATA6G_2', 20.29, 23.49, false],
      ['SATA6G_1', 21.94, 23.49, false], ['F_PANEL', 23.5, 23.3, false],
    ] as [string, number, number, boolean][]) rotulo(t, a, b, 0.26, v);
    // El nombre del modelo, en dos columnas a la derecha del socket (se lee de abajo hacia arriba)
    rotulo('PRIME', 17.45, 7.52, 0.6, true, 500);
    rotulo('B850M-A WIFI', 18.03, 7.52, 0.5, true, 500);

    // Agujeros de montaje: aro estañado con vías alrededor y un círculo de serigrafía
    for (const [x, z] of AGUJEROS) {
      const a = x + MEDIA;
      const b = z + MEDIA;
      g.fillStyle = C.aro;
      g.beginPath();
      g.arc(p(a), p(b), p(0.46), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = C.hueco;
      g.beginPath();
      g.arc(p(a), p(b), p(0.2), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = C.via;
      for (let k = 0; k < 8; k++) {
        const t = (k / 8) * Math.PI * 2;
        g.beginPath();
        g.arc(p(a + Math.cos(t) * 0.36), p(b + Math.sin(t) * 0.36), p(0.03), 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = C.seri;
      g.lineWidth = p(0.03);
      g.beginPath();
      g.arc(p(a), p(b), p(0.66), 0, Math.PI * 2);
      g.stroke();
    }
    // Separadores de M.2 sin usar (2260 y 2242 de la M.2_3): solo el aro
    for (const [a, b] of [[17.44, 21.23], [19.23, 21.23]] as [number, number][]) {
      g.fillStyle = C.aro;
      g.beginPath();
      g.arc(p(a), p(b), p(0.22), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = C.hueco;
      g.beginPath();
      g.arc(p(a), p(b), p(0.1), 0, Math.PI * 2);
      g.fill();
    }
    // Borde del PCB: se ve el laminado
    g.strokeStyle = color ? '#2a2b2e' : '#9a9a9a';
    g.lineWidth = 5;
    g.strokeRect(2, 2, N_PCB - 4, N_PCB - 4);
    return textura(c, color);
  };
  return { mapa: dibujar('color'), rugosidad: dibujar('rugosidad') };
}

/** Chapa de aluminio cepillado vista desde arriba, con un dibujo encima (u a lo largo de x, v hacia −z). */
function texturaChapa(anchoCm: number, fondoCm: number, dibujo?: (g: CanvasRenderingContext2D, p: (cm: number) => number) => void, base = '#b9bdc2'): THREE.CanvasTexture {
  const PX = 80;
  const [c, g] = lienzo(Math.round(anchoCm * PX), Math.round(fondoCm * PX));
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  // Cepillado a lo largo de x: rayas de un píxel, unas más claras y otras más oscuras
  const r = azar(91);
  for (let y = 0; y < c.height; y++) {
    const v = (r() - 0.5) * 2;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.22})` : `rgba(0,0,0,${-v * 0.16})`;
    g.fillRect(0, y, c.width, 1);
  }
  const brillo = g.createLinearGradient(0, 0, c.width, c.height);
  brillo.addColorStop(0, 'rgba(255,255,255,0.10)');
  brillo.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  brillo.addColorStop(1, 'rgba(255,255,255,0.08)');
  g.fillStyle = brillo;
  g.fillRect(0, 0, c.width, c.height);
  dibujo?.(g, (cm) => cm * PX);
  return textura(c);
}

/** Tapa de un condensador sólido: aluminio con la franja oscura de la polaridad y la cruz de la válvula. */
function texturaTapaCondensador(): THREE.CanvasTexture {
  const N = 128;
  const [c, g] = lienzo(N, N);
  g.fillStyle = '#c9ccd0';
  g.fillRect(0, 0, N, N);
  g.fillStyle = '#3a3c40';
  g.beginPath();
  g.arc(N / 2, N / 2, N / 2, Math.PI * 0.62, Math.PI * 1.38);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(60,62,66,0.7)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(N * 0.5, N * 0.28);
  g.lineTo(N * 0.5, N * 0.72);
  g.moveTo(N * 0.28, N * 0.5);
  g.lineTo(N * 0.72, N * 0.5);
  g.stroke();
  return textura(c);
}

// --- Piezas ----------------------------------------------------------------------------------------------------------

interface Mats {
  negro: THREE.MeshStandardMaterial;
  carcasa: THREE.MeshStandardMaterial;
  hueco: THREE.MeshStandardMaterial;
  gris: THREE.MeshStandardMaterial;
  plata: THREE.MeshStandardMaterial;
  acero: THREE.MeshStandardMaterial;
  oscuro: THREE.MeshStandardMaterial;
  dorado: THREE.Material;
  chip: THREE.Material;
}

function crearMats(m: Materiales): Mats {
  const s = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    negro: s({ color: 0x18191b, roughness: 0.55, metalness: 0.02 }),
    carcasa: s({ color: 0x232427, roughness: 0.5, metalness: 0.02 }),
    hueco: s({ color: 0x030303, roughness: 0.9, metalness: 0 }),
    gris: s({ color: 0x6b6e73, roughness: 0.5, metalness: 0.02 }),
    plata: s({ color: 0xb4b8bd, roughness: 0.4, metalness: 0.85 }),
    acero: s({ color: 0x9aa0a6, roughness: 0.34, metalness: 0.9 }),
    oscuro: s({ color: 0x4d5055, roughness: 0.4, metalness: 0.6 }),
    dorado: m.dorado,
    chip: m.chip,
  };
}

/** Cabezal de pines: base negra y pines dorados (paso 2,54 mm). `faltan`: posiciones (fila · columnas + columna) sin pin. */
function cabezal(g: THREE.Group, l: Lotes, k: Mats, a: number, b: number, filas: number, cols: number, vertical = false, faltan: number[] = []) {
  const [w, d] = vertical ? [filas * PASO, cols * PASO] : [cols * PASO, filas * PASO];
  g.add(caja(w + 0.03, 0.25, d + 0.03, k.negro, qx(a), 0, qz(b), 0.01));
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < cols; c++) {
      if (faltan.includes(f * cols + c)) continue;
      const u = (c - (cols - 1) / 2) * PASO;
      const v = (f - (filas - 1) / 2) * PASO;
      l.poner('pin', qx(a) + (vertical ? v : u), 0.25, qz(b) + (vertical ? u : v));
    }
  }
}

/** Cabezal de ventilador de 4 pines con su pared de polaridad. `lado`: hacia dónde queda la pared (±1 en z, o en x si vertical). */
function cabezalVentilador(g: THREE.Group, l: Lotes, k: Mats, a: number, b: number, vertical: boolean, lado: 1 | -1) {
  const x = qx(a);
  const z = qz(b);
  const [w, d] = vertical ? [0.62, 1.08] : [1.08, 0.62];
  g.add(caja(w, 0.2, d, k.carcasa, x, 0, z, 0.02));
  const [pw, pd] = vertical ? [0.1, 1.08] : [1.08, 0.1];
  const px = vertical ? x + lado * 0.26 : x;
  const pz = vertical ? z : z + lado * 0.26;
  g.add(caja(pw, 0.62, pd, k.carcasa, px, 0.2, pz, 0.02));
  // Rampa de la traba, en el medio de la pared
  const [rw, rd] = vertical ? [0.12, 0.42] : [0.42, 0.12];
  g.add(caja(rw, 0.36, rd, k.carcasa, vertical ? px - lado * 0.1 : x, 0.2, vertical ? z : pz - lado * 0.1, 0.02));
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * PASO;
    l.poner('pin', vertical ? x - lado * 0.06 : x + u, 0.2, vertical ? z + u : z - lado * 0.06);
  }
}

/** Conector de energía (EPS o ATX): carcasa con las cavidades de los pines arriba y la traba a un lado. */
function conectorEnergia(g: THREE.Group, l: Lotes, k: Mats, a0: number, b0: number, a1: number, b1: number, filas: number, cols: number, traba: [number, number, number, number]) {
  g.add(cajaPlano(a0, b0, a1, b1, 1.3, k.carcasa, 0, 0.03));
  const vertical = b1 - b0 > a1 - a0;
  const pasoA = (a1 - a0) / (vertical ? filas : cols);
  const pasoB = (b1 - b0) / (vertical ? cols : filas);
  for (let i = 0; i < (vertical ? filas : cols); i++) {
    for (let j = 0; j < (vertical ? cols : filas); j++) l.poner('cavidad', qx(a0 + pasoA * (i + 0.5)), 1.3, qz(b0 + pasoB * (j + 0.5)));
  }
  const [t0, u0, t1, u1] = traba;
  g.add(cajaPlano(t0, u0, t1, u1, 1.05, k.carcasa, 0.15, 0.02));
}

/** Ranura PCIe ×16 con su traba al final. La superior (PCIe 5.0) lleva la armadura de acero. */
function ranuraPcie(g: THREE.Group, k: Mats, z: number, blindada: boolean) {
  const L = PCIE.largo;
  const W = PCIE.ancho;
  const x0 = PCIE.x0;
  const xc = x0 + L / 2;
  const cuerpo = blindada ? k.acero : k.negro;
  g.add(caja(L, 1.08, W, cuerpo, xc, 0, z, 0.04));
  // Boca de los contactos, partida por la llave a 11,65 mm del extremo de atrás
  const boca = blindada ? k.hueco : k.carcasa;
  const llave = x0 + 1.165;
  g.add(caja(1.165 - 0.12, 0.02, 0.2, boca, x0 + 0.06 + (1.165 - 0.12) / 2, 1.075, z, 0));
  g.add(caja(L - 1.165 - 0.24, 0.02, 0.2, boca, (llave + 0.12 + x0 + L - 0.06) / 2, 1.075, z, 0));
  if (blindada) {
    // Bordes de la armadura y los extremos de plástico negro
    g.add(caja(0.18, 1.1, W + 0.04, k.negro, x0 + 0.09, 0, z, 0.03));
    g.add(caja(0.18, 1.1, W + 0.04, k.negro, x0 + L - 0.09, 0, z, 0.03));
  }
  // Traba: base y palanca inclinada, del lado del frente
  const xt = x0 + L + 0.75;
  g.add(caja(1.45, 0.55, 1.0, k.negro, xt, 0, z, 0.06));
  const palanca = caja(1.25, 0.16, 0.82, k.negro, 0, -0.08, 0, 0.05);
  const p = new THREE.Group();
  p.position.set(xt - 0.05, 0.55, z);
  p.rotation.z = 0.32;
  p.add(palanca);
  g.add(p);
  g.add(caja(0.25, 0.95, 0.5, k.negro, x0 + L + 0.15, 0, z, 0.03));
}

/** Puertos del panel trasero: caras en el escudo (las carcasas quedan bajo la cubierta). */
function panelTrasero(g: THREE.Group, k: Mats) {
  const X = ESCUDO_IO.x;
  const escudo = new THREE.MeshStandardMaterial({ color: 0xbfc3c8, roughness: 0.38, metalness: 0.8 });
  // Escudo: chapa con un borde doblado hacia adentro arriba
  g.add(caja(0.06, ESCUDO_IO.y1 - ESCUDO_IO.y0, ESCUDO_IO.z1 - ESCUDO_IO.z0, escudo, X + 0.03, ESCUDO_IO.y0, (ESCUDO_IO.z0 + ESCUDO_IO.z1) / 2, 0.01));
  g.add(caja(0.62, 0.05, ESCUDO_IO.z1 - ESCUDO_IO.z0, escudo, X + 0.34, ESCUDO_IO.y1 - 0.05, (ESCUDO_IO.z0 + ESCUDO_IO.z1) / 2, 0.01));
  const cara = (b: number, y0: number, ancho: number, alto: number, mat: THREE.Material, dx: number) =>
    g.add(caja(0.05, alto, ancho, mat, X - dx, y0, qz(b), 0.015));
  const metal = k.acero;
  const azul = new THREE.MeshStandardMaterial({ color: 0x2563c9, roughness: 0.5 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.5 });
  const usbA = (b: number, y0: number, lengua: THREE.Material) => {
    cara(b, y0, 1.35, 0.62, metal, 0.03);
    cara(b, y0 + 0.07, 1.2, 0.48, k.hueco, 0.06);
    cara(b, y0 + 0.3, 1.1, 0.17, lengua, 0.08);
  };
  const usbC = (b: number, y0: number) => {
    cara(b, y0, 0.92, 0.34, metal, 0.03);
    cara(b, y0 + 0.05, 0.8, 0.24, k.hueco, 0.06);
    cara(b, y0 + 0.13, 0.6, 0.07, k.carcasa, 0.08);
  };
  const dp = (b: number, y0: number) => {
    cara(b, y0, 1.7, 0.56, metal, 0.03);
    cara(b, y0 + 0.06, 1.56, 0.44, k.hueco, 0.06);
    cara(b, y0 + 0.2, 1.3, 0.14, k.carcasa, 0.08);
  };
  const hdmi = (b: number, y0: number) => {
    cara(b, y0, 1.58, 0.6, metal, 0.03);
    cara(b, y0 + 0.07, 1.44, 0.46, k.hueco, 0.06);
    cara(b, y0 + 0.22, 1.1, 0.14, k.carcasa, 0.08);
  };
  // HDMI_DP1 y DP2 (con el botón de BIOS FlashBack encima)
  dp(2.21, 0.3);
  hdmi(2.21, 1.3);
  dp(4.66, 0.3);
  cara(4.66, 1.35, 0.55, 0.55, k.carcasa, 0.03);
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20), k.gris);
  boton.rotation.z = Math.PI / 2;
  boton.position.set(X - 0.09, 1.625, qz(4.66));
  g.add(boton);
  cara(4.66, 2.12, 0.14, 0.1, new THREE.MeshStandardMaterial({ color: 0x3a2a12, roughness: 0.4 }), 0.04);
  // USB: 10 Gb/s (rojos) con un tipo C encima, 5 Gb/s (azules), y la red con dos USB de 10 Gb/s debajo
  usbA(6.76, 0.2, rojo);
  usbA(6.76, 0.95, rojo);
  usbC(6.76, 1.8);
  usbA(8.88, 0.2, azul);
  usbA(8.88, 0.95, azul);
  usbA(10.98, 0.2, rojo);
  usbA(10.98, 0.95, rojo);
  cara(10.98, 1.72, 1.62, 1.36, metal, 0.03);
  cara(10.98, 1.86, 1.22, 0.86, k.hueco, 0.06);
  cara(10.98, 1.8, 0.5, 0.2, k.hueco, 0.06);
  for (const [db, col] of [[-0.6, 0x3d6b2a], [0.6, 0x6b4d1a]] as [number, number][]) {
    cara(10.98 + db, 2.86, 0.26, 0.14, new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }), 0.05);
  }
  // Conector de la antena Wi-Fi
  cara(12.59, 1.0, 0.92, 0.5, metal, 0.03);
  cara(12.59, 1.08, 0.72, 0.34, k.hueco, 0.06);
  cara(12.59 - 0.18, 1.2, 0.08, 0.1, k.dorado, 0.08);
  cara(12.59 + 0.18, 1.2, 0.08, 0.1, k.dorado, 0.08);
  // Audio: tres jacks (entrada de línea, salida y micrófono)
  cara(14.12, 0.15, 1.32, 2.95, k.carcasa, 0.03);
  for (const [y, col] of [[2.6, 0x7fb6e0], [1.62, 0x8fcf4a], [0.65, 0xe58fb4]] as [number, number][]) {
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 28), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
    aro.rotation.y = -Math.PI / 2;
    aro.position.set(X - 0.065, y, qz(14.12));
    g.add(aro);
    const hoyo = new THREE.Mesh(new THREE.CircleGeometry(0.24, 28), k.hueco);
    hoyo.rotation.y = -Math.PI / 2;
    hoyo.position.set(X - 0.06, y, qz(14.12));
    g.add(hoyo);
  }
}

/** Disipador de los VRM unido a la cubierta de los puertos: cubierta alta junto al panel, tapa plana y aletas. */
function disipadorVrm(g: THREE.Group, k: Mats) {
  const tapaMat = (w: number, d: number, dibujo?: (c: CanvasRenderingContext2D, p: (cm: number) => number) => void) =>
    new THREE.MeshStandardMaterial({ map: texturaChapa(w, d, dibujo), roughness: 0.4, metalness: 0.85 });
  // Cubierta de los puertos (sobre los conectores, desde el escudo)
  const cubierta: [number, number, number, number] = [-0.68, -0.32, 1.33, 15.38];
  g.add(cajaPlano(cubierta[0], cubierta[1], cubierta[2], cubierta[3], 3.62, k.plata, 0, 0.22));
  const wc = cubierta[2] - cubierta[0];
  const dc = cubierta[3] - cubierta[1];
  g.add(tapa(wc - 0.36, dc - 0.36, tapaMat(wc, dc, (c, p) => {
    c.strokeStyle = 'rgba(70,74,80,0.85)';
    c.lineWidth = p(0.03);
    c.beginPath();
    c.moveTo(p(0.35), p(0.6));
    c.lineTo(p(0.35), p(dc - 0.6));
    c.stroke();
  }), qx((cubierta[0] + cubierta[2]) / 2), 3.623, qz((cubierta[1] + cubierta[3]) / 2)));
  // Tornillo de la cubierta, abajo
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 18), k.acero);
  t.position.set(qx(0.96), 3.66, qz(15.0));
  g.add(t);
  // Cuerpo del disipador con su tapa plana dibujada
  const [a0, b0, a1, b1] = [1.33, 1.66, 5.62, 12.86];
  g.add(cajaPlano(a0, b0, a1, b1, 3.38, k.plata, 0, 0.16));
  const w = a1 - a0;
  const d = b1 - b0;
  g.add(tapa(w - 0.26, d - 0.26, tapaMat(w, d, (c, p) => {
    c.strokeStyle = 'rgba(64,68,74,0.9)';
    c.fillStyle = 'rgba(64,68,74,0.9)';
    c.lineWidth = p(0.035);
    c.lineCap = 'round';
    // Línea vertical con un deslizador redondeado, otra que baja por el lado y tres triangulitos
    c.beginPath();
    c.moveTo(p(2.85), p(4.1));
    c.lineTo(p(2.85), p(9.6));
    c.stroke();
    c.beginPath();
    c.roundRect(p(2.62), p(8.6), p(0.46), p(1.0), p(0.23));
    c.fill();
    c.beginPath();
    c.moveTo(p(0.9), p(0.7));
    c.lineTo(p(0.9), p(2.0));
    c.lineTo(p(1.4), p(2.5));
    c.lineTo(p(1.4), p(10.4));
    c.stroke();
    c.beginPath();
    c.roundRect(p(1.18), p(5.0), p(0.44), p(1.1), p(0.22));
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const y = p(4.2 + i * 0.32);
      c.beginPath();
      c.moveTo(p(2.3), y);
      c.lineTo(p(2.55), y);
      c.lineTo(p(2.425), y + p(0.2));
      c.closePath();
      if (i === 1) c.fill();
      else c.stroke();
    }
  }), qx((a0 + a1) / 2), 3.383, qz((b0 + b1) / 2)));
  // Aletas a lo largo de z, del lado del socket
  const [f0, f1] = [5.62, 7.73];
  g.add(cajaPlano(f0, b0, f1, b1, 0.7, k.plata, 0, 0.05));
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = f0 + 0.12 + i * ((f1 - f0 - 0.24) / (n - 1));
    g.add(cajaPlano(a - 0.07, b0, a + 0.07, b1, 3.12, k.plata, 0, 0.05));
  }
}

/** Socket AM5 con su marco, tornillos, placa de carga y palanca. */
function socketAm5(g: THREE.Group, k: Mats): { placaCarga: THREE.Group; palanca: THREE.Group } {
  const s = new THREE.Group();
  s.position.set(SOCKET.x, 0, SOCKET.z);
  s.add(caja(4.6, 0.28, 4.6, k.negro, 0, 0, 0, 0.04));
  const pines = new THREE.Mesh(new THREE.PlaneGeometry(SOCKET.pines, SOCKET.pines), new THREE.MeshStandardMaterial({ map: texturaPines(), metalness: 0.7, roughness: 0.35 }));
  pines.rotation.x = -Math.PI / 2;
  pines.position.y = 0.285;
  pines.receiveShadow = true;
  s.add(pines);
  // Marco de carga (acero estampado) con patas en las esquinas
  s.add(en(marco(SOCKET.marcoX, SOCKET.marcoZ, 4.48, 4.56, 0.1, k.acero, -0.05), 0, 0.28, 0));
  for (const [dx, dz] of [[-2.19, -3.0], [2.19, -3.0], [-2.19, 3.05], [2.19, 3.05]] as [number, number][]) {
    s.add(caja(0.7, 0.28, 0.7, k.acero, dx, 0, dz, 0.05));
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 20), k.acero);
    t.position.set(dx, 0.44, dz);
    s.add(t);
    s.add(caja(0.3, 0.02, 0.06, k.oscuro, dx, 0.5, dz, 0));
    s.add(caja(0.06, 0.02, 0.3, k.oscuro, dx, 0.5, dz, 0));
  }
  // Triángulo dorado de la esquina (−x, +z) en el marco
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0.55, 0);
  tri.lineTo(0, -0.55);
  tri.closePath();
  const triangulo = new THREE.Mesh(new THREE.ShapeGeometry(tri), k.dorado);
  triangulo.rotation.x = -Math.PI / 2;
  triangulo.position.set(-2.2, 0.395, 2.5);
  s.add(triangulo);
  g.add(s);

  // Placa de carga: bisagra arriba (−z), se abre girando hacia atrás
  const placaCarga = new THREE.Group();
  placaCarga.position.set(SOCKET.x, 0.39, SOCKET.z - 2.4);
  const pc = marco(4.55, 4.75, 3.35, 3.45, 0.07, k.acero);
  pc.position.z = 4.75 / 2;
  placaCarga.add(pc);
  placaCarga.add(caja(1.3, 0.07, 0.6, k.acero, 0, 0, 4.95, 0.03));
  placaCarga.add(caja(4.0, 0.12, 0.2, k.acero, 0, 0, 0.1, 0.03));
  g.add(placaCarga);

  // Palanca: alambre por el lado derecho, bisagra abajo y gancho hacia afuera en la punta
  const palanca = new THREE.Group();
  palanca.position.set(PALANCA.x, 0.42, PALANCA.zBisagra);
  const L = PALANCA.largo;
  const camino = new THREE.CurvePath<THREE.Vector3>();
  camino.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -L + 0.5)));
  camino.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, -L + 0.5), new THREE.Vector3(0, 0, -L), new THREE.Vector3(0.45, 0.05, -L)));
  camino.add(new THREE.LineCurve3(new THREE.Vector3(0.45, 0.05, -L), new THREE.Vector3(0.95, 0.2, -L)));
  palanca.add(malla(new THREE.TubeGeometry(camino, 40, 0.075, 8, false), k.acero));
  // Leva de la bisagra (aprieta la lengüeta de la placa de carga)
  const leva = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 12), k.acero);
  leva.rotation.z = Math.PI / 2;
  leva.position.set(-0.8, 0, 0);
  palanca.add(leva);
  g.add(palanca);
  return { placaCarga, palanca };
}

function en<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/** Disipador de la M.2_1: placa de aluminio con la esquina recortada, almohadilla, film y dos tornillos. */
function disipadorDeM2(k: Mats): THREE.Group {
  const grupo = new THREE.Group();
  const L = DISIPADOR_M2.largo;
  const W = DISIPADOR_M2.ancho;
  const grosor = 0.42;
  const s = new THREE.Shape();
  const ch = 0.55;
  s.moveTo(-L / 2, -W / 2);
  s.lineTo(L / 2, -W / 2);
  s.lineTo(L / 2, W / 2 - ch);
  s.lineTo(L / 2 - ch, W / 2);
  s.lineTo(-L / 2, W / 2);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: grosor - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, DISIPADOR_M2.alto - 0.02, 0);
  grupo.add(malla(geo, k.plata));
  const dibujo = texturaChapa(L, W, (c, p) => {
    c.fillStyle = 'rgba(58,62,68,0.92)';
    c.strokeStyle = 'rgba(58,62,68,0.92)';
    c.font = `600 ${Math.round(p(0.42))}px "Bahnschrift", "Segoe UI", Arial, sans-serif`;
    c.textBaseline = 'middle';
    c.fillText('M.2', p(0.9), p(0.62));
    c.lineWidth = p(0.03);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p(0.9), p(1.05));
    c.lineTo(p(2.6), p(1.05));
    c.quadraticCurveTo(p(2.85), p(1.05), p(2.85), p(1.3));
    c.lineTo(p(2.85), p(1.45));
    c.quadraticCurveTo(p(2.85), p(1.7), p(3.1), p(1.7));
    c.lineTo(p(5.6), p(1.7));
    c.moveTo(p(4.1), p(0.55));
    c.lineTo(p(8.9), p(0.55));
    c.quadraticCurveTo(p(9.2), p(0.55), p(9.2), p(0.85));
    c.lineTo(p(9.2), p(1.4));
    c.stroke();
    c.beginPath();
    c.roundRect(p(4.05), p(1.58), p(0.55), p(0.24), p(0.12));
    c.fill();
  });
  // El dibujo va en una forma igual a la de la placa pero reflejada en y: al acostarla (giro −90° en x), y pasa a −z,
  // y así la esquina recortada queda abajo a la derecha, como en la placa extruida
  const sd = new THREE.Shape();
  sd.moveTo(-L / 2, W / 2);
  sd.lineTo(L / 2, W / 2);
  sd.lineTo(L / 2, -W / 2 + ch);
  sd.lineTo(L / 2 - ch, -W / 2);
  sd.lineTo(-L / 2, -W / 2);
  sd.closePath();
  const decal = new THREE.Mesh(new THREE.ShapeGeometry(sd), new THREE.MeshStandardMaterial({ map: dibujo, roughness: 0.4, metalness: 0.85 }));
  // UV de la forma en cm: se pasan a 0..1 sobre el rectángulo del disipador (v = 1 arriba, en −z)
  const uv = decal.geometry.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + L / 2) / L, (uv.getY(i) + W / 2) / W);
  decal.rotation.x = -Math.PI / 2;
  decal.position.y = DISIPADOR_M2.alto + 0.004;
  grupo.add(decal);
  // Tornillos en los dos extremos
  for (const dx of [-4.2, 4.7]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 18), k.acero);
    t.position.set(dx, DISIPADOR_M2.alto + 0.06, 0.09);
    grupo.add(t);
    grupo.add(caja(0.28, 0.02, 0.05, k.oscuro, dx, DISIPADOR_M2.alto + 0.12, 0.09, 0));
    grupo.add(caja(0.05, 0.02, 0.28, k.oscuro, dx, DISIPADOR_M2.alto + 0.12, 0.09, 0));
  }
  // Almohadilla térmica y su plástico protector (sobre el SSD)
  grupo.add(caja(7.8, 0.15, 2.05, new THREE.MeshStandardMaterial({ color: 0xc7cacf, roughness: 0.9 }), -0.31, DISIPADOR_M2.alto - 0.6, 0.11, 0.03));
  const film = caja(7.95, 0.02, 2.15, new THREE.MeshStandardMaterial({ color: 0x6fb2e8, roughness: 0.3, transparent: true, opacity: 0.85 }), -0.31, DISIPADOR_M2.alto - 0.63, 0.11, 0.01);
  film.name = 'film';
  grupo.add(film);
  return grupo;
}

/** Disipador del chipset: marco gris oscuro con una tapa de aluminio cepillado y un dibujo de líneas. */
function disipadorChipset(g: THREE.Group, k: Mats) {
  const [a0, b0, a1, b1] = [17.38, 15.96, 22.18, 19.46];
  g.add(cajaPlano(a0, b0, a1, b1, 0.78, k.oscuro, 0, 0.12));
  const w = a1 - a0 - 0.9;
  const d = b1 - b0;
  g.add(cajaPlano(a0 + 0.45, b0, a1 - 0.45, b1, 0.98, k.plata, 0, 0.08));
  // Estrías verticales en las bandas oscuras de los lados
  for (const a of [a0 + 0.1, a0 + 0.25, a1 - 0.25, a1 - 0.1]) g.add(cajaPlano(a - 0.04, b0 + 0.1, a + 0.04, b1 - 0.1, 0.83, k.oscuro, 0, 0.02));
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.4,
    metalness: 0.85,
    map: texturaChapa(w, d, (c, p) => {
      c.strokeStyle = 'rgba(60,64,70,0.9)';
      c.lineWidth = p(0.03);
      c.setLineDash([p(0.12), p(0.1)]);
      c.beginPath();
      c.moveTo(p(0.5), p(0.45));
      c.lineTo(p(2.6), p(0.45));
      c.lineTo(p(3.1), p(0.95));
      c.lineTo(p(3.1), p(2.9));
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(p(2.1), p(2.95), p(0.13), 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(p(2.1), p(2.82));
      c.lineTo(p(2.1), p(1.7));
      c.lineTo(p(2.6), p(1.2));
      c.stroke();
    }),
  });
  g.add(tapa(w - 0.1, d - 0.1, mat, qx((a0 + a1) / 2), 0.984, qz((b0 + b1) / 2)));
  // Hueco redondo abajo a la izquierda (como en la placa)
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), k.hueco);
  hueco.rotation.x = -Math.PI / 2;
  hueco.position.set(qx(a0 + 0.85), 0.99, qz(b1 - 0.5));
  g.add(hueco);
}

// --- La placa ---------------------------------------------------------------------------------------------------------

export function crearPlaca(m: Materiales): PlacaModelo {
  const g = new THREE.Group();
  const k = crearMats(m);
  const l = new Lotes();
  l.definir('pin', new THREE.BoxGeometry(0.064, 0.6, 0.064).translate(0, 0.3, 0), k.dorado, false);
  l.definir('cavidad', new THREE.BoxGeometry(0.3, 0.02, 0.3), k.hueco, false);
  const lata = new THREE.CylinderGeometry(0.27, 0.27, 0.78, 20, 1, true).translate(0, 0.47, 0);
  l.definir('condensador', lata, new THREE.MeshStandardMaterial({ color: 0xc3c7cb, roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide }));
  l.definir('tapaCondensador', new THREE.CircleGeometry(0.27, 20).rotateX(-Math.PI / 2).translate(0, 0.861, 0), new THREE.MeshStandardMaterial({ map: texturaTapaCondensador(), roughness: 0.35, metalness: 0.7 }), false);
  l.definir('baseCondensador', new THREE.BoxGeometry(0.6, 0.08, 0.6).translate(0, 0.04, 0), k.negro);
  l.definir('chicoA', new THREE.BoxGeometry(0.1, 0.05, 0.05).translate(0, 0.025, 0), new THREE.MeshStandardMaterial({ color: 0x8a7457, roughness: 0.6 }), false);
  l.definir('chicoB', new THREE.BoxGeometry(0.1, 0.035, 0.05).translate(0, 0.018, 0), new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.5 }), false);

  // PCB
  const chicos = sembrarChicos();
  const tex = texturaPcb(chicos);
  // La máscara no es metal; el reflejo del entorno a medio brillo la volvía gris oscuro vista de lado (en las fotos
  // es negra), así que refleja menos el entorno
  const pcb = malla(new RoundedBoxGeometry(PLACA_CM, GROSOR_PCB, PLACA_CM, 2, 0.05),
    new THREE.MeshStandardMaterial({ map: tex.mapa, roughnessMap: tex.rugosidad, roughness: 1, metalness: 0, envMapIntensity: 0.5 }));
  pcb.position.y = -GROSOR_PCB / 2;
  g.add(pcb);
  for (const c of chicos) l.poner(c.tipo === 0 ? 'chicoA' : 'chicoB', qx(c.a), 0, qz(c.b), c.giro ? Math.PI / 2 : 0);
  // Agujeros de montaje: aro estañado (en la textura) y el hueco oscuro
  const hoyo = new THREE.CircleGeometry(0.2, 20);
  hoyo.rotateX(-Math.PI / 2);
  for (const [x, z] of AGUJEROS) g.add(en(malla(hoyo, k.hueco, false), x, 0.002, z));

  // Panel trasero, cubierta y disipador de los VRM
  panelTrasero(g, k);
  disipadorVrm(g, k);

  // Condensadores sólidos junto al socket (dos columnas) y arriba, y las dos bobinas de arriba
  const condensadores: [number, number][] = [
    ...[3.55, 4.52, 5.42, 6.28, 7.16, 8.05, 8.91, 9.76, 10.63].map((b): [number, number] => [8.98, b]),
    ...[5.42, 6.28, 7.16, 8.05, 10.63].map((b): [number, number] => [8.21, b]),
    [7.39, 0.77], [9.55, 2.17], [12.08, 2.17], [14.68, 2.17], [4.23, 17.38], [4.78, 17.38],
  ];
  for (const [a, b] of condensadores) {
    for (const t of ['condensador', 'tapaCondensador', 'baseCondensador']) l.poner(t, qx(a), 0, qz(b));
  }
  const bobina = new THREE.MeshStandardMaterial({ color: 0x75787d, roughness: 0.45, metalness: 0.55 });
  for (const a of [9.25, 11.78]) {
    g.add(cajaPlano(a - 0.49, 0.91, a + 0.49, 1.81, 0.56, bobina, 0, 0.05));
    g.add(cajaPlano(a - 0.34, 1.0, a + 0.34, 1.72, 0.58, new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.5, metalness: 0.5 }), 0, 0.03));
  }
  // Chips: controlador de los VRM arriba, Super I/O, códec de audio y otros chicos
  g.add(cajaPlano(13.0, 0.85, 13.9, 1.75, 0.1, k.chip, 0, 0.01));
  for (const b of [1.05, 1.7]) g.add(cajaPlano(10.3, b - 0.25, 10.85, b + 0.25, 0.09, k.chip, 0, 0.01));
  g.add(cajaPlano(13.82, 16.98, 14.83, 18.21, 0.14, k.chip, 0, 0.01));
  for (let i = 0; i < 12; i++) {
    const t = 13.9 + i * 0.075;
    g.add(cajaPlano(t, 16.86, t + 0.035, 16.98, 0.04, k.acero, 0, 0));
    g.add(cajaPlano(t, 18.21, t + 0.035, 18.33, 0.04, k.acero, 0, 0));
  }
  g.add(cajaPlano(1.07, 22.45, 1.72, 23.2, 0.09, k.chip, 0, 0.01));
  g.add(cajaPlano(9.5, 12.8, 10.1, 13.35, 0.12, k.chip, 0, 0.01));
  g.add(cajaPlano(21.2, 14.8, 21.95, 15.55, 0.1, k.chip, 0, 0.01));
  // Cristal del reloj y condensadores de audio dorados
  g.add(cajaPlano(7.5, 21.15, 8.05, 21.7, 0.12, k.acero, 0, 0.1));
  const oro = new THREE.MeshStandardMaterial({ color: 0xc89b3c, roughness: 0.35, metalness: 0.75 });
  for (const [a, b] of [[2.81, 22.45], [2.92, 23.01], [2.38, 23.06]] as [number, number][]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 20), oro);
    c.position.set(qx(a), 0.36, qz(b));
    c.castShadow = true;
    g.add(c);
  }

  // Batería CR2032 en su porta
  g.add(cajaPlano(1.6, 18.12, 3.76, 20.47, 0.16, k.negro, 0, 0.08));
  const pila = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 0.32, 40), new THREE.MeshStandardMaterial({ color: 0xd2d5d8, roughness: 0.25, metalness: 0.9 }));
  pila.position.set(qx(2.68), 0.32, qz(19.2));
  pila.castShadow = true;
  g.add(pila);
  g.add(cajaPlano(2.45, 17.98, 2.91, 18.4, 0.5, k.acero, 0.08, 0.03));

  // Conectores de energía: CPU_12V_2 (4 pines), CPU_12V_1 (8) y ATX de 24, con su traba
  conectorEnergia(g, l, k, 3.9, 0.19, 4.9, 1.18, 2, 2, [4.22, 0.01, 4.58, 0.2]);
  conectorEnergia(g, l, k, 5.01, 0.18, 6.84, 1.18, 2, 4, [5.8, 0.0, 6.57, 0.2]);
  conectorEnergia(g, l, k, 23.24, 5.47, 24.2, 10.71, 2, 12, [24.2, 7.95, 24.33, 8.66]);

  // Cabezales de ventilador
  cabezalVentilador(g, l, k, 15.21, 0.55, false, -1);
  cabezalVentilador(g, l, k, 17.81, 0.32, false, -1);
  cabezalVentilador(g, l, k, 17.81, 1.1, false, -1);
  cabezalVentilador(g, l, k, 10.99, 23.9, false, 1);
  cabezalVentilador(g, l, k, 12.22, 23.9, false, 1);
  cabezalVentilador(g, l, k, 2.9, 14.78, true, -1);

  // USB 3 (19 pines, en caja) y USB tipo C internos, al borde derecho
  const [u0, v0, u1, v1] = [23.3, 10.98, 24.14, 13.33];
  g.add(cajaPlano(u0, v0, u1, v1, 0.12, k.negro, 0, 0.02));
  for (const [a, b, c, d] of [[u0, v0, u1, v0 + 0.08], [u0, v1 - 0.08, u1, v1], [u0, v0, u0 + 0.08, v1], [u1 - 0.08, v0, u1, (v0 + v1) / 2 - 0.25], [u1 - 0.08, (v0 + v1) / 2 + 0.25, u1, v1]] as Huella[]) {
    g.add(cajaPlano(a, b, c, d, 0.9, k.negro, 0, 0.01));
  }
  for (let i = 0; i < 20; i++) {
    if (i === 19) continue;
    l.poner('pin', qx(23.72 + (i % 2 ? 0.1 : -0.1)), 0.12, qz(v0 + 0.25 + Math.floor(i / 2) * 0.2));
  }
  g.add(cajaPlano(23.38, 13.58, 23.95, 15.0, 0.15, k.negro, 0, 0.02));
  g.add(cajaPlano(23.43, 13.68, 23.9, 14.9, 0.62, k.acero, 0.15, 0.08));
  g.add(cajaPlano(23.56, 13.84, 23.77, 14.74, 0.02, k.hueco, 0.77, 0));

  // Cabezales de pines del borde de abajo y de arriba a la derecha
  cabezal(g, l, k, 23.49, 23.8, 2, 5, false, [9]);
  cabezal(g, l, k, 13.7, 23.9, 2, 5, false, [9]);
  cabezal(g, l, k, 15.3, 23.9, 2, 5, false, [9]);
  cabezal(g, l, k, 7.16, 23.9, 2, 5, false, [9]);
  cabezal(g, l, k, 2.41, 23.94, 2, 5, false, [7]);
  cabezal(g, l, k, 5.5, 23.92, 1, 4, false, [2]);
  cabezal(g, l, k, 4.12, 23.92, 1, 4);
  cabezal(g, l, k, 8.45, 23.92, 1, 2);
  cabezal(g, l, k, 9.15, 23.92, 1, 2);
  cabezal(g, l, k, 24.0, 1.6, 1, 4, true, [2]);
  cabezal(g, l, k, 24.0, 3.66, 1, 4, true, [2]);
  cabezal(g, l, k, 8.5, 10.6, 2, 7, true, [13]);

  // SATA en ángulo recto, abiertos hacia el borde de abajo
  for (const a of [16.955, 18.625, 20.295, 21.965]) {
    g.add(cajaPlano(a - 0.79, 23.74, a + 0.79, 24.4, 0.62, k.negro, 0, 0.04));
    const z = qz(24.4) + 0.012;
    g.add(caja(1.22, 0.16, 0.02, k.hueco, qx(a) - 0.08, 0.28, z, 0));
    g.add(caja(0.16, 0.36, 0.02, k.hueco, qx(a) + 0.6, 0.12, z, 0));
    g.add(caja(1.02, 0.06, 0.03, k.carcasa, qx(a) - 0.12, 0.33, z, 0));
  }

  // Ranuras PCIe
  ranuraPcie(g, k, PCIE.zs.PCIE_SUP!, true);
  ranuraPcie(g, k, PCIE.zs.PCIE_INF!, false);

  // Ranuras M.2: conector a la derecha y separador del tornillo a 80 mm
  const separador = new THREE.CylinderGeometry(0.2, 0.22, 0.25, 6);
  separador.translate(0, 0.125, 0);
  for (const [id, z] of Object.entries(M2.zs)) {
    const x = M2.conector[id]!;
    g.add(caja(0.72, 0.55, 2.15, k.negro, x + 0.36, 0, z, 0.03));
    g.add(caja(0.02, 0.12, 1.85, k.hueco, x - 0.005, 0.24, z, 0));
    g.add(en(malla(separador, k.acero), x - 7.57, 0, z));
  }

  // Ranuras DIMM: A1 y B1 negras, A2 y B2 grises (las recomendadas), con sus pestillos
  const pestillos: Record<string, [THREE.Object3D, THREE.Object3D]> = {};
  RANURAS_DIMM.forEach((r, i) => {
    const x = DIMM.xs[i]!;
    const mat = i % 2 ? k.gris : k.negro;
    g.add(caja(DIMM.ancho, 0.85, DIMM.largo, mat, x, 0, DIMM.zCentro, 0.03));
    g.add(caja(0.17, 0.02, DIMM.largo - 0.5, k.hueco, x, 0.845, DIMM.zCentro, 0));
    g.add(caja(0.18, 0.03, 0.12, mat, x, 0.83, DIMM.zCentro + 0.9, 0));
    const par: THREE.Object3D[] = [];
    for (const lado of [-1, 1]) {
      const bis = new THREE.Group();
      bis.position.set(x, 0.3, DIMM.zCentro + lado * (DIMM.largo / 2 + 0.05));
      bis.add(caja(DIMM.ancho + 0.08, 1.12, 0.5, mat, 0, -0.3, lado * 0.25, 0.05));
      bis.userData.lado = lado;
      g.add(bis);
      par.push(bis);
    }
    pestillos[r] = [par[0]!, par[1]!];
  });

  // Socket, placa de carga y palanca
  const { placaCarga, palanca } = socketAm5(g, k);

  // Soportes del disipador: los de plástico de AMD vienen puestos arriba y abajo del socket. Los del Freezer 36 son
  // dos pletinas metálicas que van de arriba abajo, sobre separadores en los agujeros de AM5; la barra del disipador
  // las cruza y se atornilla a ellas (sus tornillos están a ±31,75 mm del centro).
  const soportesPlastico = new THREE.Group();
  const soportesFreezer = new THREE.Group();
  for (const z of [SOPORTES.zArriba, SOPORTES.zAbajo]) {
    const hacia = z < SOCKET.z ? 1 : -1;
    soportesPlastico.add(caja(SOPORTES.ancho, 0.62, 0.86, k.negro, SOCKET.x, 0, z, 0.12));
    soportesPlastico.add(caja(2.6, 0.95, 0.42, k.negro, SOCKET.x, 0, z + hacia * 0.2, 0.08));
    soportesPlastico.add(caja(2.2, 0.22, 0.3, k.negro, SOCKET.x, 0.95, z + hacia * 0.32, 0.05));
    for (const lado of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 20), k.acero);
      t.position.set(SOCKET.x + lado * 2.7, 0.69, z);
      soportesPlastico.add(t);
      soportesPlastico.add(caja(0.34, 0.02, 0.07, k.oscuro, SOCKET.x + lado * 2.7, 0.76, z, 0));
      soportesPlastico.add(caja(0.07, 0.02, 0.34, k.oscuro, SOCKET.x + lado * 2.7, 0.76, z, 0));
      soportesFreezer.add(caja(0.5, 1.55, 0.5, m.metalOscuro, SOCKET.x + lado * (FREEZER_TORNILLOS_X - 0.25), 0, z, 0.1));
    }
  }
  for (const lado of [-1, 1]) {
    soportesFreezer.add(caja(1.1, 0.35, SOPORTES.zAbajo - SOPORTES.zArriba + 1.2, m.metal, SOCKET.x + lado * FREEZER_TORNILLOS_X, 1.55, SOCKET.z, 0.08));
  }
  g.add(soportesPlastico, soportesFreezer);

  // Disipadores del chipset y de la M.2_1
  disipadorChipset(g, k);
  const disipadorM2 = disipadorDeM2(k);
  disipadorM2.position.set(DISIPADOR_M2.x, 0, DISIPADOR_M2.z);
  g.add(disipadorM2);

  l.armar(g);

  const conectores: Record<string, THREE.Vector3> = {
    CPU_FAN: new THREE.Vector3(CONECTORES.CPU_FAN[0], 0.8, CONECTORES.CPU_FAN[1]),
    CHA_FAN: new THREE.Vector3(CONECTORES.CHA_FAN[0], 0.8, CONECTORES.CHA_FAN[1]),
  };
  return { grupo: g, palanca, placaCarga, soportesPlastico, soportesFreezer, disipadorM2, pestillos, conectores };
}
