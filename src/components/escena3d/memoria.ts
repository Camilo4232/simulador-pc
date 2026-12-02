// Módulo KLEVV URBANE V RGB DDR5 de 16 GB hecho en código. Medidas del fabricante: 138,95 × 42,5 × 8,2 mm (KLEVV; el
// alto de 42,5 mm lo confirma la medición con calibrador de TechPowerUp). La forma del disipador se tomó de fotos de
// reseña, usadas solo como referencia: chapa de aluminio anodizado de 2 mm con la parte de arriba lisa (una faceta
// trapezoidal en el centro, con el nombre del modelo) y la de abajo con nervaduras horizontales, bordes curvos pulidos
// y la barra de luz difusa encima, entre las dos chapas. Sin el logo de la marca.
//
// Ejes del módulo: z a lo largo (13,9 cm), x el grosor (las dos caras miran a ±x), y hacia arriba desde el borde de los
// contactos. Así lo pone mundo.ts en las ranuras DIMM de la placa.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano } from './acabados';
import { lienzo, textura } from './texturas';

/** PCB de un DIMM DDR5: 133,35 × 31,25 mm. */
const PCB = { largo: 13.335, alto: 3.125, grosor: 0.1 };
/** Disipador: parte de arriba (lisa) y de abajo (nervaduras), en alto desde el borde de los contactos. */
const DIS = { largoArriba: 13.895, largoAbajo: 13.27, yAbajo: 0.52, yPaso: 2.39, yArriba: 4.2, cara: 0.41 };
const ALTO = 4.25;
/** Posición de la muesca de la llave DDR5, desde el extremo izquierdo visto de frente (fracción del largo). */
const LLAVE = 0.491;

const COLOR = { anodizado: '#4b4f55', faceta: '#666b72', texto: '#a3a8ae', pulido: 0x9ea3a9 };

// --- Formas ----------------------------------------------------------------------------------------------------------

/** Rectángulo de esquinas redondeadas en (u, v), con radios distintos arriba y abajo. */
function rectangulo(u0: number, v0: number, u1: number, v1: number, rArriba: number, rAbajo: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(u0 + rAbajo, v0);
  s.lineTo(u1 - rAbajo, v0);
  s.quadraticCurveTo(u1, v0, u1, v0 + rAbajo);
  s.lineTo(u1, v1 - rArriba);
  s.quadraticCurveTo(u1, v1, u1 - rArriba, v1);
  s.lineTo(u0 + rArriba, v1);
  s.quadraticCurveTo(u0, v1, u0, v1 - rArriba);
  s.lineTo(u0, v0 + rAbajo);
  s.quadraticCurveTo(u0, v0, u0 + rAbajo, v0);
  return s;
}

/**
 * Extruye una forma dibujada en (u = z, v = y) hacia −x: la cara de afuera queda en x = −(hondo + bisel) y la de
 * adentro en x = +bisel. Las tapas (grupo 0) tienen UV en cm de la forma; los costados y el bisel, el grupo 1.
 */
function extruida(forma: THREE.Shape, hondo: number, bisel = 0): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: hondo,
    bevelEnabled: bisel > 0,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** Contorno del PCB: esquinas de abajo achaflanadas, muesca de la llave y las muescas de los pestillos a los lados. */
function formaPcb(): THREE.Shape {
  const { largo: L, alto: H } = PCB;
  const u0 = -L / 2;
  const u1 = L / 2;
  const k = u0 + LLAVE * L;
  const s = new THREE.Shape();
  s.moveTo(u0 + 0.1, 0);
  s.lineTo(k - 0.06, 0);
  s.lineTo(k - 0.06, 0.3);
  s.lineTo(k + 0.06, 0.3);
  s.lineTo(k + 0.06, 0);
  s.lineTo(u1 - 0.1, 0);
  s.lineTo(u1, 0.1);
  s.lineTo(u1, 1.5);
  s.lineTo(u1 - 0.12, 1.56);
  s.lineTo(u1 - 0.12, 1.8);
  s.lineTo(u1, 1.86);
  s.lineTo(u1, H);
  s.lineTo(u0, H);
  s.lineTo(u0, 1.86);
  s.lineTo(u0 + 0.12, 1.8);
  s.lineTo(u0 + 0.12, 1.56);
  s.lineTo(u0, 1.5);
  s.lineTo(u0, 0.1);
  s.closePath();
  return s;
}

// --- Texturas --------------------------------------------------------------------------------------------------------

/** Ajusta una textura para que cubra el rectángulo (u0..u1, v0..v1) de una forma con UV en cm. */
function sobreRectangulo<T extends THREE.Texture>(t: T, u0: number, v0: number, u1: number, v1: number): T {
  t.repeat.set(1 / (u1 - u0), 1 / (v1 - v0));
  t.offset.set(-u0 / (u1 - u0), -v0 / (v1 - v0));
  return t;
}

/** Cara del PCB: máscara oscura, contactos dorados con la muesca y una fila de componentes chicos sobre ellos. */
function texturaPcbModulo(): THREE.CanvasTexture {
  const PX = 120;
  const { largo: L, alto: H } = PCB;
  const [c, g] = lienzo(Math.round(L * PX), Math.round(H * PX));
  const p = (cm: number) => cm * PX;
  const y = (v: number) => c.height - p(v);
  g.fillStyle = '#1b1a1c';
  g.fillRect(0, 0, c.width, c.height);
  // Contactos: paso de 0,85 mm, interrumpidos en la llave
  const k = LLAVE * L;
  const oro = g.createLinearGradient(0, y(0.3), 0, y(0));
  oro.addColorStop(0, '#e0bd62');
  oro.addColorStop(1, '#b68c34');
  g.fillStyle = oro;
  for (let u = 0.32; u < L - 0.3; u += 0.085) {
    if (Math.abs(u + 0.03 - k) < 0.16) continue;
    g.beginPath();
    g.roundRect(p(u), y(0.29), p(0.06), p(0.27), p(0.02));
    g.fill();
  }
  // Componentes chicos (resistencias de terminación) entre los contactos y el disipador
  g.fillStyle = '#8a7a63';
  for (let u = 0.6; u < L - 0.6; u += 0.42) {
    if (Math.abs(u - k) < 0.3) continue;
    g.fillRect(p(u), y(0.43), p(0.1), p(0.05));
  }
  // Pistas que bajan a los contactos
  g.strokeStyle = '#242326';
  g.lineWidth = 2;
  for (let u = 0.35; u < L - 0.3; u += 0.17) {
    g.beginPath();
    g.moveTo(p(u), y(0.3));
    g.lineTo(p(u), y(0.6));
    g.stroke();
  }
  return textura(c);
}

/** Parte lisa del disipador: anodizado con la faceta trapezoidal del centro y el nombre del modelo. */
function texturaCaraArriba(): THREE.CanvasTexture {
  const PX = 100;
  const L = DIS.largoArriba;
  const H = DIS.yArriba - DIS.yPaso;
  const [c, g] = lienzo(Math.round(L * PX), Math.round(H * PX));
  const p = (cm: number) => cm * PX;
  const fondo = g.createLinearGradient(0, 0, 0, c.height);
  fondo.addColorStop(0, '#565a60');
  fondo.addColorStop(1, COLOR.anodizado);
  g.fillStyle = fondo;
  g.fillRect(0, 0, c.width, c.height);
  // Faceta: un trapecio que baja desde el borde de arriba, más claro (refleja más luz)
  const faceta = g.createLinearGradient(0, 0, 0, p(0.62));
  faceta.addColorStop(0, '#7a7f86');
  faceta.addColorStop(1, COLOR.faceta);
  g.fillStyle = faceta;
  g.beginPath();
  g.moveTo(p(0.33 * L), 0);
  g.lineTo(p(0.67 * L), 0);
  g.lineTo(p(0.635 * L), p(0.62));
  g.lineTo(p(0.365 * L), p(0.62));
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(30,32,36,0.45)';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = COLOR.texto;
  g.font = `600 ${Math.round(p(0.27))}px "Bahnschrift", "Segoe UI", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('URBANE V RGB', p(0.5 * L), p(0.3));
  return textura(c);
}

/** Etiqueta negra del módulo: datos de la memoria y un código de barras. */
function texturaEtiqueta(): THREE.CanvasTexture {
  const PX = 200;
  const [c, g] = lienzo(Math.round(3.55 * PX), Math.round(0.97 * PX));
  const p = (cm: number) => cm * PX;
  g.fillStyle = '#121214';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#f2f2f2';
  g.fillRect(p(1.55), p(0.1), p(1.85), p(0.34));
  g.fillStyle = '#121214';
  for (let i = 0, x = p(1.6); x < p(3.35); i++) {
    const w = 1 + ((i * 7) % 4);
    if (i % 2 === 0) g.fillRect(x, p(0.13), w, p(0.24));
    x += w + 1 + ((i * 3) % 3);
  }
  g.fillStyle = '#e8e8e8';
  g.font = `500 ${Math.round(p(0.11))}px "Segoe UI", Arial, sans-serif`;
  g.textBaseline = 'middle';
  g.fillText('DDR5-6000 CL30-36-36-76', p(0.1), p(0.58));
  g.fillText('16GB 1.35V', p(0.1), p(0.74));
  g.textAlign = 'right';
  g.fillText('MADE IN TAIWAN', p(3.42), p(0.82));
  return textura(c);
}

// --- El módulo --------------------------------------------------------------------------------------------------------

/** Una chapa del disipador (la de −x); la de +x es la misma girada media vuelta. */
function chapa(caraArriba: THREE.Material, pulido: THREE.Material, nervio: THREE.Material, base: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const b = 0.04;
  // Parte de arriba: 2 mm de chapa con los bordes curvos pulidos (el bisel)
  const arriba = new THREE.Mesh(
    extruida(rectangulo(-DIS.largoArriba / 2 + b, DIS.yPaso + b, DIS.largoArriba / 2 - b, DIS.yArriba - b, 0.3, 0.05), 0.2 - 2 * b, b),
    [caraArriba, pulido],
  );
  arriba.position.x = -DIS.cara + 0.2 - b;
  g.add(arriba);
  // Pliegue de arriba hacia el centro (tapa la barra de luz por los lados)
  const pliegue = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.1, DIS.largoArriba - 0.4, 2, 0.03), pulido);
  pliegue.position.set(-0.17, DIS.yArriba - 0.07, 0);
  g.add(pliegue);
  // Parte de abajo: base más adentro y diez nervaduras redondeadas
  const fondo = new THREE.Mesh(extruida(rectangulo(-DIS.largoAbajo / 2, DIS.yAbajo, DIS.largoAbajo / 2, DIS.yPaso + 0.1, 0, 0.06), 0.12), base);
  fondo.position.x = -0.23;
  g.add(fondo);
  const n = 10;
  const paso = (DIS.yPaso - DIS.yAbajo) / n;
  const nervios = new THREE.InstancedMesh(new RoundedBoxGeometry(0.07, paso * 0.76, DIS.largoAbajo - 0.06, 2, 0.03), nervio, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) nervios.setMatrixAt(i, m.makeTranslation(-DIS.cara + 0.035, DIS.yAbajo + paso * (i + 0.5), 0));
  g.add(nervios);
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return g;
}

/** Módulo KLEVV URBANE V RGB DDR5 de 16 GB. La barra de luz se llama 'luz' (mundo.ts la prende al encender). */
export function crearKlevv(): THREE.Group {
  const g = new THREE.Group();
  const grano = mapasGrano(0.7);
  const anodizado = (map?: THREE.Texture) => new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : COLOR.anodizado, map: map ?? null, metalness: 0.55, roughness: 0.42, normalMap: grano.normal,
    normalScale: new THREE.Vector2(0.18, 0.18),
  });
  const caraArriba = anodizado(sobreRectangulo(texturaCaraArriba(), -DIS.largoArriba / 2, DIS.yPaso, DIS.largoArriba / 2, DIS.yArriba));
  const pulido = new THREE.MeshStandardMaterial({ color: COLOR.pulido, metalness: 0.92, roughness: 0.2 });
  const nervio = new THREE.MeshStandardMaterial({ color: 0x51555b, metalness: 0.6, roughness: 0.36 });
  const base = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.4, roughness: 0.6 });

  // PCB con los contactos (las dos caras con la misma textura)
  const pcbCara = new THREE.MeshStandardMaterial({ map: sobreRectangulo(texturaPcbModulo(), -PCB.largo / 2, 0, PCB.largo / 2, PCB.alto), roughness: 0.5, metalness: 0.3 });
  const pcbCanto = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.7 });
  const pcb = new THREE.Mesh(extruida(formaPcb(), PCB.grosor), [pcbCara, pcbCanto]);
  pcb.position.x = PCB.grosor / 2;
  pcb.castShadow = true;
  g.add(pcb);

  // Las dos chapas del disipador
  const izq = chapa(caraArriba, pulido, nervio, base);
  const der = chapa(caraArriba, pulido, nervio, base);
  der.rotation.y = Math.PI;
  g.add(izq, der);

  // Barra de luz difusa entre las chapas (apagada: la placa no tiene energía en la mesa)
  const luz = new THREE.Mesh(
    new RoundedBoxGeometry(0.17, ALTO - PCB.alto, DIS.largoArriba - 0.5, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.35, transparent: true, opacity: 0.9 }),
  );
  luz.position.y = (ALTO + PCB.alto) / 2;
  luz.name = 'luz';
  g.add(luz);

  // Etiqueta en las nervaduras de la cara +x, hacia el extremo −z (a la derecha mirando esa cara)
  const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 0.97), new THREE.MeshStandardMaterial({ map: texturaEtiqueta(), roughness: 0.55 }));
  etiqueta.rotation.y = Math.PI / 2;
  etiqueta.position.set(DIS.cara + 0.004, 1.42, -4.49);
  g.add(etiqueta);

  // Los chips quedan tapados por el disipador: de la PCB solo se ven los contactos y los bordes
  return g;
}
