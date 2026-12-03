// Fuente Corsair CX650 (2023, no modular) hecha en código. Medidas del fabricante: 150 × 86 × 125 mm, ventilador de
// 120 mm. Lo demás se midió en las fotos de producto de Corsair, usadas solo como referencia: el panel de atrás (panal
// de agujeros, interruptor y entrada C14), la rejilla del ventilador, los rebordes de la carcasa y la calcomanía de los
// costados. La marca va solo como texto en la calcomanía, sin el logo de las velas ni los sellos de certificación. La
// pintura con grano (mapasGrano) y el ventilador que brilla detrás de la rejilla vienen de la versión del PR #1.
//
// Ejes: x de atrás (0, el enchufe) hacia adelante (12,5, la salida de cables), y hacia arriba con el ventilador abajo
// (y = 0), z a lo ancho con +z hacia el vidrio. Así la pone mundo.ts en la cubierta del chasis.
//
// Las fotos muestran la fuente con el ventilador arriba; puesta con el ventilador abajo, es la misma girada media vuelta
// sobre x. Por eso el panel de atrás se dibuja como en la foto y se gira 180°, y en los costados los rebordes que en la
// foto están junto al ventilador quedan abajo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano, repetida } from './acabados';
import { aspasEnCirculo, geometriaAspa } from './aspas';
import { FUENTE } from './medidas';
import type { Materiales } from './modelos';
import { lienzo, textura } from './texturas';

const L = FUENTE.largo;
const H = FUENTE.alto;
const W = FUENTE.ancho;
const R = 0.12;
const PX = 80;
const NEGRO = '#18181a';

/** Medidas de la foto del panel de atrás (en mm, ventilador arriba, visto desde atrás). */
const ATRAS = {
  panal: { u0: 8, u1: 88, d0: 28.6, d1: 79.3, ancho: 4.2, paso: 5.0 },
  interruptor: { u0: 95, u1: 109.4, d0: 32.3, d1: 52.9 },
  entrada: { u0: 110.9, u1: 141.7, d0: 31.4, d1: 55.2, hueco: [25, 17] as const },
  placa: { u0: 25, u1: 125, d0: 9.5, d1: 25.7 },
  tornillos: [[5.9, 5.1], [143.9, 5.1], [6.6, 70], [119.7, 79]] as const,
};
/** De la foto del panel de atrás al modelo: z = (75 − u) / 10, y = d / 10. */
const zAtras = (u: number) => (75 - u) / 10;
const yAtras = (d: number) => d / 10;

// --- Texturas -------------------------------------------------------------------------------------------------------

/** Un lienzo de `ancho` × `alto` cm con la escala p (cm → px). */
function cara(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D, (cm: number) => number] {
  const [c, g] = lienzo(Math.round(ancho * PX), Math.round(alto * PX));
  return [c, g, (cm: number) => cm * PX];
}

/** Hexágono con vértice arriba, de `ancho` entre caras planas. */
function hexagono(g: CanvasRenderingContext2D, x: number, y: number, ancho: number) {
  const r = ancho / Math.sqrt(3);
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 3;
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
}

/**
 * Panel de atrás: color y máscara de agujeros (blanco = chapa, negro = agujero). Se dibuja en mm como en la foto
 * (ventilador arriba) y se gira 180°: con el UV de la cara −x, el lienzo queda visto desde atrás con +z a la derecha.
 */
function texturasAtras(): { mapa: THREE.CanvasTexture; alfa: THREE.CanvasTexture } {
  const [c, g, p] = cara(W, H);
  const [ca, ga] = cara(W, H);
  const mm = (v: number) => p(v / 10);
  for (const [ctx, fondo] of [[g, NEGRO], [ga, '#ffffff']] as const) {
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.translate(c.width, c.height);
    ctx.rotate(Math.PI);
  }
  // Reborde de la tapa (trapecio en el borde del ventilador) y la placa en relieve
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = mm(0.5);
  g.beginPath();
  g.moveTo(mm(21), mm(0.6));
  g.lineTo(mm(25), mm(4.4));
  g.lineTo(mm(125), mm(4.4));
  g.lineTo(mm(129), mm(0.6));
  g.stroke();
  const pl = ATRAS.placa;
  g.fillStyle = '#1d1d20';
  g.beginPath();
  g.roundRect(mm(pl.u0), mm(pl.d0), mm(pl.u1 - pl.u0), mm(pl.d1 - pl.d0), mm(2));
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.1)';
  g.lineWidth = mm(0.4);
  g.stroke();
  // Agujeros de los tornillos ATX
  for (const [u, d] of ATRAS.tornillos) {
    g.fillStyle = '#0a0a0b';
    g.beginPath();
    g.arc(mm(u), mm(d), mm(2.1), 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = mm(0.5);
    g.stroke();
    ga.fillStyle = '#000';
    ga.beginPath();
    ga.arc(mm(u), mm(d), mm(1.6), 0, Math.PI * 2);
    ga.fill();
  }
  // Panal de agujeros hexagonales (vértice arriba), con las filas impares corridas medio paso
  const h = ATRAS.panal;
  const pasoV = (h.paso * Math.sqrt(3)) / 2;
  g.fillStyle = '#050505';
  ga.fillStyle = '#000';
  for (let fila = 0, d = h.d0 + 2.6; d <= h.d1 - 2.4; fila++, d += pasoV) {
    for (let u = h.u0 + 2.5 + (fila % 2) * (h.paso / 2); u <= h.u1 - 2.1; u += h.paso) {
      hexagono(g, mm(u), mm(d), mm(h.ancho));
      hexagono(ga, mm(u), mm(d), mm(h.ancho));
    }
  }
  // Hueco de la entrada C14 (adentro va la caja del conector)
  const e = ATRAS.entrada;
  const [hu, hd] = e.hueco;
  const cu = (e.u0 + e.u1) / 2;
  const cd = (e.d0 + e.d1) / 2;
  ga.fillRect(mm(cu - hu / 2), mm(cd - hd / 2), mm(hu), mm(hd));
  return { mapa: textura(c), alfa: textura(ca) };
}

/** Rebordes de un costado (12,5 × 8,6 cm, ventilador abajo): las ranuras junto al ventilador y el escalón de arriba. */
function texturaCostado(): THREE.CanvasTexture {
  const [c, g, p] = cara(L, H);
  const y = (v: number) => p(H - v);
  g.fillStyle = NEGRO;
  g.fillRect(0, 0, c.width, c.height);
  // Ranuras de la tapa, a 5–12 mm del ventilador
  g.fillStyle = '#060607';
  for (const x of [0.37, 11.83]) {
    g.beginPath();
    g.roundRect(p(x), y(1.2), p(0.24), p(0.7), p(0.05));
    g.fill();
  }
  // Borde de la tapa junto al ventilador
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(0, y(0.16), c.width, p(0.04));
  // Escalón de la otra tapa, con la lengüeta del centro (a 74,5 mm del ventilador)
  const linea = (color: string, dy: number, ancho: number) => {
    g.strokeStyle = color;
    g.lineWidth = p(ancho);
    g.beginPath();
    g.moveTo(p(0.2), y(7.45 + dy));
    g.lineTo(p(4.8), y(7.45 + dy));
    g.lineTo(p(5.1), y(7.95 + dy));
    g.lineTo(p(7.3), y(7.95 + dy));
    g.lineTo(p(7.6), y(7.45 + dy));
    g.lineTo(p(12.3), y(7.45 + dy));
    g.stroke();
  };
  linea('#050506', 0, 0.06);
  linea('rgba(255,255,255,0.1)', -0.05, 0.03);
  return textura(c);
}

/** Calcomanía de los costados (negro brillante) con la marca en texto (sin el logo) y el nombre del modelo. */
function texturaCalcomania(): THREE.CanvasTexture {
  const ancho = L - 0.3;
  const alto = 4.3;
  const [c, g, p] = cara(ancho, alto);
  g.fillStyle = '#0b0b0c';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, p(0.3));
  g.fill();
  // "CORSAIR": mayúsculas espaciadas de 0,37 cm de alto, entre 1,7 y 4,3 cm desde atrás (donde va el logo en la foto,
  // a su izquierda, no se dibuja nada)
  g.fillStyle = '#ececec';
  g.textBaseline = 'alphabetic';
  g.font = `600 ${Math.round(p(0.52))}px "Segoe UI", Arial, sans-serif`;
  const conEspacio = g as CanvasRenderingContext2D & { letterSpacing?: string };
  conEspacio.letterSpacing = `${Math.round(p(0.12))}px`;
  const marca = g.measureText('CORSAIR');
  g.save();
  g.translate(p(1.57), p(alto / 2 + 0.185));
  g.scale(p(2.6) / marca.width, 1);
  g.fillText('CORSAIR', 0, 0);
  g.restore();
  conEspacio.letterSpacing = '0px';
  // "CX650": letra condensada de 1,25 cm de alto entre 8,0 y 11,7 cm desde atrás
  g.fillStyle = '#f1f1f1';
  g.textBaseline = 'alphabetic';
  g.font = `700 ${Math.round(p(1.75))}px "Bahnschrift", "Arial Narrow", Arial, sans-serif`;
  const medida = g.measureText('CX650');
  g.save();
  g.translate(p(7.85), p(alto / 2 + 0.625));
  g.scale(p(3.7) / medida.width, 1);
  g.fillText('CX650', 0, 0);
  g.restore();
  return textura(c);
}

/** Etiqueta de datos (arriba, la cara opuesta al ventilador): solo texto y una tabla, sin sellos. */
function texturaEtiquetaDatos(): THREE.CanvasTexture {
  const [c, g, p] = cara(9.6, 6.2);
  g.fillStyle = '#121214';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, p(0.15));
  g.fill();
  g.fillStyle = '#e9e9e9';
  g.strokeStyle = '#d8d8d8';
  g.textBaseline = 'middle';
  const texto = (t: string, x: number, y: number, tam: number, peso = 600, alinear: CanvasTextAlign = 'left') => {
    g.font = `${peso} ${Math.round(p(tam))}px "Segoe UI", Arial, sans-serif`;
    g.textAlign = alinear;
    g.fillText(t, p(x), p(y));
  };
  texto('CX650', 0.35, 0.45, 0.34, 800);
  texto('650W ATX POWER SUPPLY', 0.35, 0.85, 0.16, 600);
  texto('MODEL: RPS0128', 6.0, 0.45, 0.15, 600);
  texto('AC INPUT: 100-240V~  10-5A  50-60Hz', 0.35, 1.3, 0.15, 600);
  // Tabla de salidas
  const x0 = 0.35;
  const x1 = 9.25;
  const filas = [1.65, 2.15, 2.65, 3.15];
  g.lineWidth = p(0.015);
  for (const yf of [...filas, 3.65]) {
    g.beginPath();
    g.moveTo(p(x0), p(yf));
    g.lineTo(p(x1), p(yf));
    g.stroke();
  }
  const columnas = [x0, 2.6, 3.9, 5.2, 6.5, 7.8, x1];
  for (const xc of columnas) {
    g.beginPath();
    g.moveTo(p(xc), p(filas[0]!));
    g.lineTo(p(xc), p(3.65));
    g.stroke();
  }
  const centro = (i: number) => (columnas[i]! + columnas[i + 1]!) / 2;
  const celdas = [
    ['DC OUTPUT', '+3.3V', '+5V', '+12V', '-12V', '+5VSB'],
    ['MAX LOAD', '20A', '20A', '52A', '0.3A', '3A'],
    ['MAX COMBINED', '110W', '', '624W', '3.6W', '15W'],
    ['TOTAL POWER', '650W', '', '', '', ''],
  ];
  celdas.forEach((fila, i) => fila.forEach((t, j) => {
    if (!t) return;
    texto(t, j === 0 ? x0 + 0.12 : centro(j), filas[i]! + 0.25, 0.14, 600, j === 0 ? 'left' : 'center');
  }));
  texto('CAUTION: HIGH VOLTAGE INSIDE. DO NOT REMOVE THE COVER. NO USER SERVICEABLE PARTS.', 0.35, 4.05, 0.105, 500);
  texto('MADE IN CHINA', 0.35, 5.6, 0.13, 600);
  // Código de barras (inventado)
  g.fillStyle = '#e9e9e9';
  g.fillRect(p(5.6), p(4.45), p(3.6), p(1.35));
  g.fillStyle = '#121214';
  let semilla = 77;
  for (let x = p(5.75); x < p(9.05);) {
    semilla = (semilla * 16807) % 2147483647;
    const w = 1 + (semilla % 4);
    if (semilla % 3 !== 0) g.fillRect(x, p(4.55), w, p(0.95));
    x += w + 1 + (semilla % 3);
  }
  g.font = `500 ${Math.round(p(0.11))}px "Consolas", monospace`;
  g.textAlign = 'center';
  g.fillText('2316B7A0451', p(7.4), p(5.65));
  return textura(c);
}

/** Cara del ventilador (abajo): color y máscara de la rejilla de anillos con cuatro puentes en diagonal. */
function texturasAbajo(): { mapa: THREE.CanvasTexture; alfa: THREE.CanvasTexture } {
  const [c, g, p] = cara(L, W);
  const [ca, ga] = cara(L, W);
  g.fillStyle = NEGRO;
  g.fillRect(0, 0, c.width, c.height);
  ga.fillStyle = '#fff';
  ga.fillRect(0, 0, c.width, c.height);
  const cx = c.width / 2;
  const cy = c.height / 2;
  for (const [ctx, color] of [[g, '#050505'], [ga, '#000']] as const) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = p(0.42);
    for (let k = 0; k < 6; k++) {
      const r = 1.85 + k * 0.7;
      const margen = (0.175 + 0.21) / r;
      for (let q = 0; q < 4; q++) {
        const a0 = Math.PI / 4 + (q * Math.PI) / 2 + margen;
        const a1 = Math.PI / 4 + ((q + 1) * Math.PI) / 2 - margen;
        ctx.beginPath();
        ctx.arc(cx, cy, p(r), a0, a1);
        ctx.stroke();
      }
    }
    // Cuatro agujeros chicos en el disco del centro
    for (let q = 0; q < 4; q++) {
      ctx.beginPath();
      ctx.arc(cx + p(0.75 * Math.cos((q * Math.PI) / 2)), cy + p(0.75 * Math.sin((q * Math.PI) / 2)), p(0.12), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return { mapa: textura(c), alfa: textura(ca) };
}

/** Cara lisa (adelante y arriba), con un borde apenas más claro. */
function texturaLisa(ancho: number, alto: number): THREE.CanvasTexture {
  const [c, g, p] = cara(ancho, alto);
  g.fillStyle = NEGRO;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(255,255,255,0.05)';
  g.lineWidth = p(0.05);
  g.strokeRect(p(0.15), p(0.15), c.width - p(0.3), c.height - p(0.3));
  return textura(c);
}

/** Trenzado de la funda de los cables: tramas en diagonal. */
function texturaTrenzado(): THREE.CanvasTexture {
  const [c, g] = lienzo(128, 128);
  g.fillStyle = '#101011';
  g.fillRect(0, 0, 128, 128);
  g.lineWidth = 3;
  for (let i = -128; i < 256; i += 10) {
    g.strokeStyle = '#2a2a2d';
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 128, 128);
    g.stroke();
    g.strokeStyle = '#222225';
    g.beginPath();
    g.moveTo(i + 128, 0);
    g.lineTo(i, 128);
    g.stroke();
  }
  const t = textura(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  return t;
}

// --- Piezas ---------------------------------------------------------------------------------------------------------

function malla(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Interruptor de balancín con su marco. Puesta con el ventilador abajo, el "I" queda arriba (la foto lo tiene abajo);
 * el balancín está hundido del lado del "I": encendido.
 */
function interruptor(): THREE.Group {
  const g = new THREE.Group();
  const s = ATRAS.interruptor;
  const alto = yAtras(s.d1) - yAtras(s.d0);
  const ancho = (s.u1 - s.u0) / 10;
  const marco = malla(new RoundedBoxGeometry(0.22, alto, ancho, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x141415, roughness: 0.5 }));
  marco.position.x = -0.11;
  g.add(marco);
  const balancin = malla(new RoundedBoxGeometry(0.2, 1.59, 1.03, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.3 }));
  balancin.position.x = -0.26;
  balancin.rotation.z = -0.12;
  g.add(balancin);
  // Las marcas van pegadas a la cara del balancín (giran con él)
  const blanco = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.5 });
  const raya = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.34), blanco);
  raya.rotation.y = -Math.PI / 2;
  raya.position.set(-0.102, 0.4, 0);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.21, 24), blanco);
  anillo.rotation.y = -Math.PI / 2;
  anillo.position.set(-0.102, -0.4, 0);
  balancin.add(raya, anillo);
  g.position.set(0, (yAtras(s.d0) + yAtras(s.d1)) / 2, (zAtras(s.u0) + zAtras(s.u1)) / 2);
  return g;
}

/** Entrada C14: marco, la caja del conector hacia adentro y las tres patas (tierra abajo, puesta con el ventilador abajo). */
function entradaC14(m: Materiales): THREE.Group {
  const g = new THREE.Group();
  const e = ATRAS.entrada;
  const alto = yAtras(e.d1) - yAtras(e.d0);
  const ancho = (e.u1 - e.u0) / 10;
  const [hu, hd] = [e.hueco[0] / 10, e.hueco[1] / 10];
  // Marco: rectángulo redondeado con el hueco C14 (chaflanes del lado de las patas de línea, arriba)
  const forma = new THREE.Shape();
  forma.moveTo(-ancho / 2, -alto / 2);
  forma.lineTo(ancho / 2, -alto / 2);
  forma.lineTo(ancho / 2, alto / 2);
  forma.lineTo(-ancho / 2, alto / 2);
  forma.closePath();
  const hueco = new THREE.Path();
  const ch = 0.35;
  hueco.moveTo(-hu / 2, -hd / 2);
  hueco.lineTo(-hu / 2, hd / 2 - ch);
  hueco.lineTo(-hu / 2 + ch, hd / 2);
  hueco.lineTo(hu / 2 - ch, hd / 2);
  hueco.lineTo(hu / 2, hd / 2 - ch);
  hueco.lineTo(hu / 2, -hd / 2);
  hueco.closePath();
  forma.holes.push(hueco);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  // Forma en (z, y); la extrusión sale hacia −x
  geo.rotateY(-Math.PI / 2);
  const marco = malla(geo, new THREE.MeshStandardMaterial({ color: 0x141415, roughness: 0.55 }));
  marco.position.x = -0.02;
  g.add(marco);
  // Caja del conector: se ve por dentro (las caras de atrás), como una cavidad
  const caja = new THREE.Mesh(new THREE.BoxGeometry(1.0, hd, hu), new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.7, side: THREE.BackSide }));
  caja.position.x = 0.5;
  g.add(caja);
  // Patas: dos de línea (planas, arriba) y la de tierra (abajo, al centro)
  const pata = new THREE.BoxGeometry(0.6, 0.55, 0.12);
  for (const z of [-0.75, 0.75]) {
    const p = malla(pata, m.metal);
    p.position.set(0.7, 0.2, z);
    g.add(p);
  }
  const tierra = malla(new THREE.BoxGeometry(0.6, 0.12, 0.5), m.metal);
  tierra.position.set(0.7, -0.38, 0);
  g.add(tierra);
  g.position.set(0, FUENTE.enchufe.y, FUENTE.enchufe.z);
  return g;
}

/** Ventilador de 120 mm (eje y): siete aspas negras, el cubo y el aro. El plástico es satinado: brilla detrás de la
 *  rejilla y se distinguen las aspas, como en la foto. */
function ventilador(): THREE.Group {
  const g = new THREE.Group();
  // Adentro de la caja casi no llega luz directa: más reflejo del ambiente, como la luz que entra por la rejilla
  const negro = new THREE.MeshStandardMaterial({ color: 0x25272b, roughness: 0.4, envMapIntensity: 1.6, side: THREE.DoubleSide });
  // Cada aspa abarca 70–87 % de su séptimo de vuelta: entre una y otra queda un hueco por donde se ve el fondo oscuro
  const paso = (Math.PI * 2) / 7;
  const perfil = geometriaAspa({ r0: 1.9, r1: 5.55, axial: 0.9, grosor: 0.05, cuerda: [paso * 0.7, paso * 0.87], barrido: 0.6, comba: 0.12, sentido: 1 });
  g.add(aspasEnCirculo(perfil, negro, 7));
  g.add(malla(new THREE.CylinderGeometry(1.95, 1.95, 1.0, 40), negro));
  g.add(malla(new THREE.CylinderGeometry(5.8, 5.8, 1.1, 64, 1, true), negro));
  return g;
}

/** Lo que se ve por los agujeros: el circuito arriba (lado opuesto al ventilador) y algunas piezas grandes atrás. */
function interior(): THREE.Group {
  const g = new THREE.Group();
  // El fondo recibe la sombra de la caja: por los agujeros se ve oscuro, como en la foto
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(L - 0.06, H - 0.06, W - 0.06), new THREE.MeshStandardMaterial({ color: 0x070708, roughness: 0.9, side: THREE.BackSide }));
  fondo.receiveShadow = true;
  fondo.position.set(L / 2, H / 2, 0);
  g.add(fondo);
  const placa = malla(new THREE.BoxGeometry(L - 0.5, 0.15, W - 0.5), new THREE.MeshStandardMaterial({ color: 0x3a3426, roughness: 0.7 }));
  placa.position.set(L / 2, H - 0.6, 0);
  g.add(placa);
  // Transformador amarillo, bobina de cobre, condensadores azules y aletas de aluminio, colgando del circuito
  const transformador = malla(new THREE.BoxGeometry(1.6, 1.9, 1.4), new THREE.MeshStandardMaterial({ color: 0xd9b62a, roughness: 0.6 }));
  transformador.position.set(2.4, 5.0, zAtras(46.5));
  const cobre = new THREE.MeshStandardMaterial({ color: 0xb8682f, metalness: 0.8, roughness: 0.35 });
  const bobina = malla(new THREE.TorusGeometry(0.85, 0.28, 12, 28), cobre);
  bobina.position.set(1.8, 5.8, zAtras(33));
  const azul = new THREE.MeshStandardMaterial({ color: 0x1f7fc0, roughness: 0.5 });
  const condensadores = [5.8, 4.8].map((z) => {
    const c = malla(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 24), azul);
    c.rotation.z = Math.PI / 2;
    c.position.set(1.2, 7.3, z);
    return c;
  });
  // Aletas del disipador, más adentro y en penumbra
  const aluminio = new THREE.MeshStandardMaterial({ color: 0x45484d, metalness: 0.7, roughness: 0.55 });
  const aletas = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = malla(new THREE.BoxGeometry(2.6, 3.0, 0.08), aluminio);
    a.position.set(3.6, 5.7, zAtras(60) - i * 0.42);
    return a;
  });
  g.add(transformador, bobina, ...condensadores, ...aletas);
  // Adentro llega poca luz: menos reflejo del ambiente que afuera
  g.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (mat && 'envMapIntensity' in mat) mat.envMapIntensity = 0.35;
  });
  return g;
}

/** Fuente Corsair CX650 (ver la nota del principio). */
export function crearCx650(m: Materiales): THREE.Group {
  const g = new THREE.Group();
  const atras = texturasAtras();
  const abajo = texturasAbajo();
  const costado = texturaCostado();
  // Pintura en polvo con grano: normales y rugosidad que se repiten cada 1,4 cm (cada cara va de 0 a 1 en UV, así que
  // la repetición sale de su tamaño)
  const grano = mapasGrano(1);
  // Corte bajo en la máscara: de cerca los agujeros se ven; de lejos (el promedio de la máscara baja de 0,5) la chapa no
  // desaparece, y se ve el color del panal oscuro en vez de una ventana abierta
  const chapa = (ancho: number, alto: number, map: THREE.Texture, alphaMap?: THREE.Texture) => {
    const mat = new THREE.MeshStandardMaterial({
      map, alphaMap: alphaMap ?? null, alphaTest: alphaMap ? 0.22 : 0, roughness: 0.6, metalness: 0.35,
      normalMap: repetida(grano.normal, ancho / 1.4, alto / 1.4), roughnessMap: repetida(grano.rugosidad, ancho / 1.4, alto / 1.4),
    });
    mat.normalScale.set(0.3, 0.3);
    return mat;
  };
  // Caras de la caja en el orden de BoxGeometry: +x (adelante), −x (atrás), +y (arriba), −y (ventilador), +z, −z
  const caja = malla(new RoundedBoxGeometry(L, H, W, 3, R), [
    chapa(W, H, texturaLisa(W, H)),
    chapa(W, H, atras.mapa, atras.alfa),
    chapa(L, W, texturaLisa(L, W)),
    chapa(L, W, abajo.mapa, abajo.alfa),
    chapa(L, H, costado),
    chapa(L, H, costado),
  ]);
  caja.position.set(L / 2, H / 2, 0);
  g.add(caja);
  g.add(interior());

  // Calcomanías brillantes de los dos costados. En las fotos de Corsair (ventilador arriba) las dos se leen derechas:
  // en una la marca queda junto a la salida de cables y en la otra junto al enchufe. Puesta con el ventilador abajo, las
  // dos quedan de cabeza: +z (hacia el vidrio) con la marca junto a la salida de cables; −z, junto al enchufe.
  const calco = new THREE.MeshStandardMaterial({ map: texturaCalcomania(), roughness: 0.22, metalness: 0.1 });
  const geoCalco = new THREE.PlaneGeometry(L - 0.3, 4.3);
  const delante = new THREE.Mesh(geoCalco, calco);
  delante.rotation.z = Math.PI;
  delante.position.set(L / 2, 4.25, W / 2 + 0.004);
  const detras = new THREE.Mesh(geoCalco, calco);
  detras.rotation.set(0, Math.PI, Math.PI);
  detras.position.set(L / 2, 4.25, -W / 2 - 0.004);
  g.add(delante, detras);

  // Etiqueta de datos arriba, legible desde el vidrio
  const datos = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 6.2), new THREE.MeshStandardMaterial({ map: texturaEtiquetaDatos(), roughness: 0.45 }));
  datos.rotation.x = -Math.PI / 2;
  datos.position.set(L / 2, H + 0.004, 0.2);
  g.add(datos);

  // Ventilador (detrás de la rejilla de abajo) y sus cuatro tornillos
  const vent = ventilador();
  vent.position.set(L / 2, 0.75, 0);
  g.add(vent);
  const tornillo = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16);
  const pavonado = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.7, roughness: 0.4 });
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
    const t = malla(tornillo, pavonado);
    t.position.set(L / 2 + dx * 5.25, -0.02, dz * 5.25);
    g.add(t);
  }

  // Atrás: interruptor y entrada C14
  g.add(interruptor(), entradaC14(m));

  // Adelante: pasacables de goma y el haz de cables con funda trenzada (fuente no modular)
  const goma = malla(new THREE.TorusGeometry(1.0, 0.18, 12, 32), new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: 0.85 }));
  goma.rotation.y = Math.PI / 2;
  goma.position.set(L + 0.05, FUENTE.salida.y, FUENTE.salida.z);
  const puntas = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.8 });
  const haz = malla(new THREE.CylinderGeometry(0.88, 0.88, 0.7, 32), [new THREE.MeshStandardMaterial({ map: texturaTrenzado(), roughness: 0.8 }), puntas, puntas]);
  haz.rotation.z = -Math.PI / 2;
  haz.position.set(L + 0.3, FUENTE.salida.y, FUENTE.salida.z);
  g.add(goma, haz);
  return g;
}
