// Chasis Corsair FRAME 4000D RS hecho en código. Medidas del fabricante: 487 × 239 × 486 mm. Lo demás se midió en las
// fotos de la reseña de TechPowerUp, usadas solo como referencia: el marco frontal en U con su chaflán, el panel de
// agujeros en Y y la barra de puertos de abajo, el techo y la tapa de la fuente perforados, la tira perforada del lado
// cerrado, el panel trasero (soporte del ventilador escalonado, siete tapas ventiladas, la manija), la bandeja con sus
// recortes y los tres RS120 del frente en sus rieles. Sin el logo de la marca.
//
// Ejes (los de medidas.ts): x de atrás (−) hacia el frente (+), y desde el piso, z hacia el vidrio (+).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { aspasEnCirculo, geometriaAspa } from './aspas';
import {
  AGUJEROS, BANDEJA_Z, CHASIS3D, FUENTE, PASACABLES_Y, PCIE, PLACA_CM, PLACA_EN_CHASIS, PUERTOS_TRASEROS, SEPARADOR, SOCKET,
} from './medidas';
import type { CaraChasis, ChasisModelo, Materiales } from './modelos';
import { lienzo, textura } from './texturas';

const { largo: L, alto: H, ancho: W, cubierta: CUBIERTA, pies: PIES, piso: PISO } = CHASIS3D;
/** Fondo del marco frontal: el cuerpo (paneles de los lados y techo) termina en XF. */
const MARCO = 4.2;
const XF = L / 2 - MARCO;
const TECHO = 1.2;
/** Panel frontal (la pieza de agujeros en Y), hundido en el marco: ancho, alto y su cara de adelante. */
const PANEL = { z: 8.65, y0: 1.1, y1: 45.8, x: L / 2 - 1.5, grosor: 0.5 };
/** Zona perforada del panel frontal y barra de puertos de abajo. */
const PERF = { z: 7.25, y0: 5.0, y1: 43.9 };
const BARRA = { y0: 1.3, y1: 3.3, x: L / 2 - 1.1 };
/** Puertos de la barra, de izquierda a derecha mirando el frente (+z a la izquierda). */
const PUERTOS = { boton: 4.1, audio: 2.0, usbA: [0.0, -2.3], usbC: -4.3 };
/** Ventiladores del frente: centros y la x de su centro. */
const VENTILADORES_Y = [10.9, 23.2, 35.5];
const X_VENT = L / 2 - 3.35;
/** Tapas de los slots: la de arriba alineada con la PCIe superior, cada 2,03 cm. */
const Y_SLOT = PLACA_EN_CHASIS.y - PCIE.zs.PCIE_SUP!;
const SLOTS = 7;

// --- Materiales y ayudas ------------------------------------------------------------------------------------------------

const NEGRO_CHAPA = '#1b1c1f';

function malla(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Caja centrada en (x, y, z), con bordes redondeados si r > 0. */
function caja(w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, r = 0): THREE.Mesh {
  const rr = Math.min(r, w / 2, h / 2, d / 2);
  const geo = rr > 0.001 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const m = malla(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/** Rectángulo (redondeado si r > 0) en una forma o un camino. */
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
const agujero = (x0: number, y0: number, x1: number, y1: number, r = 0) => rect(new THREE.Path(), x0, y0, x1, y1, r);

/** Chapa plana: la forma en (a, b) extruida `grosor` hacia +z del plano de la forma. */
function chapa(forma: THREE.Shape, grosor: number): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(forma, { depth: grosor, bevelEnabled: false, curveSegments: 10 });
}

// --- Patrón en Y --------------------------------------------------------------------------------------------------------

/** Agujero en Y del FRAME: tallo hacia abajo y dos brazos casi horizontales, en una red al tresbolillo (cm). */
interface Patron { paso: number; fila: number; brazo: number; tallo: number; grosor: number; centro: number }
const Y_GRANDE: Patron = { paso: 1.78, fila: 0.98, brazo: 0.6, tallo: 0.38, grosor: 0.36, centro: 0.23 };
const escalar = (p: Patron, k: number): Patron => ({
  paso: p.paso * k, fila: p.fila * k, brazo: p.brazo * k, tallo: p.tallo * k, grosor: p.grosor * k, centro: p.centro * k,
});
const Y_MEDIANA = escalar(Y_GRANDE, 0.5);
const Y_CHICA = escalar(Y_GRANDE, 0.3);
const ALZA = 0.35;

interface Rect { x0: number; y0: number; x1: number; y1: number }

/** Una Y en (x, y) px, con k px por cm; `extra` engrosa el trazo (cm). */
function trazoY(g: CanvasRenderingContext2D, x: number, y: number, p: Patron, k: number, extra = 0) {
  const bx = p.brazo * Math.cos(ALZA) * k;
  const by = p.brazo * Math.sin(ALZA) * k;
  g.lineWidth = (p.grosor + extra) * k;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x, y + p.tallo * k);
  g.lineTo(x, y);
  g.moveTo(x - bx, y - by);
  g.lineTo(x, y);
  g.lineTo(x + bx, y - by);
  g.stroke();
  g.beginPath();
  g.arc(x, y, (p.centro + extra / 2) * k, 0, Math.PI * 2);
  g.fill();
}

/** Recorre las Y de la red dentro del rectángulo (cm, y hacia abajo), simétrica respecto de su centro en x. */
function redY(p: Patron, r: Rect, hacer: (x: number, y: number) => void) {
  const cx = (r.x0 + r.x1) / 2;
  const ancho = p.brazo * Math.cos(ALZA) + p.grosor / 2;
  const arriba = p.brazo * Math.sin(ALZA) + p.grosor / 2;
  const abajo = p.tallo + p.grosor / 2;
  const n = Math.ceil((r.x1 - r.x0) / p.paso) + 1;
  let fila = 0;
  for (let y = r.y0 + arriba; y + abajo <= r.y1 + 1e-6; y += p.fila, fila++) {
    const desfase = fila % 2 ? p.paso / 2 : 0;
    for (let i = -n; i <= n; i++) {
      const x = cx + desfase + i * p.paso;
      if (x - ancho >= r.x0 - 1e-6 && x + ancho <= r.x1 + 1e-6) hacer(x, y);
    }
  }
}

/**
 * Chapa perforada (cm × cm, a k px por cm): del color dado, con los agujeros transparentes en las zonas. Con `relieve`,
 * cada agujero lleva un borde claro abajo y uno oscuro arriba (la chapa estampada en 3D del frente).
 */
function texturaPerforada(ancho: number, alto: number, k: number, color: string, zonas: Rect[], p: Patron, relieve = false): THREE.CanvasTexture {
  const [c, g] = lienzo(Math.round(ancho * k), Math.round(alto * k));
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  if (relieve) {
    for (const r of zonas) {
      redY(p, r, (x, y) => {
        g.fillStyle = g.strokeStyle = 'rgba(255,255,255,0.13)';
        trazoY(g, x * k, (y + 0.06) * k, p, k, 0.12);
        g.fillStyle = g.strokeStyle = 'rgba(0,0,0,0.4)';
        trazoY(g, x * k, (y - 0.06) * k, p, k, 0.12);
      });
    }
  }
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = g.strokeStyle = '#000';
  for (const r of zonas) redY(p, r, (x, y) => trazoY(g, x * k, y * k, p, k));
  g.globalCompositeOperation = 'source-over';
  return textura(c);
}

/** Malla fina del filtro de polvo (se repite): hilos oscuros y huecos transparentes. */
function texturaFiltro(ancho: number, alto: number): THREE.CanvasTexture {
  const [c, g] = lienzo(32, 32);
  g.strokeStyle = '#0c0c0e';
  g.lineWidth = 7;
  for (const v of [8, 24]) {
    g.beginPath();
    g.moveTo(v, 0);
    g.lineTo(v, 32);
    g.moveTo(0, v);
    g.lineTo(32, v);
    g.stroke();
  }
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ancho / 0.24, alto / 0.24);
  return t;
}

/** Material de una chapa perforada: los agujeros se ven a través (transparentes), sin escribir profundidad. */
function matPerforado(map: THREE.Texture, color = 0xffffff): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map, color, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.35 });
}

// --- Ventilador RS120 ---------------------------------------------------------------------------------------------------

const RS = { lado: 12, fondo: 2.5, borde: 0.45, rAbertura: 5.85, rAspa: 5.62, rCubo: 1.95, tornillo: 5.25, aspas: 9 };

/** Cara del marco del RS120: cuadrado redondeado con la abertura y los cuatro agujeros de los tornillos. */
function caraRs(): THREE.Shape {
  const m = RS.lado / 2;
  const s = rect(new THREE.Shape(), -m, -m, m, m, 0.55);
  s.holes.push(new THREE.Path().absarc(0, 0, RS.rAbertura, 0, Math.PI * 2, true));
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.holes.push(new THREE.Path().absarc(a * RS.tornillo, b * RS.tornillo, 0.22, 0, Math.PI * 2, true));
  return s;
}

/** RS120 negro, centrado en el origen: toma el aire por +x y sopla hacia −x (hacia adentro del chasis). */
function ventiladorRs120(): THREE.Group {
  const g = new THREE.Group();
  const marco = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.62, metalness: 0.05 });
  const aspa = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide });
  const tapa = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.3, metalness: 0.1 });
  const cara = new THREE.ExtrudeGeometry(caraRs(), { depth: RS.borde - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 40 });
  cara.rotateY(Math.PI / 2);
  for (const x0 of [RS.fondo / 2 - RS.borde + 0.03, -RS.fondo / 2 + 0.03]) {
    const c = malla(cara, marco);
    c.position.x = x0;
    g.add(c);
  }
  // Pared circular entre las caras y las esquinas macizas
  const pared = new THREE.CylinderGeometry(RS.rAbertura + 0.06, RS.rAbertura + 0.06, RS.fondo - 0.1, 72, 1, true);
  pared.rotateZ(Math.PI / 2);
  g.add(malla(pared, new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.62, side: THREE.DoubleSide })));
  const esquina = new THREE.BoxGeometry(RS.fondo - 2 * RS.borde + 0.04, 1.5, 1.5);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const e = malla(esquina, marco);
    e.position.set(0, a * 5.2, b * 5.2);
    g.add(e);
  }
  // Motor y cuatro brazos del lado de la salida del aire (−x)
  const motor = new THREE.CylinderGeometry(RS.rCubo + 0.05, RS.rCubo + 0.05, 0.5, 40);
  motor.rotateZ(Math.PI / 2);
  const motorM = malla(motor, marco);
  motorM.position.x = -RS.fondo / 2 + 0.28;
  g.add(motorM);
  for (let k = 0; k < 4; k++) {
    const brazo = malla(new THREE.BoxGeometry(0.26, RS.rAbertura - RS.rCubo + 0.1, 0.3), marco);
    brazo.position.set(-RS.fondo / 2 + 0.2, (RS.rCubo + RS.rAbertura) / 2, 0);
    const eje = new THREE.Group();
    eje.rotation.x = Math.PI / 4 + (k * Math.PI) / 2;
    eje.add(brazo);
    g.add(eje);
  }
  // Rotor: nueve aspas curvas, el cubo y su tapa. Se llama "rotor" y gira sobre x (el mundo 3D lo anima así)
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const aspas = new THREE.Group();
  aspas.rotation.z = -Math.PI / 2;
  const perfil = geometriaAspa({ r0: RS.rCubo * 0.97, r1: RS.rAspa, axial: 1.45, grosor: 0.05, cuerda: [0.95, 1.3], barrido: 0.85, comba: 0.14, sentido: -1 });
  aspas.add(aspasEnCirculo(perfil, aspa, RS.aspas));
  aspas.add(malla(new THREE.CylinderGeometry(RS.rCubo, RS.rCubo, 1.9, 48), marco));
  const disco = malla(new THREE.CircleGeometry(RS.rCubo * 0.985, 48), tapa, false);
  disco.rotation.x = -Math.PI / 2;
  disco.position.y = 0.955;
  aspas.add(disco);
  rotor.add(aspas);
  rotor.position.x = 0.12;
  g.add(rotor);
  return g;
}

// --- Partes del chasis --------------------------------------------------------------------------------------------------

/** Marco frontal en U: anillo de 1,2 cm de cara, 4,2 de fondo, con el chaflán que baja hasta el panel. */
function marcoFrontal(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const b = 0.12;
  const forma = rect(new THREE.Shape(), -W / 2 + b, b, W / 2 - b, H - b, 0.45);
  forma.holes.push(agujero(-W / 2 + 1.2 - b, 0.5 - b, W / 2 - 1.2 + b, H - 1.2 + b));
  const geo = new THREE.ExtrudeGeometry(forma, { depth: MARCO - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
  geo.rotateY(Math.PI / 2);
  const m = malla(geo, mat);
  m.position.x = XF + b;
  g.add(m);
  // Chaflán: cuatro caras inclinadas del borde de la abertura (adelante) al borde del panel (adentro)
  const xf = L / 2 - 0.01;
  const xi = PANEL.x + 0.02;
  const F = { z: W / 2 - 1.2, y0: 0.5, y1: H - 1.2 };
  const I = { z: PANEL.z + 0.1, y0: PANEL.y0 - 0.1, y1: PANEL.y1 + 0.1 };
  const q = (a: number[], b2: number[], c: number[], d: number[]) => [...a, ...b2, ...c, ...a, ...c, ...d];
  const pos = [
    ...q([xf, F.y1, F.z], [xf, F.y1, -F.z], [xi, I.y1, -I.z], [xi, I.y1, I.z]),
    ...q([xf, F.y0, -F.z], [xf, F.y0, F.z], [xi, I.y0, I.z], [xi, I.y0, -I.z]),
    ...q([xf, F.y0, F.z], [xf, F.y1, F.z], [xi, I.y1, I.z], [xi, I.y0, I.z]),
    ...q([xf, F.y1, -F.z], [xf, F.y0, -F.z], [xi, I.y0, -I.z], [xi, I.y1, -I.z]),
  ];
  const chaflan = new THREE.BufferGeometry();
  chaflan.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  chaflan.computeVertexNormals();
  const matChaflan = (mat as THREE.MeshStandardMaterial).clone();
  matChaflan.side = THREE.DoubleSide;
  g.add(malla(chaflan, matChaflan));
  return g;
}

/** Barra de puertos de abajo del frente: botón con su aro de luz, audio, dos USB-A y un USB-C. */
function barraPuertos(): THREE.Group {
  const g = new THREE.Group();
  const alto = BARRA.y1 - BARRA.y0;
  const yc = (BARRA.y0 + BARRA.y1) / 2;
  g.add(caja(1.1, alto, 2 * PANEL.z, new THREE.MeshStandardMaterial({ color: 0x151619, roughness: 0.42, metalness: 0.3 }), BARRA.x - 0.55, yc, 0, 0.14));
  const enCara = (mesh: THREE.Mesh, z: number, y = yc, dx = 0) => {
    mesh.rotation.y = Math.PI / 2;
    mesh.position.set(BARRA.x + 0.005 + dx, y, z);
    g.add(mesh);
    return mesh;
  };
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.8 });
  // Botón: disco oscuro con una Y clara, dentro del aro difusor que se prende ('led-encendido', lo usa mundo.ts)
  const boton = malla(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.35, metalness: 0.4 }));
  boton.rotation.z = Math.PI / 2;
  boton.position.set(BARRA.x + 0.06, yc, PUERTOS.boton);
  g.add(boton);
  const aro = malla(new THREE.TorusGeometry(0.58, 0.085, 12, 40), new THREE.MeshStandardMaterial({ color: 0xd7dbe0, roughness: 0.35, emissive: 0x000000 }));
  aro.rotation.y = Math.PI / 2;
  aro.position.set(BARRA.x + 0.04, yc, PUERTOS.boton);
  aro.name = 'led-encendido';
  g.add(aro);
  const claro = new THREE.MeshBasicMaterial({ color: 0xc9ccd0 });
  for (let k = 0; k < 3; k++) {
    const rayita = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.24), claro);
    rayita.position.y = 0.12;
    const eje = new THREE.Group();
    eje.rotation.z = (k * 2 * Math.PI) / 3;
    eje.add(rayita);
    const icono = new THREE.Group();
    icono.add(eje);
    icono.rotation.y = Math.PI / 2;
    icono.position.set(BARRA.x + 0.15, yc, PUERTOS.boton);
    g.add(icono);
  }
  // Audio: aro y agujero
  enCara(new THREE.Mesh(new THREE.RingGeometry(0.16, 0.26, 24), new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.6, roughness: 0.4 })), PUERTOS.audio);
  enCara(new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), oscuro), PUERTOS.audio, yc, -0.002);
  // USB-A: marco gris, boca oscura y la lengüeta
  const marcoUsb = new THREE.MeshStandardMaterial({ color: 0x6a6d72, metalness: 0.75, roughness: 0.35 });
  const lengua = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.6 });
  for (const z of PUERTOS.usbA) {
    enCara(new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.56), marcoUsb), z);
    enCara(new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.44), oscuro), z, yc, 0.003);
    enCara(new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.13), lengua), z, yc + 0.07, 0.006);
  }
  // USB-C: contorno redondeado metálico y boca
  const ovalo = (r: number, largo: number) => new THREE.ShapeGeometry(rect(new THREE.Shape(), -largo / 2, -r, largo / 2, r, r), 6);
  enCara(new THREE.Mesh(ovalo(0.19, 0.95), marcoUsb), PUERTOS.usbC);
  enCara(new THREE.Mesh(ovalo(0.12, 0.8), oscuro), PUERTOS.usbC, yc, 0.003);
  return g;
}

/** Panel trasero: aberturas de los puertos de la placa, de los slots, de la fuente y del ventilador (escalonada). */
function panelTrasero(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // La forma va en (−z, y) y se extruye 0,4 cm; al girarla queda en el plano yz, con su cara de afuera en x = −L/2
  const s = rect(new THREE.Shape(), -W / 2, PIES, W / 2, H - TECHO);
  const hueco = (z0: number, z1: number, y0: number, y1: number, r = 0) => s.holes.push(agujero(-z1, y0, -z0, y1, r));
  const P = PUERTOS_TRASEROS;
  hueco(P.zMin, P.zMax, P.yMin, P.yMax);
  hueco(BANDEJA_Z + 0.7, BANDEJA_Z + 11.7, Y_SLOT - 1.2 - (SLOTS - 1) * 2.03 - 0.35, Y_SLOT - 1.2 + 1.75 + 0.35);
  hueco(-FUENTE.ancho / 2 + 0.3, FUENTE.ancho / 2 - 0.3, FUENTE.y + 0.2, FUENTE.y + 8.4, 0.3);
  // Soporte del ventilador de 120 mm: parte ancha abajo y más angosta arriba (en la foto, con chaflanes en el escalón)
  const vent: [number, number][] = [[-3.15, 28.9], [9.35, 28.9], [9.35, 40.1], [6.35, 41.1], [6.35, 43.7], [-0.15, 43.7], [-0.15, 41.1], [-3.15, 40.1]];
  const h = new THREE.Path();
  vent.forEach(([z, y], i) => (i ? h.lineTo(-z, y) : h.moveTo(-z, y)));
  h.closePath();
  s.holes.push(h);
  const geo = chapa(s, 0.4);
  geo.rotateY(Math.PI / 2);
  const panel = malla(geo, mat);
  panel.position.x = -L / 2;
  g.add(panel);
  // Chapa perforada del ventilador, recortada a la misma forma escalonada
  const zMin = -3.15;
  const zMax = 9.35;
  const yMin = 28.9;
  const yMax = 43.7;
  const k = 40;
  const [c, ctx] = lienzo(Math.round((zMax - zMin) * k), Math.round((yMax - yMin) * k));
  ctx.beginPath();
  // Vista desde atrás: +z a la derecha, y hacia arriba
  vent.forEach(([z, y], i) => (i ? ctx.lineTo((z - zMin) * k, (yMax - y) * k) : ctx.moveTo((z - zMin) * k, (yMax - y) * k)));
  ctx.closePath();
  ctx.fillStyle = NEGRO_CHAPA;
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = ctx.strokeStyle = '#000';
  redY(Y_MEDIANA, { x0: 0.5, y0: 0.4, x1: zMax - zMin - 0.5, y1: yMax - yMin - 0.4 }, (x, y) => {
    // Solo las Y que caen dentro de la forma (con margen)
    const zc = zMin + x;
    const yc = yMax - y;
    const adentro = yc < 40.0 ? zc > -2.6 && zc < 8.8 : zc > 0.4 && zc < 5.8 && yc < 43.2;
    if (adentro && yc > 29.4) trazoY(ctx, x * k, y * k, Y_MEDIANA, k);
  });
  const rejilla = new THREE.Mesh(new THREE.PlaneGeometry(zMax - zMin, yMax - yMin), matPerforado(textura(c)));
  rejilla.rotation.y = -Math.PI / 2;
  rejilla.position.set(-L / 2 + 0.2, (yMin + yMax) / 2, (zMin + zMax) / 2);
  g.add(rejilla);
  return g;
}

/** Tapa ventilada de un slot (11 × 1,75 cm, de canto): chapa con agujeros en Y y la pestaña doblada del tornillo. */
function texturaTapa(): THREE.CanvasTexture {
  return texturaPerforada(11, 1.75, 40, '#202125', [{ x0: 1.0, y0: 0.3, x1: 10.0, y1: 1.45 }], Y_MEDIANA);
}

// --- El chasis ------------------------------------------------------------------------------------------------------------

/** Corsair FRAME 4000D RS abierto (ver la nota del principio). */
export function crearFrame4000D(m: Materiales): ChasisModelo {
  const g = new THREE.Group();
  const acero = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.38, roughness: 0.52 });
  const adentro = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.4, roughness: 0.55 });

  // Caras que se aclaran al mirarlas de frente: cada una con su propio material (siempre "transparent", para no
  // recompilar el sombreador al cambiar la opacidad)
  const caras: CaraChasis[] = [];
  const cara = (mallas: THREE.Mesh[], centro: THREE.Vector3, normal: THREE.Vector3) => {
    const mats = mallas.map((x) => {
      const mat = (x.material as THREE.MeshStandardMaterial).clone();
      mat.transparent = true;
      x.material = mat;
      return mat;
    });
    // Contorno recto de la primera malla (la cara de afuera), como el marco de un vidrio ahumado
    const primera = mallas[0]!;
    primera.geometry.computeBoundingBox();
    const bb = primera.geometry.boundingBox!;
    const geo = new THREE.BoxGeometry(...bb.getSize(new THREE.Vector3()).toArray());
    geo.translate(...bb.getCenter(new THREE.Vector3()).toArray());
    const borde = new THREE.LineBasicMaterial({ color: 0x9aa1a9, transparent: true, opacity: 0, depthWrite: false });
    primera.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), borde));
    caras.push({ mats, bordes: [borde], centro, normal });
  };

  // Patas, piso y columnas del lado del vidrio
  const goma = new THREE.MeshStandardMaterial({ color: 0x0f1011, roughness: 0.85 });
  for (const x of [-L / 2 + 2.4, XF - 0.9]) {
    for (const z of [-W / 2 + 1.6, W / 2 - 1.6]) g.add(caja(2.4, PIES, 3.0, [acero, acero, acero, goma, acero, acero], x, PIES / 2, z, 0.12));
  }
  g.add(caja(L / 2 + XF, PISO - PIES, W, adentro, (XF - L / 2) / 2, (PIES + PISO) / 2, 0));
  const altoCuerpo = H - TECHO - PIES;
  for (const x of [-L / 2 + 0.45, XF - 0.45]) g.add(caja(0.9, altoCuerpo, 0.9, acero, x, PIES + altoCuerpo / 2, W / 2 - 0.45, 0.08));
  g.add(caja(L / 2 + XF, 0.9, 0.9, acero, (XF - L / 2) / 2, H - TECHO - 0.45, W / 2 - 0.45, 0.08));

  // Techo: marco de chapa y la zona perforada (se ve el interior), con dos rieles debajo
  const techoForma = rect(new THREE.Shape(), -L / 2, -W / 2, XF, W / 2, 0.3);
  const techoHueco = { x0: -L / 2 + 1.6, x1: XF - 1.2, z0: -W / 2 + 1.6, z1: W / 2 - 1.6 };
  techoForma.holes.push(agujero(techoHueco.x0, techoHueco.z0, techoHueco.x1, techoHueco.z1, 0.4));
  const techoGeo = chapa(techoForma, TECHO);
  techoGeo.rotateX(-Math.PI / 2);
  const techo = malla(techoGeo, acero);
  techo.position.y = H - TECHO;
  const anchoPerf = techoHueco.x1 - techoHueco.x0;
  const fondoPerf = techoHueco.z1 - techoHueco.z0;
  const techoPerf = malla(new THREE.PlaneGeometry(anchoPerf, fondoPerf),
    matPerforado(texturaPerforada(anchoPerf, fondoPerf, 40, NEGRO_CHAPA, [{ x0: 0.3, y0: 0.3, x1: anchoPerf - 0.3, y1: fondoPerf - 0.3 }], Y_CHICA)));
  techoPerf.geometry.rotateX(-Math.PI / 2);
  techoPerf.position.set((techoHueco.x0 + techoHueco.x1) / 2, H - 0.25, 0);
  g.add(techo, techoPerf);
  cara([techo, techoPerf], new THREE.Vector3(0, H, 0), new THREE.Vector3(0, 1, 0));
  for (const z of [-5.6, 5.6]) g.add(caja(XF - 1 + L / 2 - 1, 0.4, 1.0, adentro, (XF - L / 2) / 2, H - TECHO - 0.2, z));

  // Frente: marco en U, panel de agujeros en Y con su filtro detrás, barra de puertos y los rieles de los ventiladores
  g.add(marcoFrontal(acero));
  const panelForma = rect(new THREE.Shape(), -PANEL.z, PANEL.y0, PANEL.z, PANEL.y1, 0.15);
  panelForma.holes.push(agujero(-PERF.z, PERF.y0, PERF.z, PERF.y1));
  const panelGeo = chapa(panelForma, PANEL.grosor);
  panelGeo.rotateY(Math.PI / 2);
  const panel = malla(panelGeo, acero);
  panel.position.x = PANEL.x - PANEL.grosor;
  const anchoFrente = 2 * PERF.z;
  const altoFrente = PERF.y1 - PERF.y0;
  const frentePerf = malla(new THREE.PlaneGeometry(anchoFrente, altoFrente),
    matPerforado(texturaPerforada(anchoFrente, altoFrente, 40, '#1d1e21', [{ x0: 0.25, y0: 0.25, x1: anchoFrente - 0.25, y1: altoFrente - 0.25 }], Y_GRANDE, true)));
  frentePerf.geometry.rotateY(Math.PI / 2);
  frentePerf.position.set(PANEL.x - 0.02, (PERF.y0 + PERF.y1) / 2, 0);
  const filtro = malla(new THREE.PlaneGeometry(anchoFrente, altoFrente),
    new THREE.MeshStandardMaterial({ map: texturaFiltro(anchoFrente, altoFrente), transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.8 }), false);
  filtro.geometry.rotateY(Math.PI / 2);
  filtro.position.set(PANEL.x - PANEL.grosor - 0.08, (PERF.y0 + PERF.y1) / 2, 0);
  g.add(panel, frentePerf, filtro, barraPuertos());
  cara([panel, frentePerf, filtro], new THREE.Vector3(L / 2, H / 2, 0), new THREE.Vector3(1, 0, 0));
  for (const z of [-6.2, 6.2]) g.add(caja(0.3, altoCuerpo, 0.9, adentro, L / 2 - 4.8, PIES + altoCuerpo / 2, z));

  // Tres RS120 al frente, soplando hacia adentro (−x)
  const ventiladores: THREE.Object3D[] = [];
  for (const y of VENTILADORES_Y) {
    const v = ventiladorRs120();
    v.position.set(X_VENT, y, 0);
    g.add(v);
    ventiladores.push(v);
  }

  // Lado cerrado (−z) con su tira perforada cerca del frente; la bandeja se aclara con él
  const ladoForma = rect(new THREE.Shape(), -L / 2, PIES, XF, H - TECHO);
  const tira = { x0: XF - 15.3, x1: XF - 1.9, y0: 4.0, y1: 42.0 };
  ladoForma.holes.push(agujero(tira.x0, tira.y0, tira.x1, tira.y1, 0.3));
  const lado = malla(chapa(ladoForma, 0.12), acero);
  lado.position.z = -W / 2;
  const anchoTira = tira.x1 - tira.x0;
  const altoTira = tira.y1 - tira.y0;
  const tiraPerf = malla(new THREE.PlaneGeometry(anchoTira, altoTira),
    matPerforado(texturaPerforada(anchoTira, altoTira, 40, NEGRO_CHAPA, [{ x0: 0.2, y0: 0.2, x1: anchoTira - 0.2, y1: altoTira - 0.2 }], Y_CHICA)));
  tiraPerf.geometry.rotateY(Math.PI);
  tiraPerf.position.set((tira.x0 + tira.x1) / 2, (tira.y0 + tira.y1) / 2, -W / 2 + 0.06);

  // Bandeja de la placa: recorte detrás del socket, paso del EPS arriba, ranuras sobre la cubierta y los pasacables
  const P = PLACA_EN_CHASIS;
  const bandejaForma = rect(new THREE.Shape(), -L / 2 + 0.4, PISO, L / 2 - 5.2, H - TECHO);
  const sx = P.x + SOCKET.x;
  const sy = P.y - SOCKET.z;
  bandejaForma.holes.push(agujero(sx - 6.5, sy - 5.5, sx + 6.5, sy + 5.5, 0.8));
  bandejaForma.holes.push(agujero(-L / 2 + 1.2, H - TECHO - 2.6, -L / 2 + 6.5, H - TECHO - 0.8, 0.4));
  for (const [a, b] of [[-11, -4], [-3, 4], [5, 12]] as const) bandejaForma.holes.push(agujero(P.x + a, CUBIERTA + 0.7, P.x + b, CUBIERTA + 3.5, 0.4));
  const pasacables = P.x + PLACA_CM / 2 + 2.4;
  for (const y of PASACABLES_Y) bandejaForma.holes.push(agujero(pasacables - 0.55, y - 2.45, pasacables + 0.55, y + 2.45, 0.5));
  const bandeja = malla(chapa(bandejaForma, 0.3), adentro);
  bandeja.position.z = BANDEJA_Z - 0.3;
  g.add(lado, tiraPerf, bandeja);
  cara([lado, tiraPerf, bandeja], new THREE.Vector3(0, H / 2, -W / 2), new THREE.Vector3(0, 0, -1));
  // Gomas de los pasacables: un anillo con la ranura por donde pasan los cables
  const gomaForma = rect(new THREE.Shape(), -0.65, -2.55, 0.65, 2.55, 0.6);
  gomaForma.holes.push(agujero(-0.12, -2.0, 0.12, 2.0, 0.1));
  const gomaGeo = chapa(gomaForma, 0.35);
  for (const y of PASACABLES_Y) {
    const pasa = malla(gomaGeo, goma);
    pasa.position.set(pasacables, y, BANDEJA_Z - 0.05);
    g.add(pasa);
  }

  // Separadores micro-ATX (en los agujeros de la placa)
  const sepGeo = new THREE.CylinderGeometry(0.32, 0.32, SEPARADOR, 6);
  sepGeo.rotateX(Math.PI / 2);
  const separadores = AGUJEROS.map(([x, z]) => {
    const s = new THREE.Mesh(sepGeo, m.metal.clone());
    s.position.set(P.x + x, P.y - z, BANDEJA_Z + SEPARADOR / 2);
    s.castShadow = true;
    g.add(s);
    return s;
  });

  // Atrás: panel, tapas ventiladas de los siete slots con su barra de tornillos, manija y tornillos de mano
  g.add(panelTrasero(acero));
  const tapaMat = new THREE.MeshStandardMaterial({ map: texturaTapa(), alphaTest: 0.5, metalness: 0.45, roughness: 0.5 });
  const tapas: THREE.Object3D[] = [];
  for (let i = 0; i < SLOTS; i++) {
    const t = new THREE.Group();
    t.add(caja(0.15, 1.75, 11, tapaMat, 0, 1.75 / 2, 0));
    t.add(caja(0.9, 1.75, 0.12, acero, 0.4, 1.75 / 2, 5.56));
    t.position.set(-L / 2 + 0.55, Y_SLOT - 1.2 - i * 2.03, BANDEJA_Z + 6.2);
    g.add(t);
    tapas.push(t);
  }
  const zBarra = BANDEJA_Z + 11.95;
  const yArribaSlots = Y_SLOT - 1.2 + 1.75;
  const yAbajoSlots = Y_SLOT - 1.2 - (SLOTS - 1) * 2.03;
  g.add(caja(0.25, yArribaSlots - yAbajoSlots + 0.6, 0.9, acero, -L / 2 - 0.12, (yArribaSlots + yAbajoSlots) / 2, zBarra));
  const cabeza = new THREE.CylinderGeometry(0.2, 0.2, 0.18, 6);
  cabeza.rotateZ(Math.PI / 2);
  const tornilloMat = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.8, roughness: 0.35 });
  for (let i = 0; i < SLOTS; i++) {
    const t = malla(cabeza, tornilloMat);
    t.position.set(-L / 2 - 0.3, Y_SLOT - 1.2 - i * 2.03 + 0.875, zBarra);
    g.add(t);
  }
  // Manija de arriba atrás: un marco con la ranura oscura donde entran los dedos
  g.add(caja(0.35, 1.0, 6.2, acero, -L / 2 - 0.15, H - 0.75, -2.45, 0.12));
  const ranura = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.45), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }));
  ranura.rotation.y = -Math.PI / 2;
  ranura.position.set(-L / 2 - 0.33, H - 0.75, -2.45);
  g.add(ranura);
  // Tornillos de mano: cabeza moleteada negra con la arandela dorada (paneles de los lados y soporte de la fuente)
  const mano = new THREE.CylinderGeometry(0.42, 0.42, 0.45, 18);
  mano.rotateZ(Math.PI / 2);
  const arandela = new THREE.CylinderGeometry(0.46, 0.46, 0.08, 18);
  arandela.rotateZ(Math.PI / 2);
  const negroMano = new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.55, metalness: 0.3 });
  const laton = new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: 0.9, roughness: 0.35 });
  const tornillosMano: [number, number][] = [
    ...[14, 25, 36].flatMap((y): [number, number][] => [[y, -W / 2 + 0.9], [y, W / 2 - 0.9]]),
    [FUENTE.y - 0.5, -FUENTE.ancho / 2 - 0.4], [FUENTE.y + 9.1, FUENTE.ancho / 2 + 0.4],
  ];
  for (const [y, z] of tornillosMano) {
    const c = malla(mano, negroMano);
    c.position.set(-L / 2 - 0.35, y, z);
    const a = malla(arandela, laton);
    a.position.set(-L / 2 - 0.08, y, z);
    g.add(c, a);
  }

  // Cubierta de la fuente: techo perforado (solo delante de la bandeja: por detrás pasan los cables) y la tapa del
  // lado del vidrio, perforada y a ras con él; esa tapa se aclara al mirarla para ver la fuente
  const fondoTecho = W / 2 - 0.3 - BANDEJA_Z;
  const largoTecho = L / 2 - 5.0 - (-L / 2 + 0.4);
  const techoCub = new THREE.MeshStandardMaterial({
    map: texturaPerforada(largoTecho, fondoTecho, 30, '#1e1f22', [{ x0: 1.0, y0: 0.8, x1: largoTecho - 1.0, y1: fondoTecho - 0.8 }], Y_CHICA),
    metalness: 0.4, roughness: 0.55,
  });
  // Los agujeros del techo de la cubierta no se recortan: la textura los deja transparentes y el material no es
  // transparente, así que se ven del color de fondo de la textura (negro), como la fuente en sombra debajo
  const cubiertaArriba = caja(largoTecho, 0.4, fondoTecho, [adentro, adentro, techoCub, adentro, adentro, adentro], (-L / 2 + 0.4 + L / 2 - 5.0) / 2, CUBIERTA - 0.2, BANDEJA_Z + fondoTecho / 2);
  g.add(cubiertaArriba);
  const tapaForma = rect(new THREE.Shape(), -L / 2 + 0.2, PIES, XF - 0.1, CUBIERTA + 0.1);
  const tapaHueco = { x0: -L / 2 + 0.8, x1: XF - 0.7, y0: PIES + 0.6, y1: CUBIERTA - 0.5 };
  tapaForma.holes.push(agujero(tapaHueco.x0, tapaHueco.y0, tapaHueco.x1, tapaHueco.y1));
  const tapaLado = malla(chapa(tapaForma, 0.12), acero);
  tapaLado.position.z = W / 2 - 0.2;
  const anchoTapa = tapaHueco.x1 - tapaHueco.x0;
  const altoTapa = tapaHueco.y1 - tapaHueco.y0;
  const tapaPerf = malla(new THREE.PlaneGeometry(anchoTapa, altoTapa),
    matPerforado(texturaPerforada(anchoTapa, altoTapa, 40, NEGRO_CHAPA, [{ x0: 0.1, y0: 0.1, x1: anchoTapa - 0.1, y1: altoTapa - 0.1 }], Y_CHICA)));
  tapaPerf.position.set((tapaHueco.x0 + tapaHueco.x1) / 2, (tapaHueco.y0 + tapaHueco.y1) / 2, W / 2 - 0.14);
  g.add(tapaLado, tapaPerf);
  cara([tapaLado, tapaPerf], new THREE.Vector3(0, CUBIERTA / 2, W / 2), new THREE.Vector3(0, 0, 1));

  // Vidrio templado ahumado, sin marco (se retira en el paso 6 y se cierra en el 11). mundo.ts pone el grupo en
  // z = W/2 + 0,25: el vidrio queda a ras del marco.
  const vidrio = new THREE.Group();
  const x0v = -L / 2 + 0.2;
  const x1v = XF - 0.1;
  const y0v = CUBIERTA + 0.15;
  const y1v = H - TECHO - 0.05;
  const cristal = new THREE.Mesh(new THREE.PlaneGeometry(x1v - x0v, y1v - y0v),
    new THREE.MeshStandardMaterial({ color: 0x5d6873, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 }));
  cristal.position.set((x0v + x1v) / 2, (y0v + y1v) / 2, -0.45);
  vidrio.add(cristal);
  // Canto del vidrio: un borde oscuro fino, como se ve el canto de un templado de 4 mm
  const canto = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(x1v - x0v, y1v - y0v, 0.4)), new THREE.LineBasicMaterial({ color: 0x0c0d0f }));
  canto.position.copy(cristal.position);
  vidrio.add(canto);
  g.add(vidrio);

  for (const o of g.children) o.receiveShadow = true;
  return { grupo: g, caras, vidrio, separadores, tapas, ventiladores };
}
