// Modelos 3D hechos en código (sin archivos externos). Medidas en cm. Las que vienen del documento: SSD M.2 2280,
// módulos DDR5. El resto son proporciones de cada formato, en esquema. Las piezas modeladas en detalle tienen su propio
// archivo: placa.ts (ASUS B850M-A), gpu.ts (RTX 5060) y freezer.ts (Freezer 36).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  AGUJEROS, BANDEJA_Z, BOLSA, CAJA, CHASIS3D, DIMM, FUENTE, MONITOR, PCIE, PLACA_CM, PLACA_EN_CHASIS, PUERTOS_TRASEROS,
  SEPARADOR, TAPETE, UPS3D,
} from './medidas';
import { texturaCaja, texturaEtiqueta, texturaGrabado, texturaMalla, texturaRotulo, texturaTapete } from './texturas';

export interface Materiales {
  metal: THREE.MeshStandardMaterial;
  metalOscuro: THREE.MeshStandardMaterial;
  aluminio: THREE.MeshStandardMaterial;
  negro: THREE.MeshStandardMaterial;
  grisClaro: THREE.MeshStandardMaterial;
  dorado: THREE.MeshStandardMaterial;
  cobre: THREE.MeshStandardMaterial;
  sustrato: THREE.MeshStandardMaterial;
  chip: THREE.MeshStandardMaterial;
}

export function crearMateriales(): Materiales {
  const m = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    metal: m({ color: 0xc3c8ce, metalness: 0.9, roughness: 0.32 }),
    metalOscuro: m({ color: 0x3b3f45, metalness: 0.75, roughness: 0.42 }),
    aluminio: m({ color: 0xd6d9dc, metalness: 0.85, roughness: 0.38 }),
    negro: m({ color: 0x17181b, metalness: 0.05, roughness: 0.62 }),
    grisClaro: m({ color: 0xd9dbde, metalness: 0.0, roughness: 0.55 }),
    dorado: m({ color: 0xd6b25a, metalness: 1.0, roughness: 0.28 }),
    cobre: m({ color: 0xb87333, metalness: 1.0, roughness: 0.3 }),
    sustrato: m({ color: 0x2f5a3c, metalness: 0.1, roughness: 0.6 }),
    chip: m({ color: 0x101112, metalness: 0.2, roughness: 0.45 }),
  };
}

/** Caja con bordes redondeados (o recta si r = 0), con su base en y = 0 si `apoyada`. */
function bloque(w: number, h: number, d: number, mat: THREE.Material, r = 0.04, apoyada = true): THREE.Mesh {
  const radio = Math.min(r, w / 2, h / 2, d / 2);
  const g = radio > 0.001 ? new RoundedBoxGeometry(w, h, d, 2, radio) : new THREE.BoxGeometry(w, h, d);
  if (apoyada) g.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function en<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

// --- Mesa ---------------------------------------------------------------------------------------------------

export function crearTapete(): THREE.Mesh {
  const t = texturaTapete();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  const mesh = bloque(TAPETE.ancho, 0.3, TAPETE.fondo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0.4);
  mesh.position.y = -0.3;
  mesh.castShadow = false;
  return mesh;
}

export function crearCaja(nombre: string): THREE.Group {
  const g = new THREE.Group();
  const lados = new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.85 });
  const tapa = new THREE.MeshStandardMaterial({ map: texturaCaja(nombre), roughness: 0.8 });
  const geo = new THREE.BoxGeometry(CAJA.ancho, CAJA.alto, CAJA.fondo);
  geo.translate(0, CAJA.alto / 2, 0);
  // Un material por cara: +x, -x, +y (tapa), -y, +z, -z
  const caja = new THREE.Mesh(geo, [lados, lados, tapa, lados, lados, lados]);
  caja.castShadow = true;
  caja.receiveShadow = true;
  g.add(caja);
  g.position.set(CAJA.x, 0, CAJA.z);
  return g;
}

export function crearBolsa(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x8e8a93, metalness: 0.6, roughness: 0.42, clearcoat: 0.5, transparent: true, opacity: 0.9 });
  const bolsa = bloque(BOLSA.ancho, 0.25, BOLSA.fondo, mat, 0.12);
  g.add(bolsa);
  // Cierre de la bolsa
  g.add(en(bloque(BOLSA.ancho * 0.96, 0.08, 1.2, new THREE.MeshStandardMaterial({ color: 0x8c8189, roughness: 0.5 }), 0.04), 0, 0.25, -BOLSA.fondo / 2 + 1.4));
  g.position.set(BOLSA.x, 0, BOLSA.z);
  return g;
}

// --- Piezas ---------------------------------------------------------------------------------------------------

/** Procesador AM5 (o el Intel de prueba, rectangular). El triángulo dorado queda en la esquina (-x, +z) sin girar. */
export function crearCpu(m: Materiales, intel: boolean, lineas: string[]): THREE.Group {
  const g = new THREE.Group();
  const [w, d] = intel ? [3.75, 4.5] : [4.0, 4.0];
  g.add(bloque(w, 0.12, d, m.sustrato, 0.03));
  const ihs = new THREE.Shape();
  const a = (intel ? 3.0 : 3.4) / 2;
  const b = (intel ? 3.6 : 3.4) / 2;
  ihs.moveTo(-a, -b);
  ihs.lineTo(a, -b);
  if (intel) {
    ihs.lineTo(a, b);
  } else {
    // Recortes laterales del IHS de AM5
    for (const z of [-0.9, 0.5]) {
      ihs.lineTo(a, z);
      ihs.lineTo(a - 0.45, z);
      ihs.lineTo(a - 0.45, z + 0.5);
      ihs.lineTo(a, z + 0.5);
    }
    ihs.lineTo(a, b);
  }
  ihs.lineTo(-a, b);
  if (!intel) {
    for (const z of [0.5, -0.9]) {
      ihs.lineTo(-a, z + 0.5);
      ihs.lineTo(-a + 0.45, z + 0.5);
      ihs.lineTo(-a + 0.45, z);
      ihs.lineTo(-a, z);
    }
  }
  ihs.closePath();
  const geo = new THREE.ExtrudeGeometry(ihs, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.12, 0);
  const tapa = new THREE.Mesh(geo, m.metal);
  tapa.castShadow = true;
  g.add(tapa);
  const grabado = new THREE.Mesh(new THREE.PlaneGeometry(2 * a * 0.9, 2 * b * 0.6), new THREE.MeshStandardMaterial({ map: texturaGrabado(lineas), metalness: 0.85, roughness: 0.35, transparent: true, opacity: 0.9 }));
  grabado.rotation.x = -Math.PI / 2;
  grabado.position.y = 0.48;
  g.add(grabado);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0.6, 0);
  tri.lineTo(0, -0.6);
  tri.closePath();
  const t = new THREE.Mesh(new THREE.ShapeGeometry(tri), m.dorado);
  t.rotation.x = -Math.PI / 2;
  t.position.set(-w / 2 + 0.08, 0.125, d / 2 - 0.08);
  g.add(t);
  // Pasta térmica (aparece al aplicarla)
  const pasta = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.4 }));
  pasta.scale.y = 0.35;
  pasta.position.y = 0.47;
  pasta.name = 'pasta';
  pasta.visible = false;
  g.add(pasta);
  return g;
}

/** Módulo de memoria parado (largo en z). DDR5 con disipador y barra de luz; el DDR4 de prueba, sin disipador. */
export function crearModuloRam(m: Materiales, ddr4: boolean): THREE.Group {
  const g = new THREE.Group();
  const largo = DIMM.largo - 0.2;
  g.add(en(bloque(0.1, 3.1, largo, ddr4 ? new THREE.MeshStandardMaterial({ color: 0x2c6b3f, roughness: 0.6 }) : m.sustrato, 0.02), 0, 0, 0));
  g.add(en(bloque(0.11, 0.35, largo * 0.94, m.dorado, 0.01), 0, 0.02, 0));
  if (ddr4) {
    for (let i = 0; i < 8; i++) g.add(en(bloque(0.32, 0.9, 1.0, m.chip, 0.03), 0, 1.2, -largo / 2 + 1.0 + i * 1.6));
  } else {
    const disip = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.7, roughness: 0.35 });
    g.add(en(bloque(0.55, 3.3, largo, disip, 0.08), 0, 0.5, 0));
    g.add(en(bloque(0.58, 0.18, largo * 0.98, m.metal, 0.05), 0, 2.3, 0));
    // Barra de luz difusa (apagada: la placa no tiene energía en la mesa)
    const luz = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.35, transparent: true, opacity: 0.85 });
    const barra = en(bloque(0.36, 0.32, largo * 0.95, luz, 0.1), 0, 3.8, 0);
    barra.name = 'luz';
    g.add(barra);
  }
  return g;
}

/** SSD M.2 2280 (largo en x, el conector en x = 0). */
export function crearSsd(m: Materiales, nombre: string): THREE.Group {
  const g = new THREE.Group();
  const pcb = bloque(8.0, 0.08, 2.2, new THREE.MeshStandardMaterial({ color: 0x1d2420, roughness: 0.6 }), 0.02);
  pcb.position.x = 4.0;
  g.add(pcb);
  g.add(en(bloque(0.45, 0.06, 2.0, m.dorado, 0.01), 0.2, 0.02, 0));
  g.add(en(bloque(1.4, 0.15, 1.4, m.chip, 0.03), 1.6, 0.08, 0));
  g.add(en(bloque(1.8, 0.15, 1.5, m.chip, 0.03), 3.7, 0.08, 0));
  const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.8), new THREE.MeshStandardMaterial({ map: texturaEtiqueta(nombre), roughness: 0.7 }));
  etiqueta.rotation.x = -Math.PI / 2;
  etiqueta.position.set(5.2, 0.235, 0);
  g.add(etiqueta);
  return g;
}

/** Ventilador de 120 mm en el plano yz (sopla a lo largo de x). */
export function ventilador(m: Materiales, lado = 12): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-lado / 2, -lado / 2);
  s.lineTo(lado / 2, -lado / 2);
  s.lineTo(lado / 2, lado / 2);
  s.lineTo(-lado / 2, lado / 2);
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, lado * 0.47, 0, Math.PI * 2, true);
  s.holes.push(h);
  const marcoG = new THREE.ExtrudeGeometry(s, { depth: 2.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2, curveSegments: 40 });
  marcoG.translate(0, 0, -1.25);
  marcoG.rotateY(Math.PI / 2);
  const marcoM = new THREE.Mesh(marcoG, m.negro);
  marcoM.castShadow = true;
  g.add(marcoM);
  const rotor = new THREE.Group();
  const k = lado / 12;
  const cubo = new THREE.CylinderGeometry(1.9 * k, 1.9 * k, 2.0, 32);
  cubo.rotateZ(Math.PI / 2);
  rotor.add(new THREE.Mesh(cubo, m.negro));
  const matAspa = new THREE.MeshStandardMaterial({ color: 0x1f2023, roughness: 0.5 });
  for (let i = 0; i < 9; i++) {
    // Aspa radial (a lo largo de z), inclinada sobre su propio eje
    const aspa = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9 * k, 3.7 * k), matAspa);
    aspa.position.z = 3.75 * k;
    aspa.rotation.z = 0.55;
    const brazo = new THREE.Group();
    brazo.add(aspa);
    brazo.rotation.x = (i / 9) * Math.PI * 2;
    rotor.add(brazo);
  }
  rotor.name = 'rotor';
  g.add(rotor);
  return g;
}

/**
 * Disipador de torre. Freezer 36: 159 mm de alto, 4 heatpipes, 2 ventiladores de 120 mm en push-pull, soplando hacia
 * la parte trasera (−x). El de prueba: torre genérica de 175 mm con un ventilador.
 */
export function crearDisipadorTorre(m: Materiales, alto: number, dosVentiladores: boolean): { grupo: THREE.Group; ventilador: THREE.Vector3 } {
  const g = new THREE.Group();
  const alturaTorre = alto - 3.2;
  g.add(bloque(4.0, 0.6, 4.0, m.cobre, 0.1));
  g.add(en(bloque(4.6, 0.9, 3.2, m.negro, 0.2), 0, 0.6, 0));
  // Heatpipes: suben desde la base hasta la torre
  const tubo = new THREE.CylinderGeometry(0.3, 0.3, alturaTorre + 1.2, 14);
  tubo.translate(0, (alturaTorre + 1.2) / 2 + 0.6, 0);
  for (let i = 0; i < 4; i++) g.add(en(new THREE.Mesh(tubo, m.cobre), 0, 0, -1.35 + i * 0.9));
  // Torre de aletas (el Freezer 36 tiene 59 aletas de 0,4 mm; con sus dos ventiladores mide 126 × 104 × 159 mm)
  const n = dosVentiladores ? 59 : 44;
  const aleta = new THREE.BoxGeometry(5.0, 0.05, 12.4);
  const torre = new THREE.InstancedMesh(aleta, m.aluminio, n);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    mm.makeTranslation(0, 3.2 + (alturaTorre - 0.2) * (i / (n - 1)), 0);
    torre.setMatrixAt(i, mm);
  }
  torre.castShadow = true;
  torre.receiveShadow = true;
  g.add(torre);
  g.add(en(bloque(5.1, 0.35, 12.5, dosVentiladores ? m.negro : m.aluminio, 0.1), 0, alto - 0.35, 0));
  const yv = 3.2 + alturaTorre / 2;
  const v1 = ventilador(m);
  v1.position.set(3.85, yv, 0);
  g.add(v1);
  if (dosVentiladores) {
    const v2 = ventilador(m);
    v2.position.set(-3.85, yv, 0);
    g.add(v2);
  }
  return { grupo: g, ventilador: new THREE.Vector3(3.85, yv - 5.4, 5.4) };
}

// --- Chasis, fuente y tarjeta gráfica ------------------------------------------------------------------------------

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

/** Corsair FRAME 4000D RS abierto: estructura, malla frontal y superior, 3 ventiladores RS120, bandeja con
 *  separadores micro-ATX, pasacables, tapas de los slots, cubierta de la fuente y el panel de vidrio. */
export function crearChasis(m: Materiales): ChasisModelo {
  const { largo: L, alto: H, ancho: W, cubierta } = CHASIS3D;
  const g = new THREE.Group();
  const chapa = new THREE.MeshStandardMaterial({ color: 0x2a2d32, metalness: 0.5, roughness: 0.5 });
  const bandejaMat = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.45, roughness: 0.55 });
  const mallaTex = texturaMalla();
  mallaTex.repeat.set(10, 10);
  const malla = new THREE.MeshStandardMaterial({ map: mallaTex, metalness: 0.6, roughness: 0.5 });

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
    const malla = mallas[0]!;
    malla.geometry.computeBoundingBox();
    const caja = malla.geometry.boundingBox!;
    const geo = new THREE.BoxGeometry(...caja.getSize(new THREE.Vector3()).toArray());
    geo.translate(...caja.getCenter(new THREE.Vector3()).toArray());
    const borde = new THREE.LineBasicMaterial({ color: 0x9aa1a9, transparent: true, opacity: 0, depthWrite: false });
    malla.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), borde));
    caras.push({ mats, bordes: [borde], centro, normal });
  };

  // Piso, techo de malla, frente de malla, parte trasera y bandeja de la placa
  g.add(en(bloque(L, 0.5, W, chapa, 0.1), 0, 0, 0));
  const techo = en(bloque(L, 0.5, W, malla, 0.1), 0, H - 0.5, 0);
  const frente = en(bloque(1.2, H, W, malla, 0.2), L / 2 - 0.6, 0, 0);
  const bandeja = en(bloque(L - 1, H - 1, 0.3, bandejaMat, 0.05), 0, 0.5, BANDEJA_Z - 0.15);
  const ladoCerrado = en(bloque(L, H, 0.4, chapa, 0.05), 0, 0, -W / 2 + 0.2);
  g.add(techo, frente, panelTrasero(chapa), bandeja, ladoCerrado);
  cara([techo], new THREE.Vector3(0, H, 0), new THREE.Vector3(0, 1, 0));
  cara([frente], new THREE.Vector3(L / 2, H / 2, 0), new THREE.Vector3(1, 0, 0));
  // Desde el lado cerrado se ve a través del panel y de la bandeja
  cara([ladoCerrado, bandeja], new THREE.Vector3(0, H / 2, -W / 2), new THREE.Vector3(0, 0, -1));
  // Columnas del lado abierto
  for (const x of [-L / 2 + 0.5, L / 2 - 0.5]) g.add(en(bloque(1.0, H, 1.0, chapa, 0.2), x, 0, W / 2 - 0.5));
  g.add(en(bloque(L, 1.0, 1.0, chapa, 0.2), 0, H - 1.0, W / 2 - 0.5));

  // Tres ventiladores RS120 al frente, soplando hacia adentro (−x)
  const ventiladores: THREE.Object3D[] = [];
  for (const y of [12.5, 25, 37.5]) {
    const v = ventilador(m);
    v.position.set(L / 2 - 2.6, y, 0);
    g.add(v);
    ventiladores.push(v);
  }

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
  for (const y of [25, 32, 39]) {
    const pasa = bloque(1.2, 5.0, 0.4, new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.8 }), 0.55);
    pasa.position.set(PLACA_EN_CHASIS.x + PLACA_CM / 2 + 2.4, y - 2.5, BANDEJA_Z + 0.05);
    g.add(pasa);
  }

  // Tapas de los slots de expansión (atrás), alineadas con la PCIe superior
  const tapas: THREE.Object3D[] = [];
  const ySlot = PLACA_EN_CHASIS.y - PCIE.zs.PCIE_SUP!;
  for (let i = 0; i < 5; i++) {
    const t = bloque(0.15, 1.75, 11, m.metal, 0.03);
    t.position.set(-L / 2 + 0.55, ySlot - 1.2 - i * 2.03, BANDEJA_Z + 6.2);
    g.add(t);
    tapas.push(t);
  }

  // Cubierta de la fuente: techo (solo delante de la bandeja: por detrás pasan los cables) y lateral, con
  // abertura sobre la fuente para verla
  const fondoTecho = W / 2 - 0.5 - BANDEJA_Z;
  g.add(en(bloque(L - 1.6, 0.4, fondoTecho, chapa, 0.08), -0.2, cubierta - 0.4, BANDEJA_Z + fondoTecho / 2));
  const lateral = bloque(L - FUENTE.largo - 5, cubierta - 0.5, 0.35, chapa, 0.08);
  lateral.position.set(-L / 2 + FUENTE.largo + 2.5 + (L - FUENTE.largo - 5) / 2, 0.5, W / 2 - 1.2);
  g.add(lateral);
  const rejilla = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), malla);
  rejilla.position.set(lateral.position.x + 4, cubierta / 2, W / 2 - 1.0);
  g.add(rejilla);
  cara([lateral, rejilla], new THREE.Vector3(0, cubierta / 2, W / 2), new THREE.Vector3(0, 0, 1));

  // Panel de vidrio templado (se retira en el paso 6 y se cierra en el 11)
  const vidrio = new THREE.Group();
  const cristal = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.6, H - 0.6),
    new THREE.MeshStandardMaterial({ color: 0xcfe0ee, metalness: 0, roughness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  cristal.position.y = H / 2;
  vidrio.add(cristal);
  const marcoVidrio = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L - 0.6, H - 0.6, 0.4)), new THREE.LineBasicMaterial({ color: 0x0c0d0f }));
  marcoVidrio.position.y = H / 2;
  vidrio.add(marcoVidrio);
  g.add(vidrio);

  // Botón de encendido arriba, al frente, con su luz
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.35, 24), m.metal);
  boton.position.set(L / 2 - 4, H + 0.17, 5);
  g.add(boton);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x1b2a1f, emissive: 0x000000 }));
  led.position.set(L / 2 - 4, H + 0.2, 7);
  led.name = 'led-encendido';
  g.add(led);

  for (const o of g.children) o.receiveShadow = true;
  return { grupo: g, caras, vidrio, separadores, tapas, ventiladores };
}

/** Panel trasero con sus aberturas (puertos de la placa, slots de expansión y fuente) y la rejilla del ventilador. */
function panelTrasero(chapa: THREE.Material): THREE.Group {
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
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  const panel = new THREE.Mesh(geo, chapa);
  panel.position.x = -L / 2;
  panel.castShadow = true;
  panel.receiveShadow = true;
  g.add(panel);
  // Rejilla del ventilador trasero, a un lado de los puertos
  const tex = texturaMalla();
  tex.repeat.set(3, 3);
  const rejilla = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.5 }));
  rejilla.rotation.y = -Math.PI / 2;
  rejilla.position.set(-L / 2 - 0.02, (P.yMin + P.yMax) / 2, P.zMax + 7.5);
  g.add(rejilla);
  // Los puertos de la abertura los pone la placa: su escudo viene montado y llena el hueco
  return g;
}

/** Fuente ATX con el ventilador hacia abajo (rejilla en la cara inferior) y su nombre en el costado. */
export function crearFuente(m: Materiales, nombre: string, largo: number): THREE.Group {
  const g = new THREE.Group();
  const caja = bloque(largo, FUENTE.alto, FUENTE.ancho, new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.4, roughness: 0.5 }), 0.25);
  caja.position.x = largo / 2;
  g.add(caja);
  const tex = texturaMalla();
  tex.repeat.set(4, 4);
  const rejilla = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.5 }));
  rejilla.rotation.x = Math.PI / 2;
  rejilla.position.set(largo / 2, -0.01, 0);
  g.add(rejilla);
  const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(largo * 0.8, 1.6), new THREE.MeshStandardMaterial({ map: texturaRotulo(nombre), roughness: 0.6 }));
  rotulo.position.set(largo / 2, FUENTE.alto / 2, FUENTE.ancho / 2 + 0.01);
  g.add(rotulo);
  // Salida de cables (fuente no modular)
  g.add(en(bloque(0.3, 2.4, 3.0, m.negro, 0.1), largo + 0.1, FUENTE.alto - 3.4, 1.5));
  // Atrás: enchufe de poder e interruptor
  g.add(en(bloque(0.4, 2.2, 3.0, m.negro, 0.1), -0.15, FUENTE.alto - 4.2, -3.5));
  g.add(en(bloque(0.4, 1.4, 0.9, new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.5 }), 0.08), -0.15, FUENTE.alto - 3.6, -0.8));
  return g;
}

export interface EscritorioModelo {
  grupo: THREE.Group;
  /** Pantalla del monitor (negra mientras está apagado). */
  pantalla: THREE.Mesh;
  upsPantalla: THREE.Mesh;
  /** Puntos (en el mundo) de donde salen los cables: entrada DisplayPort del monitor, tableta y UPS. */
  entradaMonitor: THREE.Vector3;
  salidaTableta: THREE.Vector3;
  tomaUps: THREE.Vector3;
}

/** Escritorio (paso 12): mesa, monitor ProArt de 27", teclado y mouse, tableta y UPS. */
export function crearEscritorio(m: Materiales, nombres: { monitor: string; ups: string }): EscritorioModelo {
  const g = new THREE.Group();
  const madera = new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.7 });
  g.add(en(bloque(190, 3, 84, madera, 0.6), 0, -3, -4));

  // Monitor: base, columna, panel con bisel fino y pantalla
  const { x, z, ancho, alto, centroY } = MONITOR;
  const negroMate = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.3, roughness: 0.55 });
  g.add(en(bloque(26, 1.2, 20, m.metalOscuro, 0.5), x, 0, z + 2));
  g.add(en(bloque(5, centroY - 10, 3, m.metalOscuro, 0.4), x, 1.2, z - 2.2));
  g.add(en(bloque(ancho + 1.6, alto + 2.4, 2.4, negroMate, 0.3), x, centroY - (alto + 2.4) / 2 - 0.4, z));
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.22, metalness: 0.1 }));
  pantalla.position.set(x, centroY, z + 1.22);
  g.add(pantalla);
  const nombre = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.2), new THREE.MeshStandardMaterial({ map: texturaRotulo(nombres.monitor, 1400, 120), roughness: 0.6 }));
  nombre.position.set(x, centroY - alto / 2 - 1.0, z + 1.22);
  g.add(nombre);

  // Teclado y mouse MK540, tableta Wacom One M con su lápiz
  const teclado = new THREE.Group();
  teclado.add(bloque(46, 2.0, 15, negroMate, 0.5));
  const tecla = new THREE.BoxGeometry(1.6, 0.5, 1.6);
  const teclas = new THREE.InstancedMesh(tecla, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6 }), 21 * 5);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 21 * 5; i++) {
    mm.makeTranslation(-21 + (i % 21) * 2.05, 2.1, -5 + Math.floor(i / 21) * 2.3);
    teclas.setMatrixAt(i, mm);
  }
  teclado.add(teclas);
  teclado.position.set(x + 2, 0, 16);
  g.add(teclado);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), negroMate);
  mouse.scale.set(0.9, 0.55, 1.4);
  mouse.position.set(x + 34, 0.8, 18);
  mouse.castShadow = true;
  g.add(mouse);
  const tableta = new THREE.Group();
  tableta.add(bloque(26, 0.9, 18, negroMate, 0.8));
  tableta.add(en(bloque(21, 0.05, 13.5, new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.8 }), 0.2), 0, 0.9, 0.5));
  const lapiz = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 15, 12), negroMate);
  lapiz.rotation.z = Math.PI / 2;
  lapiz.rotation.y = 0.3;
  lapiz.position.set(0, 1.4, 11);
  tableta.add(lapiz);
  tableta.position.set(x - 42, 0, 14);
  g.add(tableta);

  // UPS con su pantalla al frente
  const ups = bloque(UPS3D.ancho, UPS3D.alto, UPS3D.fondo, negroMate, 0.6);
  ups.position.set(UPS3D.x, 0, UPS3D.z);
  g.add(ups);
  const upsPantalla = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  upsPantalla.position.set(UPS3D.x, UPS3D.alto - 6, UPS3D.z + UPS3D.fondo / 2 + 0.02);
  g.add(upsPantalla);
  const upsNombre = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.3), new THREE.MeshStandardMaterial({ map: texturaRotulo(nombres.ups, 1400, 140), roughness: 0.6 }));
  upsNombre.position.set(UPS3D.x, 4, UPS3D.z + UPS3D.fondo / 2 + 0.02);
  g.add(upsNombre);

  return {
    grupo: g,
    pantalla,
    upsPantalla,
    entradaMonitor: new THREE.Vector3(x + 9, centroY - 12, z - 1.4),
    salidaTableta: new THREE.Vector3(x - 42 + 13, 0.6, 8),
    tomaUps: new THREE.Vector3(UPS3D.x + 3, UPS3D.alto - 4, UPS3D.z - UPS3D.fondo / 2),
  };
}

// La tarjeta gráfica está en gpu.ts.

/** Brazo antipandeo: poste desde la cubierta de la fuente hasta el borde inferior de la tarjeta. */
export function crearBrazo(m: Materiales, largo: number): THREE.Group {
  const g = new THREE.Group();
  const poste = new THREE.CylinderGeometry(0.35, 0.35, largo, 16);
  poste.translate(0, largo / 2, 0);
  const p = new THREE.Mesh(poste, m.metal);
  p.castShadow = true;
  g.add(p);
  g.add(bloque(3, 0.4, 3, m.metalOscuro, 0.1));
  g.add(en(bloque(2.2, 0.5, 2.2, m.negro, 0.1), 0, largo - 0.5, 0));
  return g;
}

/** Tubo de un cable entre puntos del mundo (o de la placa), con el radio dado. */
export function geometriaTubo(puntos: THREE.Vector3[], radio: number): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos, false, 'centripetal'), Math.max(32, puntos.length * 16), radio, 10, false);
}

/** Cable de ventilador: tubo flexible entre dos puntos (en la placa). */
export function geometriaCable(desde: THREE.Vector3, hasta: THREE.Vector3): THREE.TubeGeometry {
  const medio = desde.clone().lerp(hasta, 0.5);
  medio.y = Math.max(desde.y, hasta.y) + 1.5;
  const curva = new THREE.CatmullRomCurve3([desde, desde.clone().add(new THREE.Vector3(0, -1.5, 0.6)), medio, hasta.clone().add(new THREE.Vector3(0, 1.2, 0)), hasta]);
  return new THREE.TubeGeometry(curva, 48, 0.09, 8, false);
}
