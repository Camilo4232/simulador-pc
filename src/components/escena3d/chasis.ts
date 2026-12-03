// Chasis Corsair FRAME 4000D RS, hecho en código. Las medidas generales (46 × 48 × 23 cm) están en medidas.ts; la
// distribución sigue lo que dice el documento: media torre, 3 ventiladores RS120 al frente, filtros de polvo, cubierta
// de la fuente, brazo antipandeo y USB-C al frente. El resto es esquema: chapa negra con pintura en polvo, frente y techo
// de chapa perforada (se ve el ventilador detrás), rieles con ranuras en el frente, panel de vidrio templado con su
// borde serigrafiado en negro y patas con goma. Sin logos.
//
// Ejes: x a lo largo (frente en +x, panel trasero en −x), y hacia arriba desde el piso, z a lo ancho (lado abierto, el
// del vidrio, en +z; la bandeja de la placa hacia −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano, perforadoEn } from './acabados';
import { AGUJEROS, BANDEJA_Z, CHASIS3D, FUENTE, PCIE, PLACA_CM, PLACA_EN_CHASIS, PUERTOS_TRASEROS, SEPARADOR } from './medidas';
import type { Materiales } from './modelos';
import { crearVentilador120 } from './ventilador';

/** Cara del chasis que se vuelve transparente cuando mira hacia la cámara (opción "ver a través"). */
export interface CaraChasis {
  mats: THREE.MeshStandardMaterial[];
  /** Contorno de la cara: aparece al aclararla, para que la torre no se vea cortada. */
  bordes: THREE.LineBasicMaterial[];
  /** Centro y normal hacia afuera, en el sistema del chasis. */
  centro: THREE.Vector3;
  normal: THREE.Vector3;
}

export interface ChasisModelo {
  grupo: THREE.Group;
  caras: CaraChasis[];
  vidrio: THREE.Group;
  separadores: THREE.Mesh[];
  /** Tapas de los slots de expansión, de arriba hacia abajo. */
  tapas: THREE.Object3D[];
  ventiladores: THREE.Object3D[];
}

/** Caja con bordes redondeados (o recta si r = 0), con su base en y = 0. */
function bloque(w: number, h: number, d: number, mat: THREE.Material, r = 0.04): THREE.Mesh {
  const radio = Math.min(r, w / 2, h / 2, d / 2);
  const g = radio > 0.001 ? new RoundedBoxGeometry(w, h, d, 2, radio) : new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function en<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/** Marco rectangular plano (a × b, con un borde de ancho `bx` a los lados y `by` arriba y abajo), extruido `hondo`. */
function marcoPlano(a: number, b: number, bx: number, by: number, hondo: number, r = 0.35): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const [x, y] = [a / 2, b / 2];
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const h = new THREE.Path();
  const [ix, iy] = [x - bx, y - by];
  h.moveTo(-ix, -iy);
  h.lineTo(-ix, iy);
  h.lineTo(ix, iy);
  h.lineTo(ix, -iy);
  h.closePath();
  s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: hondo, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
}

/** Chapa perforada (plano de dos caras) que deja ver lo que hay detrás. */
function chapaPerforada(ancho: number, alto: number, paso: number, color = 0x1b1d20, tipo: 'redondo' | 'hexagonal' = 'redondo', abierto = 0.45): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color, metalness: 0.45, roughness: 0.5, alphaMap: perforadoEn(tipo, ancho, alto, paso, 8, abierto), transparent: true, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
  m.receiveShadow = true;
  return m;
}

/** Corsair FRAME 4000D RS abierto: estructura, malla frontal y superior, 3 ventiladores RS120, bandeja con
 *  separadores micro-ATX, pasacables, tapas de los slots, cubierta de la fuente y el panel de vidrio. */
export function crearChasis(m: Materiales): ChasisModelo {
  const { largo: L, alto: H, ancho: W, cubierta } = CHASIS3D;
  const g = new THREE.Group();
  // Pintura en polvo: el grano va en centímetros en las formas extruidas (UV en cm) y repetido en las cajas (UV de 0 a 1
  // por cara)
  const pintura = (color: number, escala: number) => {
    const { normal, rugosidad } = mapasGrano(escala);
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.58, normalMap: normal, roughnessMap: rugosidad });
    mat.normalScale.set(0.3, 0.3);
    return mat;
  };
  const chapa = pintura(0x1d1f22, 1 / 22);
  const chapaCm = pintura(0x1d1f22, 2.0);
  const bandejaMat = pintura(0x2a2d31, 1 / 22);
  const plastico = new THREE.MeshStandardMaterial({ color: 0x141517, metalness: 0.05, roughness: 0.55 });

  // Caras que se aclaran al mirarlas de frente: cada una con su propio material (siempre "transparent", para no
  // recompilar el sombreador al cambiar la opacidad)
  const caras: CaraChasis[] = [];
  const cara = (mallas: THREE.Mesh[], centro: THREE.Vector3, normalCara: THREE.Vector3) => {
    const mats = mallas.map((x) => {
      const mat = (x.material as THREE.MeshStandardMaterial).clone();
      mat.transparent = true;
      x.material = mat;
      return mat;
    });
    // Contorno recto de la primera malla (la cara de afuera), como el marco de un vidrio ahumado
    const malla = mallas[0]!;
    malla.geometry.computeBoundingBox();
    const caja = malla.geometry.boundingBox!;
    const geo = new THREE.BoxGeometry(...caja.getSize(new THREE.Vector3()).toArray());
    geo.translate(...caja.getCenter(new THREE.Vector3()).toArray());
    const borde = new THREE.LineBasicMaterial({ color: 0x9aa1a9, transparent: true, opacity: 0, depthWrite: false });
    malla.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), borde));
    caras.push({ mats, bordes: [borde], centro, normal: normalCara });
  };

  // --- Piso con patas, techo y frente de malla, parte trasera, bandeja y lado cerrado -------------------------------
  g.add(en(bloque(L, 0.5, W, chapa, 0.1), 0, 0, 0));
  // Patas con su goma (quedan dentro de la altura del piso para no cambiar la altura de la torre)
  for (const x of [-L / 2 + 4, L / 2 - 4]) for (const z of [-W / 2 + 2.5, W / 2 - 2.5]) {
    g.add(en(bloque(5.2, 0.22, 2.6, plastico, 0.1), x, -0.02, z));
  }
  // Filtro de polvo de abajo, debajo de la fuente: una franja de malla fina que asoma por la parte trasera
  const filtroAbajo = chapaPerforada(FUENTE.largo + 4, W - 3, 0.18, 0x0f1012, 'hexagonal', 0.55);
  filtroAbajo.rotation.x = -Math.PI / 2;
  filtroAbajo.position.set(-L / 2 + FUENTE.largo / 2 + 2.5, 0.52, 0);
  g.add(filtroAbajo);

  // Techo: marco de chapa con la malla perforada adentro (se ve a través hacia el interior)
  const techoMarcoGeo = marcoPlano(L, W, 2.2, 1.6, 0.45, 0.6);
  techoMarcoGeo.rotateX(-Math.PI / 2);
  const techo = new THREE.Mesh(techoMarcoGeo, chapaCm);
  techo.position.y = H - 0.5;
  techo.castShadow = true;
  techo.receiveShadow = true;
  const techoMalla = chapaPerforada(L - 4.4, W - 3.2, 0.32);
  techoMalla.rotation.x = -Math.PI / 2;
  techoMalla.position.y = H - 0.15;
  g.add(techo, techoMalla);
  cara([techo, techoMalla], new THREE.Vector3(0, H, 0), new THREE.Vector3(0, 1, 0));

  // Frente: marco con esquinas redondeadas y malla perforada; los ventiladores se ven detrás
  const frenteMarcoGeo = marcoPlano(W, H, 1.3, 2.4, 1.0, 0.8);
  frenteMarcoGeo.rotateY(Math.PI / 2);
  const frente = new THREE.Mesh(frenteMarcoGeo, chapaCm);
  frente.position.set(L / 2 - 1.1, H / 2, 0);
  frente.castShadow = true;
  frente.receiveShadow = true;
  const frenteMalla = chapaPerforada(W - 2.6, H - 4.8, 0.3, 0x1b1d20, 'redondo', 0.4);
  frenteMalla.rotation.y = Math.PI / 2;
  frenteMalla.position.set(L / 2 - 0.35, H / 2, 0);
  // Filtro de polvo fino detrás de la malla (más oscuro)
  const filtro = chapaPerforada(W - 2.8, H - 5, 0.12, 0x0b0c0d, 'hexagonal', 0.5);
  filtro.rotation.y = Math.PI / 2;
  filtro.position.set(L / 2 - 0.85, H / 2, 0);
  g.add(frente, frenteMalla, filtro);
  cara([frente, frenteMalla, filtro], new THREE.Vector3(L / 2, H / 2, 0), new THREE.Vector3(1, 0, 0));

  const bandeja = en(bloque(L - 1, H - 1, 0.3, bandejaMat, 0.05), 0, 0.5, BANDEJA_Z - 0.15);
  const ladoCerrado = en(bloque(L, H, 0.4, chapa, 0.05), 0, 0, -W / 2 + 0.2);
  g.add(panelTrasero(chapaCm, m), bandeja, ladoCerrado);
  // Desde el lado cerrado se ve a través del panel y de la bandeja
  cara([ladoCerrado, bandeja], new THREE.Vector3(0, H / 2, -W / 2), new THREE.Vector3(0, 0, -1));

  // Columnas del lado abierto: el riel frontal lleva una fila de ranuras (donde se enganchan los accesorios)
  for (const x of [-L / 2 + 0.5, L / 2 - 0.5]) g.add(en(bloque(1.0, H, 1.0, chapa, 0.2), x, 0, W / 2 - 0.5));
  g.add(en(bloque(L, 1.0, 1.0, chapa, 0.2), 0, H - 1.0, W / 2 - 0.5));
  const ranuras = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.1, 0.4), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }), 26);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) {
    mm.makeTranslation(L / 2 - 1.02, 2.2 + i * 1.7, W / 2 - 0.5);
    ranuras.setMatrixAt(i, mm);
  }
  g.add(ranuras);

  // Tres ventiladores RS120 al frente, soplando hacia adentro (−x)
  const ventiladores: THREE.Object3D[] = [];
  for (const y of [12.5, 25, 37.5]) {
    const v = crearVentilador120();
    v.position.set(L / 2 - 2.6, y, 0);
    g.add(v);
    ventiladores.push(v);
  }
  // Soportes verticales de los ventiladores (rieles a los dos lados)
  for (const z of [-6.3, 6.3]) g.add(en(bloque(0.6, H - 4, 0.5, chapa, 0.08), L / 2 - 4.1, 2, z));

  // Separadores micro-ATX (en los agujeros de la placa) y pasacables con goma
  const sepGeo = new THREE.CylinderGeometry(0.32, 0.32, SEPARADOR, 6);
  sepGeo.rotateX(Math.PI / 2);
  const separadores = AGUJEROS.map(([x, z]) => {
    const s = new THREE.Mesh(sepGeo, m.metal.clone());
    s.position.set(PLACA_EN_CHASIS.x + x, PLACA_EN_CHASIS.y - z, BANDEJA_Z + SEPARADOR / 2);
    s.castShadow = true;
    g.add(s);
    return s;
  });
  const goma = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.85 });
  for (const y of [25, 32, 39]) {
    const pasa = bloque(1.2, 5.0, 0.4, goma, 0.55);
    pasa.position.set(PLACA_EN_CHASIS.x + PLACA_CM / 2 + 2.4, y - 2.5, BANDEJA_Z + 0.05);
    g.add(pasa);
    // La goma tiene una ranura al medio, por donde pasan los cables
    const corte = bloque(0.12, 4.2, 0.42, new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 1 }), 0);
    corte.position.set(pasa.position.x, y - 2.1, BANDEJA_Z + 0.06);
    g.add(corte);
  }

  // Tapas de los slots de expansión (atrás), alineadas con la PCIe superior: chapa con ranuras de ventilación
  const tapas: THREE.Object3D[] = [];
  const ySlot = PLACA_EN_CHASIS.y - PCIE.zs.PCIE_SUP!;
  const tapaMat = new THREE.MeshStandardMaterial({
    color: 0x1f2124, metalness: 0.4, roughness: 0.5, alphaMap: perforadoEn('hexagonal', 11, 1.75, 0.2, 8, 0.5), alphaTest: 0.5, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const t = new THREE.Group();
    const placaTapa = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5), tapaMat);
    placaTapa.rotation.y = Math.PI / 2;
    placaTapa.position.set(0, 0.875, 0);
    placaTapa.castShadow = true;
    t.add(placaTapa);
    // Bordes doblados y la pestaña con el tornillo
    for (const dz of [-5.25, 5.25]) t.add(en(bloque(0.15, 1.75, 0.5, chapa, 0.03), 0, 0, dz));
    for (const dy of [0, 1.6]) t.add(en(bloque(0.15, 0.15, 11, chapa, 0.03), 0, dy, 0));
    t.position.set(-L / 2 + 0.55, ySlot - 1.2 - i * 2.03, BANDEJA_Z + 6.2);
    g.add(t);
    tapas.push(t);
  }

  // Cubierta de la fuente: techo (solo delante de la bandeja: por detrás pasan los cables) y lateral perforado, con
  // abertura sobre la fuente para verla
  const fondoTecho = W / 2 - 0.5 - BANDEJA_Z;
  g.add(en(bloque(L - 1.6, 0.4, fondoTecho, chapa, 0.08), -0.2, cubierta - 0.4, BANDEJA_Z + fondoTecho / 2));
  const lateral = bloque(L - FUENTE.largo - 5, cubierta - 0.5, 0.35, chapa, 0.08);
  lateral.position.set(-L / 2 + FUENTE.largo + 2.5 + (L - FUENTE.largo - 5) / 2, 0.5, W / 2 - 1.2);
  g.add(lateral);
  const rejilla = chapaPerforada(14, 6, 0.36);
  rejilla.position.set(lateral.position.x + 2, cubierta / 2 + 0.2, W / 2 - 1.0);
  g.add(rejilla);
  cara([lateral, rejilla], new THREE.Vector3(0, cubierta / 2, W / 2), new THREE.Vector3(0, 0, 1));

  // Panel de vidrio templado (se retira en el paso 6 y se cierra en el 11): vidrio con reflejos y el borde serigrafiado
  const vidrio = new THREE.Group();
  const cristal = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.6, H - 0.6), new THREE.MeshPhysicalMaterial({
    color: 0xc8d4dc, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide,
    envMapIntensity: 2.4, specularIntensity: 0.25,
  }));
  cristal.position.y = H / 2;
  vidrio.add(cristal);
  // Borde negro (serigrafía del vidrio) y canto
  const serigrafia = new THREE.Mesh(marcoPlano(L - 0.6, H - 0.6, 1.6, 1.6, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.15, metalness: 0.2 }));
  serigrafia.position.set(0, H / 2, -0.03);
  vidrio.add(serigrafia);
  const canto = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L - 0.6, H - 0.6, 0.4)), new THREE.LineBasicMaterial({ color: 0x0c0d0f }));
  canto.position.y = H / 2;
  vidrio.add(canto);
  g.add(vidrio);

  // Panel de arriba, al frente: botón de encendido con su luz, USB-C, dos USB-A y el conector de audio
  const io = en(bloque(3.2, 0.12, 16, plastico, 0.3), L / 2 - 4, H - 0.02, 0.5);
  g.add(io);
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.35, 32), new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.8, roughness: 0.3 }));
  boton.position.set(L / 2 - 4, H + 0.17, 5);
  boton.castShadow = true;
  g.add(boton);
  const aroBoton = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 40), m.metal);
  aroBoton.rotation.x = Math.PI / 2;
  aroBoton.position.set(L / 2 - 4, H + 0.12, 5);
  g.add(aroBoton);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x1b2a1f, emissive: 0x000000 }));
  led.position.set(L / 2 - 4, H + 0.2, 7);
  led.name = 'led-encendido';
  g.add(led);
  const negroPuerto = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.9 });
  const lengueta = new THREE.MeshStandardMaterial({ color: 0x2c63c9, roughness: 0.5 });
  const puerto = (z: number, ancho: number, largo: number, r: number, conLengueta: boolean) => {
    const p = bloque(largo, 0.14, ancho, negroPuerto, r);
    p.position.set(L / 2 - 4, H + 0.04, z);
    g.add(p);
    if (conLengueta) g.add(en(bloque(largo * 0.4, 0.15, ancho * 0.75, lengueta, 0.02), L / 2 - 4 + largo * 0.18, H + 0.04, z));
  };
  puerto(-5.8, 0.9, 0.32, 0.12, false); // USB-C
  puerto(-4.2, 1.3, 0.55, 0.03, true); // USB-A
  puerto(-2.4, 1.3, 0.55, 0.03, true); // USB-A
  const audio = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16), negroPuerto);
  audio.position.set(L / 2 - 4, H + 0.06, -0.9);
  g.add(audio);

  for (const o of g.children) o.receiveShadow = true;
  return { grupo: g, caras, vidrio, separadores, tapas, ventiladores };
}

/** Panel trasero con sus aberturas (puertos de la placa, slots de expansión y fuente) y la rejilla del ventilador. */
function panelTrasero(chapa: THREE.Material, m: Materiales): THREE.Group {
  const { largo: L, alto: H, ancho: W } = CHASIS3D;
  const g = new THREE.Group();
  // La forma se dibuja en (−z, y) y se extruye 0,4 cm; al girarla queda en el plano yz del panel trasero
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  s.lineTo(W / 2, 0);
  s.lineTo(W / 2, H);
  s.lineTo(-W / 2, H);
  s.closePath();
  const hueco = (z0: number, z1: number, y0: number, y1: number) => {
    const h = new THREE.Path();
    h.moveTo(-z1, y0);
    h.lineTo(-z1, y1);
    h.lineTo(-z0, y1);
    h.lineTo(-z0, y0);
    h.closePath();
    s.holes.push(h);
  };
  const P = PUERTOS_TRASEROS;
  hueco(P.zMin, P.zMax, P.yMin, P.yMax);
  // Abertura de las tapas de los slots (las mismas medidas que en crearChasis)
  const ySlot = PLACA_EN_CHASIS.y - PCIE.zs.PCIE_SUP!;
  hueco(BANDEJA_Z + 0.7, BANDEJA_Z + 11.7, ySlot - 1.2 - 4 * 2.03 - 0.35, ySlot - 1.2 + 1.75 + 0.35);
  hueco(-FUENTE.ancho / 2 + 0.3, FUENTE.ancho / 2 - 0.3, 1.0, 9.2);
  // Hueco del ventilador trasero (lo cubre la chapa en panal)
  const yVent = (P.yMin + P.yMax) / 2;
  const zVent = P.zMax + 7.5;
  const circulo = new THREE.Path();
  circulo.absarc(-zVent, yVent, 5.4, 0, Math.PI * 2, true);
  s.holes.push(circulo);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 48 });
  geo.rotateY(Math.PI / 2);
  const panel = new THREE.Mesh(geo, chapa);
  panel.position.x = -L / 2;
  panel.castShadow = true;
  panel.receiveShadow = true;
  g.add(panel);
  // Rejilla del ventilador trasero en panal, con las ranuras de ajuste de altura a los lados
  const rejilla = new THREE.Mesh(new THREE.CircleGeometry(5.45, 48), new THREE.MeshStandardMaterial({
    color: 0x1b1d20, metalness: 0.45, roughness: 0.5, alphaMap: perforadoEn('hexagonal', 10.9, 10.9, 0.42, 8, 0.72), transparent: true, side: THREE.DoubleSide,
  }));
  rejilla.rotation.y = -Math.PI / 2;
  rejilla.position.set(-L / 2 + 0.2, yVent, zVent);
  g.add(rejilla);
  const ranura = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 1 });
  for (const dz of [-5.25, 5.25]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.2), ranura);
    r.rotation.y = -Math.PI / 2;
    r.position.set(-L / 2 - 0.01, yVent, zVent + dz);
    g.add(r);
  }
  // Tornillos de mano del panel de vidrio (atrás, del lado abierto)
  const tornillo = new THREE.CylinderGeometry(0.42, 0.42, 0.5, 18);
  tornillo.rotateZ(Math.PI / 2);
  for (const y of [6, H - 6]) {
    const t = new THREE.Mesh(tornillo, m.metalOscuro);
    t.position.set(-L / 2 - 0.25, y, W / 2 - 1.0);
    t.castShadow = true;
    g.add(t);
  }
  // Los puertos de la abertura los pone la placa: su escudo viene montado y llena el hueco
  return g;
}
