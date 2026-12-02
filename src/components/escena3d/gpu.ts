// Tarjeta gráfica MSI GeForce RTX 5060 8G Shadow 2X OC, hecha en código. Datos de la hoja de datos de MSI: 197 × 120 ×
// 40 mm, dos ventiladores TORX FAN 5.0 (aspas unidas por arcos), placa trasera de refuerzo con ventana de flujo, un
// conector de 8 pines, 3 DisplayPort y 1 HDMI. Las formas y posiciones se midieron sobre las fotos del fabricante, que
// se usaron solo como referencia: el modelo no lleva logos ni fotos.
//
// Ejes, como en la placa: x a lo largo de la tarjeta (el soporte metálico en GPU.x0), y desde la ranura hacia afuera
// (alto) y z a lo ancho (z = 0 es el PCB; los ventiladores miran hacia +z, la placa trasera hacia −z).
import * as THREE from 'three';
import { mapaCepillado, mapasGrano, texturaCalco, texturaTapaVentilador } from './acabados';
import { GPU, PCIE } from './medidas';
import type { Materiales } from './modelos';

type P2 = [number, number];

// --- Medidas (cm), con x contada desde el soporte ---------------------------------------------------------------------
const L = GPU.largo;
const H = GPU.alto;
/** Cara exterior de la placa trasera y cara frontal de la carcasa. */
const Z_ATRAS = -0.42;
const Z_FRENTE = Z_ATRAS + GPU.grosor;
/** Centros de los ventiladores, radio de su abertura en la carcasa y de las aspas (ventiladores de unos 86 mm). */
const VENT: P2[] = [[5.05, 6.85], [14.85, 6.85]];
const R_ABERTURA = 4.6;
const R_TUNEL = 4.3;
const R_ASPA = 4.12;
const R_CUBO = 1.45;
const PALAS = 9;
/** Contorno de la carcasa (vista de frente): esquina recortada arriba al final y muesca entre los ventiladores. */
const CONTORNO: P2[] = [
  [0.25, 1.3], [18.95, 1.3], [L, 2.05], [L, 10.55], [18.6, H], [9.9, H], [9.65, H - 0.25], [7.95, H - 0.25], [7.7, H], [0.25, H],
];
/** El PCB es corto: termina antes del final y deja la ventana de flujo de la placa trasera. */
const PCB_FIN = 15.2;
const PCB_ARRIBA = 11.6;
/** Conectores dorados: empiezan donde empieza la ranura PCIe de la placa. */
const DEDOS_X0 = PCIE.x0 - GPU.x0;
/** Llave del conector x16: después de los primeros 11,65 mm. */
const LLAVE = 1.165;
/** Soporte: alto hasta la pestaña del tornillo y ancho de dos slots. */
const SOPORTE_Z: P2 = [-0.35, 3.75];

// --- Utilidades -----------------------------------------------------------------------------------------------------

function forma(puntos: P2[]): THREE.Shape {
  const s = new THREE.Shape();
  puntos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function hueco(puntos: P2[]): THREE.Path {
  const h = new THREE.Path();
  puntos.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y)));
  h.closePath();
  return h;
}

function huecoCirculo(cx: number, cy: number, r: number): THREE.Path {
  const h = new THREE.Path();
  h.absarc(cx, cy, r, 0, Math.PI * 2, true);
  return h;
}

/** Huecos redondeados (rectángulo con esquinas de radio r). */
function huecoRedondeado(x0: number, y0: number, x1: number, y1: number, r: number): THREE.Path {
  const h = new THREE.Path();
  h.moveTo(x0 + r, y0);
  h.lineTo(x1 - r, y0);
  h.quadraticCurveTo(x1, y0, x1, y0 + r);
  h.lineTo(x1, y1 - r);
  h.quadraticCurveTo(x1, y1, x1 - r, y1);
  h.lineTo(x0 + r, y1);
  h.quadraticCurveTo(x0, y1, x0, y1 - r);
  h.lineTo(x0, y0 + r);
  h.quadraticCurveTo(x0, y0, x0 + r, y0);
  return h;
}

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Forma extruida a lo largo de z: `z0` es donde queda su cara de atrás, sin contar el bisel. */
function extruir(s: THREE.Shape, z0: number, prof: number, mat: THREE.Material, bisel = 0, curvas = 24): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: prof, curveSegments: curvas,
    bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2,
  });
  const m = malla(geo, mat);
  m.position.z = z0;
  return m;
}

/**
 * Caja con coordenadas de textura en centímetros (como las formas extruidas), para que el grano no se estire en las
 * caras grandes. BoxGeometry arma las caras en orden +x, −x, +y, −y, +z, −z, con 4 vértices cada una.
 */
function geoCaja(w: number, h: number, d: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const escala: P2[] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [su, sv] = escala[Math.floor(i / 4)]!;
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  return geo;
}

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material): THREE.Mesh {
  const m = malla(geoCaja(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return m;
}

/** Pared delgada a lo largo de un tramo del contorno (antihorario), hacia adentro. */
function pared(a: P2, b: P2, grosor: number, z0: number, z1: number, mat: THREE.Material): THREE.Mesh {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo = Math.hypot(dx, dy);
  const nx = -dy / largo;
  const ny = dx / largo;
  const m = malla(geoCaja(largo + grosor * 0.6, grosor, z1 - z0), mat);
  m.position.set((a[0] + b[0]) / 2 + (nx * grosor) / 2, (a[1] + b[1]) / 2 + (ny * grosor) / 2, (z0 + z1) / 2);
  m.rotation.z = Math.atan2(dy, dx);
  return m;
}

/** Pila de aletas horizontales (planos xz apilados en y), como se ven a través de los ventiladores. */
function aletas(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paso: number, mat: THREE.Material): THREE.InstancedMesh {
  const n = Math.floor((y1 - y0) / paso) + 1;
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(x1 - x0, 0.03, z1 - z0), mat, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m.makeTranslation((x0 + x1) / 2, y0 + i * paso, (z0 + z1) / 2);
    inst.setMatrixAt(i, m);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}

/** Recorta un polígono convexo con un rectángulo (Sutherland–Hodgman). */
function recortar(pol: P2[], xmin: number, xmax: number, ymin: number, ymax: number): P2[] {
  const bordes: [(p: P2) => boolean, (a: P2, b: P2) => P2][] = [
    [(p) => p[0] >= xmin, (a, b) => [xmin, a[1] + ((b[1] - a[1]) * (xmin - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= xmax, (a, b) => [xmax, a[1] + ((b[1] - a[1]) * (xmax - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= ymin, (a, b) => [a[0] + ((b[0] - a[0]) * (ymin - a[1])) / (b[1] - a[1]), ymin]],
    [(p) => p[1] <= ymax, (a, b) => [a[0] + ((b[0] - a[0]) * (ymax - a[1])) / (b[1] - a[1]), ymax]],
  ];
  let salida = pol;
  for (const [dentro, corte] of bordes) {
    const entrada = salida;
    salida = [];
    entrada.forEach((p, i) => {
      const q = entrada[(i + entrada.length - 1) % entrada.length]!;
      if (dentro(p)) {
        if (!dentro(q)) salida.push(corte(q, p));
        salida.push(p);
      } else if (dentro(q)) salida.push(corte(q, p));
    });
  }
  return salida;
}

// --- Ventilador TORX FAN 5.0 ----------------------------------------------------------------------------------------

/*! geometriaAspa adapta bladeGeometry de PC Anatomy (https://github.com/Yoosseph/pc-anatomy).
 * MIT License. Copyright (c) 2026 Yoseph. Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following
 * conditions: The above copyright notice and this permission notice shall be included in all copies or substantial
 * portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */

/**
 * Un aspa: superficie barrida, con comba, ángulo de ataque y grosor real, cerrada en sus bordes. La forma está
 * adaptada de `bladeGeometry` de PC Anatomy (Yoseph, licencia MIT, ver AVISOS_DE_TERCEROS.md); aquí el aspa es más
 * larga y curva, como las TORX. El ventilador gira sobre y; el aspa queda en el plano xz.
 */
function geometriaAspa(r0: number, r1: number, axial: number, grosor: number): THREE.BufferGeometry {
  const filas = 16;
  const cols = 8;
  const v: number[] = [];
  const idx: number[] = [];
  for (let lado = 0; lado < 2; lado++) {
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const t = f / (filas - 1);
        const u = c / (cols - 1) - 0.5;
        const cuerda = 0.5 + 0.2 * t;
        const radio = r0 + t * (r1 - r0);
        // Negativo: las aspas se curvan como en las fotos de la tarjeta (al revés que en PC Anatomy)
        const ang = -(BARRIDO * Math.pow(t, 1.2) + u * cuerda);
        const comba = Math.cos(u * Math.PI) * 0.08;
        const paso = u * axial * (1 - 0.3 * t);
        const piel = grosor * (1 - 0.45 * t) * (1 - Math.abs(u) * 0.6);
        v.push(Math.cos(ang) * radio, comba + paso + (lado ? piel : -piel), Math.sin(ang) * radio);
      }
    }
  }
  for (let lado = 0; lado < 2; lado++) {
    for (let f = 0; f < filas - 1; f++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = lado * filas * cols + f * cols + c;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        idx.push(...(lado ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
      }
    }
  }
  const capa = filas * cols;
  for (let f = 0; f < filas - 1; f++) {
    for (const c of [0, cols - 1]) {
      const a = f * cols + c;
      const b = (f + 1) * cols + c;
      idx.push(a, a + capa, b, b, a + capa, b + capa);
    }
  }
  for (let c = 0; c < cols - 1; c++) {
    for (const f of [0, filas - 1]) {
      const a = f * cols + c;
      const b = a + 1;
      idx.push(a, b, a + capa, b, b + capa, a + capa);
    }
  }
  // El ángulo negativo refleja la superficie: se invierte el orden de cada triángulo para que las normales miren afuera
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Ángulo que recorre el aspa desde el cubo hasta la punta (barrido hacia atrás). */
const BARRIDO = 0.85;

/**
 * Rotor de un ventilador TORX FAN 5.0: 9 aspas, unidas de a tres por arcos en la punta, y el cubo con su tapa.
 * Se llama "rotor" y gira sobre su eje x local (así lo anima el mundo 3D); ese eje queda mirando hacia +z.
 */
function rotorTorx(matAspa: THREE.Material, matCubo: THREE.Material, matTapa: THREE.Material): THREE.Group {
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const aspas = new THREE.Group();
  aspas.rotation.z = -Math.PI / 2; // y del ventilador → x del rotor
  rotor.add(aspas);

  const inst = new THREE.InstancedMesh(geometriaAspa(R_CUBO * 0.97, R_ASPA, 0.62, 0.045), matAspa, PALAS);
  const ayuda = new THREE.Object3D();
  const sep = (Math.PI * 2) / PALAS;
  for (let i = 0; i < PALAS; i++) {
    ayuda.rotation.set(0, i * sep, 0);
    ayuda.updateMatrix();
    inst.setMatrixAt(i, ayuda.matrix);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  aspas.add(inst);

  // Arcos que unen las puntas de tres aspas seguidas. Girar sobre y resta el ángulo: la punta del aspa i queda en
  // −BARRIDO − i·sep; el cilindro mide su ángulo θ = π/2 − ángulo.
  for (let k = 0; k < PALAS / 3; k++) {
    const aAlto = -BARRIDO - 3 * k * sep;
    const arco = malla(new THREE.CylinderGeometry(R_ASPA + 0.01, R_ASPA + 0.01, 0.26, 40, 1, true, Math.PI / 2 - aAlto - 0.12, 2 * sep + 0.24), matAspa);
    (arco.material as THREE.Material).side = THREE.DoubleSide;
    aspas.add(arco);
  }

  // Cubo (motor) y tapa
  aspas.add(malla(new THREE.CylinderGeometry(R_CUBO, R_CUBO * 0.98, 0.6, 48), matCubo));
  const tapa = malla(new THREE.CircleGeometry(R_CUBO * 0.97, 48), matTapa, false);
  tapa.rotation.x = -Math.PI / 2;
  tapa.position.y = 0.305;
  aspas.add(tapa);
  rotor.rotation.y = -Math.PI / 2; // x del rotor → +z de la tarjeta
  return rotor;
}

// --- Tarjeta --------------------------------------------------------------------------------------------------------

/**
 * Tarjeta gráfica. El grupo devuelto tiene el origen de la placa (x = 0 en el borde de la placa); por dentro, todo se
 * dibuja con x contada desde el soporte. Se ubica en z = ranura.
 */
export function crearGpu(m: Materiales): THREE.Group {
  const g = new THREE.Group();
  const c = new THREE.Group();
  c.position.x = GPU.x0;
  g.add(c);

  // Acabados
  const grano = mapasGrano(1.4);
  const plastico = new THREE.MeshStandardMaterial({
    color: 0x161719, roughness: 1, metalness: 0.05,
    normalMap: grano.normal, normalScale: new THREE.Vector2(0.45, 0.45), roughnessMap: grano.rugosidad,
  });
  const plasticoInterior = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.7, metalness: 0.05 });
  // Placa trasera: metal con pintura en polvo gris oscuro. La pintura se comporta como plástico (poco metálica); muy
  // metálica se veía negra con esta luz.
  const metalNegro = new THREE.MeshStandardMaterial({
    color: 0x2c2f34, roughness: 1, metalness: 0.2,
    normalMap: grano.normal, normalScale: new THREE.Vector2(0.4, 0.4), roughnessMap: grano.rugosidad,
  });
  const aluminio = new THREE.MeshStandardMaterial({ color: 0x8f959b, metalness: 0.85, roughness: 1.3, roughnessMap: mapaCepillado(3) });
  const niquel = new THREE.MeshStandardMaterial({ color: 0xd2d5d9, metalness: 1, roughness: 0.22 });
  const pcb = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.55, metalness: 0.15 });
  const aspa = new THREE.MeshPhysicalMaterial({ color: 0x18191c, roughness: 0.32, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const cubo = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.55, metalness: 0.1 });
  const tapaMat = new THREE.MeshStandardMaterial({ map: texturaTapaVentilador(), roughness: 0.6, metalness: 0.1 });

  // --- PCB, conectores dorados y componentes ------------------------------------------------------------------------
  const contornoPcb: P2[] = [
    [0.15, 1.0], [DEDOS_X0, 1.0], [DEDOS_X0, 0.25], [DEDOS_X0 + LLAVE, 0.25], [DEDOS_X0 + LLAVE, 0.95],
    [DEDOS_X0 + LLAVE + 0.19, 0.95], [DEDOS_X0 + LLAVE + 0.19, 0.25], [DEDOS_X0 + PCIE.largo, 0.25],
    [DEDOS_X0 + PCIE.largo, 1.0], [PCB_FIN, 1.0], [PCB_FIN, PCB_ARRIBA], [0.15, PCB_ARRIBA],
  ];
  c.add(extruir(forma(contornoPcb), -0.08, 0.16, pcb));
  // Contactos: paso de 1 mm por cada cara, salvo en la llave
  const xs: number[] = [];
  for (let x = DEDOS_X0 + 0.06; x < DEDOS_X0 + PCIE.largo - 0.03; x += 0.1) {
    if (x > DEDOS_X0 + LLAVE - 0.04 && x < DEDOS_X0 + LLAVE + 0.23) continue;
    xs.push(x);
  }
  const contacto = new THREE.InstancedMesh(new THREE.BoxGeometry(0.065, 0.62, 0.012), m.dorado, xs.length * 2);
  const mm = new THREE.Matrix4();
  xs.forEach((x, i) => {
    for (const lado of [0, 1]) {
      mm.makeTranslation(x, 0.62, lado ? 0.085 : -0.085);
      contacto.setMatrixAt(i * 2 + lado, mm);
    }
  });
  c.add(contacto);
  // Componentes pequeños a la vista en la franja de abajo (condensadores cerámicos y resistencias)
  const smd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.08, 0.09), new THREE.MeshStandardMaterial({ color: 0x8c7b63, roughness: 0.6 }), 36);
  for (let i = 0; i < 36; i++) {
    const x = 0.7 + ((i * 0.397) % 1) * 1.6 + (i % 2 ? 11.9 : 0) + Math.floor(i / 12) * 0.5;
    mm.makeTranslation(x, 1.12 + (i % 3) * 0.12, 0.125);
    smd.setMatrixAt(i, mm);
  }
  c.add(smd);

  // --- Disipador: aletas, base de contacto y heatpipes niquelados ----------------------------------------------------------
  const zAleta: P2 = [0.55, 2.45];
  const conector = GPU.conector8;
  c.add(
    aletas(1.4, conector - 1.15, 1.55, 11.55, zAleta[0], zAleta[1], 0.17, aluminio),
    aletas(conector - 1.15, conector + 1.15, 1.55, 10.55, zAleta[0], zAleta[1], 0.17, aluminio),
    aletas(conector + 1.15, PCB_FIN, 1.55, 11.55, zAleta[0], zAleta[1], 0.17, aluminio),
    // Pasado el PCB las aletas ocupan todo el grosor: el aire sale por la ventana de la placa trasera. Arriba se acortan
    // para no salirse por la esquina recortada.
    aletas(PCB_FIN, 19.4, 1.9, 10.75, -0.24, zAleta[1], 0.17, aluminio),
    aletas(PCB_FIN, 18.7, 10.92, 11.3, -0.24, zAleta[1], 0.17, aluminio),
  );
  c.add(caja(5.4, 9.4, 4.2, 7.6, 0.1, 0.55, niquel));
  const tubo = (puntos: P2[], z: number[]) => {
    const curva = new THREE.CatmullRomCurve3(puntos.map(([x, y], i) => new THREE.Vector3(x, y, z[i] ?? z[z.length - 1]!)), false, 'centripetal');
    c.add(malla(new THREE.TubeGeometry(curva, 96, 0.3, 14, false), niquel));
    for (const p of [curva.getPoint(0), curva.getPoint(1)]) c.add(malla(new THREE.SphereGeometry(0.3, 14, 8), niquel).translateX(p.x).translateY(p.y).translateZ(p.z));
  };
  tubo([[1.75, 10.6], [1.75, 7.6], [2.7, 6.1], [5.4, 5.5], [13.4, 5.5], [16.1, 6.2], [17.3, 7.8], [17.3, 10.9]], [1.0, 1.0, 0.7, 0.42, 0.42, 0.42, 0.25, 0.25]);
  tubo([[2.55, 2.1], [2.55, 5.1], [3.5, 6.5], [5.4, 6.6], [13.4, 6.6], [16.5, 6.0], [18.4, 4.5], [18.4, 2.0]], [1.0, 1.0, 0.7, 0.42, 0.42, 0.42, 0.25, 0.25]);

  // --- Conector de 8 pines (arriba, con la boca hacia +y) ---------------------------------------------------------------
  const plasticoNegro = new THREE.MeshStandardMaterial({ color: 0x19191b, roughness: 0.55 });
  c.add(caja(conector - 1.05, conector + 1.05, 10.7, 11.95, 0.1, 1.0, plasticoNegro));
  const boca = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.02, 0.33), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }), 8);
  for (let i = 0; i < 8; i++) {
    mm.makeTranslation(conector - 0.63 + (i % 4) * 0.42, 11.955, 0.33 + Math.floor(i / 4) * 0.42);
    boca.setMatrixAt(i, mm);
  }
  c.add(boca);
  c.add(caja(conector - 0.25, conector + 0.25, 11.5, 11.95, 1.0, 1.18, plasticoNegro)); // traba

  // --- Carcasa ----------------------------------------------------------------------------------------------------------
  const frente = forma(CONTORNO);
  for (const [x, y] of VENT) frente.holes.push(huecoCirculo(x, y, R_ABERTURA));
  c.add(extruir(frente, Z_FRENTE - 0.41, 0.26, plastico, 0.05, 48)); // cara de adelante en Z_FRENTE − 0,1
  // Puente entre los ventiladores: una pieza en relieve con forma de reloj de arena
  const puente: P2[] = [];
  const r2 = R_ABERTURA + 0.14;
  const borde = (y: number, cx: number, s: number) => {
    const dy = y - VENT[0]![1];
    return Math.abs(dy) < r2 ? cx + s * Math.sqrt(r2 * r2 - dy * dy) : cx - s * 99;
  };
  for (let y = 1.75; y <= 11.5; y += 0.25) puente.push([Math.max(8.0, borde(y, VENT[0]![0], 1)), y]);
  for (let y = 11.5; y >= 1.75; y -= 0.25) puente.push([Math.min(11.9, borde(y, VENT[1]![0], -1)), y]);
  c.add(extruir(forma(puente.reverse()), Z_FRENTE - 0.07, 0.04, plastico, 0.03));
  // Escalón alrededor de cada ventilador, túnel hasta las aletas y tres brazos que sostienen el motor
  const tunel = new THREE.CylinderGeometry(R_TUNEL, R_TUNEL, Z_FRENTE - 0.3 - zAleta[1], 72, 1, true);
  tunel.rotateX(Math.PI / 2);
  for (const [x, y] of VENT) {
    const escalon = malla(new THREE.RingGeometry(R_TUNEL, R_ABERTURA + 0.02, 72), plasticoInterior);
    escalon.position.set(x, y, Z_FRENTE - 0.3);
    c.add(escalon);
    // Labio del borde de la abertura: atrapa un hilo de luz, como en la carcasa real
    const labio = malla(new THREE.TorusGeometry(R_ABERTURA - 0.04, 0.05, 8, 96), plastico);
    labio.position.set(x, y, Z_FRENTE - 0.12);
    c.add(labio);
    const t = malla(tunel, plasticoInterior);
    (t.material as THREE.Material).side = THREE.DoubleSide;
    t.position.set(x, y, (Z_FRENTE - 0.3 + zAleta[1]) / 2);
    c.add(t);
    for (let k = 0; k < 3; k++) {
      const brazo = malla(new THREE.BoxGeometry(R_TUNEL - 1.1, 0.32, 0.1), plasticoInterior);
      const a = (k / 3) * Math.PI * 2 + 0.5;
      brazo.position.set(x + Math.cos(a) * (R_TUNEL + 1.1) / 2, y + Math.sin(a) * (R_TUNEL + 1.1) / 2, zAleta[1] + 0.06);
      brazo.rotation.z = a;
      c.add(brazo);
    }
    c.add(malla(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 32).rotateX(Math.PI / 2), plasticoInterior).translateX(x).translateY(y).translateZ(zAleta[1] + 0.06));
    const rotor = rotorTorx(aspa, cubo, tapaMat);
    rotor.position.set(x, y, 2.95);
    c.add(rotor);
  }
  // Paredes de la carcasa. Arriba (el canto que se ve por el vidrio del chasis) bajan hasta las aletas y solo dejan
  // libre el conector de 8 pines; abajo cubren el ventilador; en el extremo son bajas y dejan ver las aletas, por donde
  // sale el aire.
  const zSobreConector = 1.3;
  CONTORNO.forEach((a, i) => {
    const b = CONTORNO[(i + 1) % CONTORNO.length]!;
    const extremo = a[0] === L && b[0] === L;
    const izquierdo = a[0] === 0.25 && b[0] === 0.25;
    const arriba = a[1] >= 10.5 && b[1] >= 10.5;
    const z0 = extremo ? 2.85 : izquierdo ? 2.6 : arriba ? 0.6 : 2.15;
    const [c0, c1] = [conector - 1.2, conector + 1.2];
    if (arriba && a[1] === b[1] && Math.min(a[0], b[0]) < c0 && Math.max(a[0], b[0]) > c1) {
      // Tramo de arriba que pasa sobre el conector: se parte en tres (en el sentido del contorno, para que la pared
      // quede hacia adentro) y el del medio queda alto
      const y = a[1];
      const cortes = a[0] < b[0] ? [a[0], c0, c1, b[0]] : [a[0], c1, c0, b[0]];
      for (let k = 0; k < 3; k++) {
        c.add(pared([cortes[k]!, y], [cortes[k + 1]!, y], 0.22, k === 1 ? zSobreConector : z0, Z_FRENTE - 0.1, plastico));
      }
      return;
    }
    c.add(pared(a, b, 0.22, z0, Z_FRENTE - 0.1, plastico));
  });
  // Techo interior de la carcasa sobre las aletas: mirando el canto de arriba en ángulo no se ve el aluminio por debajo
  c.add(
    caja(0.4, conector - 1.2, 11.6, 11.76, 0.12, 2.55, plasticoInterior),
    caja(conector - 1.2, conector + 1.2, 11.6, 11.76, zSobreConector - 0.05, 2.55, plasticoInterior),
    caja(conector + 1.2, PCB_FIN, 11.6, 11.76, 0.12, 2.55, plasticoInterior),
    caja(PCB_FIN, 18.4, 11.6, 11.76, -0.24, 2.55, plasticoInterior),
  );
  // Perilla decorativa arriba a la izquierda (cabeza tipo estrella) y dos tornillos en el puente
  const perilla = malla(new THREE.CylinderGeometry(0.5, 0.52, 0.12, 40).rotateX(Math.PI / 2), plastico);
  perilla.position.set(1.1, 11.0, Z_FRENTE - 0.02);
  c.add(perilla);
  const estrella: P2[] = [];
  for (let i = 0; i < 12; i++) {
    const r = i % 2 ? 0.17 : 0.3;
    const a = (i / 12) * Math.PI * 2;
    estrella.push([1.1 + Math.cos(a) * r, 11.0 + Math.sin(a) * r]);
  }
  c.add(extruir(forma(estrella), Z_FRENTE + 0.035, 0.015, plasticoInterior));
  const cabeza = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20).rotateX(Math.PI / 2);
  for (const [x, y] of [[9.85, 10.05], [9.85, 3.6]] as P2[]) c.add(malla(cabeza, metalNegro).translateX(x).translateY(y).translateZ(Z_FRENTE + 0.01));

  // --- Placa trasera: metal negro, ventana de flujo con barras inclinadas, muesca del conector y "GEFORCE RTX" --------------
  const trasera = forma([
    [0.35, 1.3], [18.95, 1.3], [L, 2.05], [L, 10.55], [18.6, H],
    [conector + 1.15, H], [conector + 1.15, 11.05], [conector - 1.15, 11.05], [conector - 1.15, H], [0.35, H],
  ]);
  const sesgo = 0.42;
  for (let k = 0; k < 3; k++) {
    const x0 = 15.15 + k * 1.3;
    const banda: P2[] = [[x0 + sesgo * 4.2, 2.2], [x0 + 0.85 + sesgo * 4.2, 2.2], [x0 + 0.85 - sesgo * 4.2, 10.5], [x0 - sesgo * 4.2, 10.5]];
    const pol = recortar(banda, 15.7, 19.25, 2.35, 10.35);
    if (pol.length >= 3) trasera.holes.push(hueco(pol));
  }
  c.add(extruir(trasera, Z_ATRAS + 0.03, 0.1, metalNegro, 0.03));
  // Panel en relieve (el estampado de la placa) con su esquina en diagonal
  const panel = forma([[2.3, 1.75], [15.05, 1.75], [15.05, 10.85], [0.75, 10.85], [0.75, 3.4]]);
  c.add(extruir(panel, Z_ATRAS - 0.015, 0.02, metalNegro, 0.015));
  // Texto impreso: se lee con la tarjeta puesta (arriba = hacia los conectores dorados)
  const calco = malla(new THREE.PlaneGeometry(6.3, 2.36), new THREE.MeshStandardMaterial({
    map: texturaCalco(['GEFORCE', 'RTX']), transparent: true, roughness: 0.5, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2,
  }), false);
  calco.rotation.x = Math.PI;
  calco.position.set(5.35, 5.8, Z_ATRAS - 0.04);
  c.add(calco);
  // Cuatro tornillos con resorte alrededor del chip y dos pequeños en los bordes
  const tornilloAtras = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 24).rotateX(Math.PI / 2);
  const ranura = new THREE.BoxGeometry(0.34, 0.06, 0.02);
  for (const [x, y] of [[5.0, 3.45], [9.8, 3.45], [5.0, 8.4], [9.8, 8.4], [1.3, 11.4], [14.2, 1.95]] as P2[]) {
    const pequeño = x < 2 || y < 2;
    const t = malla(tornilloAtras, metalNegro);
    t.scale.setScalar(pequeño ? 0.45 : 1);
    t.position.set(x, y, Z_ATRAS - 0.08);
    c.add(t);
    for (const giro of [0, Math.PI / 2]) {
      const r = malla(ranura, plasticoInterior, false);
      r.scale.setScalar(pequeño ? 0.45 : 1);
      r.rotation.z = giro + 0.4;
      r.position.set(x, y, Z_ATRAS - 0.135);
      c.add(r);
    }
  }

  // --- Soporte metálico (dos slots) con 3 DisplayPort, 1 HDMI y la rejilla ------------------------------------------------
  // Se dibuja en (u = z, v = y) y se extruye 0,1 cm hacia −x
  const soporte = forma([[SOPORTE_Z[0], -0.3], [SOPORTE_Z[1], -0.3], [SOPORTE_Z[1], GPU.soporte], [SOPORTE_Z[0], GPU.soporte]]);
  const puertos: { v: P2; u: P2; hdmi: boolean }[] = [
    { v: [1.2, 3.05], u: [0.2, 0.78], hdmi: false },
    { v: [3.45, 5.3], u: [0.2, 0.78], hdmi: false },
    { v: [5.7, 7.55], u: [0.2, 0.78], hdmi: false },
    { v: [7.95, 9.45], u: [0.18, 0.8], hdmi: true },
  ];
  for (const p of puertos) soporte.holes.push(huecoRedondeado(p.u[0], p.v[0], p.u[1], p.v[1], 0.05));
  for (let fila = 0; fila < 4; fila++) {
    for (let i = 0; i < 22; i++) {
      const v = 0.75 + i * 0.43 + (fila % 2 ? 0.21 : 0);
      if (v > 10.2) continue;
      soporte.holes.push(huecoCirculo(1.6 + fila * 0.5, v, 0.13));
    }
  }
  const geoSoporte = new THREE.ExtrudeGeometry(soporte, { depth: 0.1, bevelEnabled: false, curveSegments: 6 });
  geoSoporte.rotateY(-Math.PI / 2); // u → z, extrusión → −x
  const placaSoporte = malla(geoSoporte, metalNegro);
  placaSoporte.position.x = -0.02;
  c.add(placaSoporte);
  // Pestaña del tornillo, doblada hacia afuera (−x), con su muesca
  c.add(caja(-0.55, -0.02, GPU.soporte - 0.1, GPU.soporte, SOPORTE_Z[0], SOPORTE_Z[1] - 0.3, metalNegro));
  // Conectores detrás del soporte: carcasa metálica, fondo oscuro y lengüeta
  for (const p of puertos) {
    const [v0, v1] = p.v;
    const [u0, u1] = p.u;
    c.add(caja(0.0, 1.25, v0 - 0.04, v1 + 0.04, u0 - 0.04, u1 + 0.04, m.metal));
    c.add(caja(-0.06, 0.02, v0 + 0.05, v1 - 0.05, u0 + 0.05, u1 - 0.05, plasticoInterior));
    c.add(caja(-0.08, 0.0, v0 + 0.25, v1 - 0.25, (u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.07, plasticoNegro));
  }

  return g;
}
