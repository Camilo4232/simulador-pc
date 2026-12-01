// Modelos 3D hechos en código (sin archivos externos). Medidas en cm. Las que vienen del documento: placa micro-ATX
// (24,4 cm), Freezer 36 (159 mm de alto, 4 heatpipes, 2 ventiladores de 120 mm), SSD M.2 2280, módulos DDR5.
// El resto son proporciones de cada formato, en esquema.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  BOLSA, CAJA, DIMM, GROSOR_PCB, M2, PALANCA, PCIE, PLACA_CM, RANURAS_DIMM, SOCKET, SOPORTES, TAPETE,
} from './medidas';
import { texturaCaja, texturaEtiqueta, texturaGrabado, texturaPcb, texturaPines, texturaTapete } from './texturas';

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

/** Placa plana con un hueco, extruida hacia arriba (marcos del socket y de la placa de carga). */
function marco(ancho: number, fondo: number, huecoAncho: number, huecoFondo: number, grosor: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-ancho / 2, -fondo / 2);
  s.lineTo(ancho / 2, -fondo / 2);
  s.lineTo(ancho / 2, fondo / 2);
  s.lineTo(-ancho / 2, fondo / 2);
  s.closePath();
  const h = new THREE.Path();
  h.moveTo(-huecoAncho / 2, -huecoFondo / 2);
  h.lineTo(-huecoAncho / 2, huecoFondo / 2);
  h.lineTo(huecoAncho / 2, huecoFondo / 2);
  h.lineTo(huecoAncho / 2, -huecoFondo / 2);
  h.closePath();
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  g.rotateX(Math.PI / 2);
  g.translate(0, grosor, 0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Disipador de aletas: base y aletas a lo largo de x. */
function aletas(w: number, h: number, d: number, n: number, mat: THREE.Material, base: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(bloque(w, h * 0.35, d, base, 0.08));
  const aleta = new THREE.BoxGeometry(w / n * 0.42, h * 0.65, d * 0.96);
  aleta.translate(0, h * 0.35 + h * 0.325, 0);
  const inst = new THREE.InstancedMesh(aleta, mat, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m.makeTranslation(-w / 2 + (w / n) * (i + 0.5), 0, 0);
    inst.setMatrixAt(i, m);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  g.add(inst);
  return g;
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

// --- Placa ----------------------------------------------------------------------------------------------------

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

export function crearPlaca(m: Materiales, nombre: string): PlacaModelo {
  const g = new THREE.Group();
  const rotulos = [
    { texto: nombre.toUpperCase(), x: 2.6, z: 9.6, tam: 0.55 },
    ...RANURAS_DIMM.map((r, i) => ({ texto: r, x: DIMM.xs[i]! - 0.3, z: 2.55, tam: 0.38 })),
    { texto: 'M.2_1', x: M2.x0 + M2.largo + 0.5, z: M2.zs.M2_1!, tam: 0.38 },
    { texto: 'M.2_2', x: M2.x0 + M2.largo + 0.5, z: M2.zs.M2_2!, tam: 0.38 },
    { texto: 'M.2_3', x: M2.x0 + M2.largo + 0.5, z: M2.zs.M2_3!, tam: 0.38 },
    { texto: 'PCIe 5.0 ×16', x: PCIE.x0 + 0.2, z: PCIE.zs.PCIE_SUP! + 0.95, tam: 0.38 },
    { texto: 'CPU_FAN', x: -2.6, z: -10.6, tam: 0.34 },
    { texto: 'CHA_FAN', x: -2.2, z: 10.95, tam: 0.3 },
  ];
  const pcb = new THREE.Mesh(
    new RoundedBoxGeometry(PLACA_CM, GROSOR_PCB, PLACA_CM, 2, 0.05),
    new THREE.MeshStandardMaterial({ map: texturaPcb(rotulos), roughness: 0.55, metalness: 0.12 }),
  );
  pcb.position.y = -GROSOR_PCB / 2;
  pcb.receiveShadow = true;
  pcb.castShadow = true;
  g.add(pcb);

  // Agujeros de montaje
  const aro = new THREE.TorusGeometry(0.28, 0.07, 8, 20);
  aro.rotateX(Math.PI / 2);
  for (const [x, z] of [[-11.4, -11.3], [11.3, -11.3], [-11.4, 9.0], [11.3, 9.0], [1.9, 9.0], [-11.4, 2.0]] as const) {
    g.add(en(new THREE.Mesh(aro, m.metal), x, 0.03, z));
  }

  // Protector de puertos traseros y disipadores de los VRM
  g.add(en(bloque(2.6, 3.4, 10.8, m.metalOscuro, 0.2), -10.9, 0, -4.4));
  g.add(en(aletas(6.6, 2.4, 1.6, 14, m.aluminio, m.metalOscuro), -5.2, 0, -10.9));
  const vrmIzq = aletas(7.8, 2.4, 1.5, 16, m.aluminio, m.metalOscuro);
  vrmIzq.rotation.y = Math.PI / 2;
  g.add(en(vrmIzq, -8.6, 0, -5.0));
  // Bobinas y condensadores junto a los VRM
  for (let i = 0; i < 6; i++) g.add(en(bloque(0.75, 0.6, 0.75, m.metalOscuro, 0.06), -7.6 + i * 1.0, 0, -9.35));
  const cond = new THREE.CylinderGeometry(0.26, 0.26, 0.85, 16);
  cond.translate(0, 0.425, 0);
  for (let i = 0; i < 5; i++) g.add(en(new THREE.Mesh(cond, m.metal), -7.4, 0, -7.9 + i * 1.3));

  // Conectores de energía
  g.add(en(bloque(2.6, 1.25, 1.1, m.negro, 0.05), -10.4, 0, -11.25));
  g.add(en(bloque(1.15, 1.3, 5.4, m.grisClaro, 0.05), 11.0, 0, -3.6));
  const hueco = new THREE.BoxGeometry(0.34, 0.05, 0.34);
  const huecos = new THREE.InstancedMesh(hueco, m.chip, 24);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) {
    mm.makeTranslation(11.0 + (i % 2 ? 0.25 : -0.25), 1.31, -3.6 - 2.3 + Math.floor(i / 2) * 0.42);
    huecos.setMatrixAt(i, mm);
  }
  g.add(huecos);

  // Cabezales (ventiladores, panel frontal, USB, audio)
  const conectores: Record<string, THREE.Vector3> = {
    CPU_FAN: new THREE.Vector3(-0.7, 0.8, -11.35),
    CHA_FAN: new THREE.Vector3(-1.1, 0.8, 11.6),
  };
  const cabezal = (x: number, z: number, w: number, d: number) => {
    g.add(en(bloque(w, 0.75, d, m.negro, 0.04), x, 0, z));
  };
  cabezal(-0.7, -11.35, 1.1, 0.5);
  cabezal(-1.1, 11.6, 1.1, 0.5);
  cabezal(-9.4, 11.6, 1.4, 0.55);
  cabezal(-6.8, 11.6, 1.1, 0.6);
  cabezal(-3.9, 11.6, 2.2, 0.8);
  cabezal(1.7, 11.6, 1.7, 0.55);

  // Disipador del chipset
  const chipset = bloque(4.8, 0.85, 3.2, m.aluminio, 0.15);
  g.add(en(chipset, 5.8, 0, 6.0));
  g.add(en(bloque(3.6, 0.05, 0.25, m.metalOscuro, 0.02), 5.8, 0.85, 6.0));

  // Ranuras PCIe (la superior, reforzada con metal)
  for (const [id, z] of Object.entries(PCIE.zs)) {
    const ranura = new THREE.Group();
    ranura.add(bloque(PCIE.largo, 1.1, PCIE.ancho, m.negro, 0.05));
    if (id === 'PCIE_SUP') ranura.add(bloque(PCIE.largo + 0.2, 1.0, PCIE.ancho + 0.14, m.metal, 0.06));
    ranura.add(en(bloque(0.5, 1.25, PCIE.ancho + 0.2, m.grisClaro, 0.05), PCIE.largo / 2 + 0.35, 0, 0));
    g.add(en(ranura, PCIE.x0 + PCIE.largo / 2, 0, z));
  }

  // Ranuras M.2: conector a la izquierda y separador para el tornillo a 80 mm
  const separador = new THREE.CylinderGeometry(0.22, 0.22, 0.35, 12);
  separador.translate(0, 0.175, 0);
  for (const z of Object.values(M2.zs)) {
    g.add(en(bloque(0.55, 0.55, 2.3, m.negro, 0.04), M2.x0 + 0.27, 0, z));
    g.add(en(new THREE.Mesh(separador, m.dorado), M2.x0 + 0.55 + 8.0, 0, z));
  }

  // Ranuras DIMM con sus pestillos
  const pestillos: Record<string, [THREE.Object3D, THREE.Object3D]> = {};
  RANURAS_DIMM.forEach((r, i) => {
    const x = DIMM.xs[i]!;
    g.add(en(bloque(DIMM.ancho, 0.85, DIMM.largo, m.negro, 0.04), x, 0, DIMM.zCentro));
    const par: THREE.Object3D[] = [];
    for (const lado of [-1, 1]) {
      const bis = new THREE.Group();
      bis.position.set(x, 0.3, DIMM.zCentro + lado * (DIMM.largo / 2 + 0.05));
      bis.add(en(bloque(DIMM.ancho + 0.1, 1.15, 0.55, m.grisClaro, 0.06), 0, 0, lado * 0.27));
      bis.userData.lado = lado;
      g.add(bis);
      par.push(bis);
    }
    pestillos[r] = [par[0]!, par[1]!];
  });

  // Socket AM5: base con los pines, marco, triángulo dorado, placa de carga y palanca
  const socket = new THREE.Group();
  socket.position.set(SOCKET.x, 0, SOCKET.z);
  socket.add(bloque(SOCKET.pines + 0.5, 0.28, SOCKET.pines + 0.5, m.negro, 0.04));
  const pines = new THREE.Mesh(new THREE.PlaneGeometry(SOCKET.pines, SOCKET.pines), new THREE.MeshStandardMaterial({ map: texturaPines(), metalness: 0.7, roughness: 0.35 }));
  pines.rotation.x = -Math.PI / 2;
  pines.position.y = 0.29;
  pines.receiveShadow = true;
  socket.add(pines);
  socket.add(marco(SOCKET.marcoX, SOCKET.marcoZ, SOCKET.pines + 0.3, SOCKET.pines + 0.3, 0.32, m.metal));
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0.8, 0);
  tri.lineTo(0, -0.8);
  tri.closePath();
  const triangulo = new THREE.Mesh(new THREE.ShapeGeometry(tri), m.dorado);
  triangulo.rotation.x = -Math.PI / 2;
  triangulo.position.set(-SOCKET.marcoX / 2 + 0.15, 0.36, SOCKET.marcoZ / 2 - 0.15);
  socket.add(triangulo);
  g.add(socket);

  const placaCarga = new THREE.Group();
  placaCarga.position.set(SOCKET.x, 0.34, SOCKET.z - SOCKET.marcoZ / 2 + 0.25);
  const pc = marco(SOCKET.pines + 0.7, SOCKET.pines + 0.9, SOCKET.pines - 0.6, SOCKET.pines - 0.4, 0.1, m.metal);
  pc.position.z = (SOCKET.pines + 0.9) / 2;
  placaCarga.add(pc);
  g.add(placaCarga);

  const palanca = new THREE.Group();
  palanca.position.set(PALANCA.x, 0.42, PALANCA.zBisagra);
  const varilla = new THREE.CylinderGeometry(0.09, 0.09, PALANCA.largo, 10);
  varilla.rotateX(Math.PI / 2);
  varilla.translate(0, 0, -PALANCA.largo / 2);
  const v = new THREE.Mesh(varilla, m.metal);
  v.castShadow = true;
  palanca.add(v);
  const punta = new THREE.CylinderGeometry(0.11, 0.11, 0.9, 10);
  punta.rotateZ(Math.PI / 2);
  palanca.add(en(new THREE.Mesh(punta, m.metal), 0.4, 0, -PALANCA.largo));
  g.add(palanca);

  // Soportes del disipador: los de plástico vienen puestos; los del Freezer 36 son metálicos
  const soportesPlastico = new THREE.Group();
  const soportesFreezer = new THREE.Group();
  for (const z of [SOPORTES.zArriba, SOPORTES.zAbajo]) {
    soportesPlastico.add(en(bloque(SOPORTES.ancho, 0.9, 0.7, m.negro, 0.12), SOCKET.x, 0, z));
    soportesFreezer.add(en(bloque(SOPORTES.ancho + 0.6, 0.35, 0.55, m.metal, 0.08), SOCKET.x, 0, z));
    for (const lado of [-1, 1]) soportesFreezer.add(en(bloque(0.45, 0.6, 0.45, m.metalOscuro, 0.1), SOCKET.x + lado * (SOPORTES.ancho / 2), 0, z));
  }
  g.add(soportesPlastico, soportesFreezer);

  // Disipador de la M.2_1 (se retira para instalar el SSD)
  const disipadorM2 = new THREE.Group();
  const placaAl = bloque(8.9, 0.45, 2.6, m.aluminio, 0.12);
  placaAl.position.y = 0.18;
  disipadorM2.add(placaAl);
  for (let i = 0; i < 5; i++) disipadorM2.add(en(bloque(8.5, 0.04, 0.12, m.metalOscuro, 0.01), 0, 0.63, -0.9 + i * 0.45));
  const almohadilla = bloque(8.0, 0.12, 2.2, new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.9 }), 0.03);
  almohadilla.position.y = 0.06;
  disipadorM2.add(almohadilla);
  const film = bloque(8.1, 0.02, 2.3, new THREE.MeshStandardMaterial({ color: 0x6fb2e8, roughness: 0.3, transparent: true, opacity: 0.85 }), 0.01);
  film.position.y = 0.04;
  film.name = 'film';
  disipadorM2.add(film);
  g.add(disipadorM2);

  return { grupo: g, palanca, placaCarga, soportesPlastico, soportesFreezer, disipadorM2, pestillos, conectores };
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
    g.add(en(bloque(0.36, 0.32, largo * 0.95, luz, 0.1), 0, 3.8, 0));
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
function ventilador(m: Materiales, lado = 12): THREE.Group {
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
  const cubo = new THREE.CylinderGeometry(1.9, 1.9, 2.0, 32);
  cubo.rotateZ(Math.PI / 2);
  rotor.add(new THREE.Mesh(cubo, m.negro));
  const matAspa = new THREE.MeshStandardMaterial({ color: 0x1f2023, roughness: 0.5 });
  for (let i = 0; i < 9; i++) {
    // Aspa radial (a lo largo de z), inclinada sobre su propio eje
    const aspa = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 3.7), matAspa);
    aspa.position.z = 3.75;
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
  // Torre de aletas
  const n = 44;
  const aleta = new THREE.BoxGeometry(5.0, 0.07, 12.4);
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

/** Cable de ventilador: tubo flexible entre dos puntos (en la placa). */
export function geometriaCable(desde: THREE.Vector3, hasta: THREE.Vector3): THREE.TubeGeometry {
  const medio = desde.clone().lerp(hasta, 0.5);
  medio.y = Math.max(desde.y, hasta.y) + 1.5;
  const curva = new THREE.CatmullRomCurve3([desde, desde.clone().add(new THREE.Vector3(0, -1.5, 0.6)), medio, hasta.clone().add(new THREE.Vector3(0, 1.2, 0)), hasta]);
  return new THREE.TubeGeometry(curva, 48, 0.09, 8, false);
}
