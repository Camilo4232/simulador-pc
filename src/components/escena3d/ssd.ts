// SSD Kingston NV3 de 1 TB (M.2 2280, una sola cara) hecho en código. Formato M.2 2280: 22 × 80 mm, PCB de 0,8 mm, llave
// M a 4,8 mm del borde y la media luna del tornillo en el extremo. Dónde van el controlador, las dos memorias NAND, los
// puntos de prueba y la etiqueta se midió en fotos de la reseña de TechPowerUp, usadas solo como referencia. La etiqueta
// lleva solo texto (modelo, capacidad y números): sin el logo de la marca ni los sellos de certificación.
//
// Ejes: x a lo largo con el conector en x = 0, z a lo ancho, y hacia arriba (así lo pone mundo.ts, girado media vuelta).
// Para dibujar se usa la orientación de la foto ("P"): conector a la derecha, llave M abajo, X de 0 (tornillo) a 8 cm y
// Y de 0 (arriba) a 2,2 cm. Con el giro de mundo.ts, quien mira la placa de frente ve el SSD así.
import * as THREE from 'three';
import type { Materiales } from './modelos';
import { lienzo, textura } from './texturas';

const L = 8.0;
const W = 2.2;
const T = 0.08;
/** Llave M: centro a 4,8 mm del borde de abajo (en P), 1,2 mm de ancho; los contactos miden 3 mm. */
const LLAVE = { y: W - 0.48, ancho: 0.12, hondo: 0.34 };
const CONTACTOS = 0.3;
const TORNILLO = 0.17;
/** Chips en P: centro (X, Y), tamaño (a lo largo, a lo ancho) y alto. */
const CHIPS = [
  { nombre: 'controlador', x: L - 1.35, y: 0.85, largo: 1.12, ancho: 1.12, alto: 0.1 },
  { nombre: 'nand', x: L - 3.55, y: W / 2, largo: 1.2, ancho: 1.8, alto: 0.1 },
  { nombre: 'nand', x: L - 5.15, y: W / 2, largo: 1.2, ancho: 1.8, alto: 0.1 },
];
/** Etiqueta en P: casi todo el largo (deja libres el conector y el tornillo) y 1 mm a cada lado. */
const ETIQUETA = { x0: 0.75, x1: 7.35, y0: 0.1, y1: 2.1 };

/** De P a las coordenadas del modelo: x = L − X, z = W/2 − Y. */
const aX = (X: number) => L - X;
const aZ = (Y: number) => W / 2 - Y;

/** Contorno de la PCB en (x, s) con s = −z, para extruirla hacia arriba con rotateX(−π/2). */
function formaPcb(): THREE.Shape {
  const s = new THREE.Shape();
  const h = W / 2;
  const ch = 0.05; // chaflán de las esquinas del conector
  // La llave en s: Y = LLAVE.y → s = Y − W/2
  const k = LLAVE.y - h;
  s.moveTo(ch, -h);
  s.lineTo(L, -h);
  // Media luna del tornillo en el extremo (centro en x = L, s = 0)
  s.lineTo(L, -TORNILLO);
  s.absarc(L, 0, TORNILLO, -Math.PI / 2, -Math.PI * 1.5, true);
  s.lineTo(L, h);
  s.lineTo(ch, h);
  s.lineTo(0, h - ch);
  s.lineTo(0, k + LLAVE.ancho / 2);
  s.lineTo(LLAVE.hondo, k + LLAVE.ancho / 2);
  s.lineTo(LLAVE.hondo, k - LLAVE.ancho / 2);
  s.lineTo(0, k - LLAVE.ancho / 2);
  s.lineTo(0, -h + ch);
  s.closePath();
  return s;
}

/** Cara de la PCB en P: máscara azul, contactos dorados, anillo del tornillo, puntos de prueba y pistas. */
function texturaPcb(): THREE.CanvasTexture {
  const PX = 160;
  const [c, g] = lienzo(Math.round(L * PX), Math.round(W * PX));
  const p = (cm: number) => cm * PX;
  g.fillStyle = '#2a5496';
  g.fillRect(0, 0, c.width, c.height);
  // Pistas finas, un poco más claras que la máscara
  g.strokeStyle = 'rgba(70,120,190,0.35)';
  g.lineWidth = 1.5;
  let semilla = 41;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const y = p(0.15 + azar() * (W - 0.3));
    const x0 = p(0.6 + azar() * 6);
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0 + p(0.3 + azar() * 1.2), y);
    g.lineTo(x0 + p(0.5 + azar() * 1.2), y + p((azar() - 0.5) * 0.3));
    g.stroke();
  }
  // Contactos: paso de 0,5 mm por cara, interrumpidos en la llave
  const oro = g.createLinearGradient(p(L - CONTACTOS), 0, p(L), 0);
  oro.addColorStop(0, '#c9a24a');
  oro.addColorStop(1, '#e6c36a');
  g.fillStyle = oro;
  for (let y = 0.16; y < W - 0.14; y += 0.05) {
    if (Math.abs(y + 0.0175 - LLAVE.y) < LLAVE.ancho / 2 + 0.03) continue;
    g.fillRect(p(L - CONTACTOS + 0.03), p(y), p(CONTACTOS - 0.03), p(0.035));
  }
  // Anillo dorado alrededor de la media luna del tornillo
  g.fillStyle = '#d4b05a';
  g.beginPath();
  g.arc(0, p(W / 2), p(0.3), -Math.PI / 2, Math.PI / 2);
  g.fill();
  // Puntos de prueba (2 × 5) y dos pads cuadrados cerca del tornillo
  g.fillStyle = '#c98a4a';
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 5; j++) {
      g.beginPath();
      g.arc(p(0.26 + i * 0.13), p(0.22 + j * 0.13), p(0.035), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillRect(p(0.46), p(1.68), p(0.08), p(0.08));
  g.fillRect(p(0.46), p(1.84), p(0.08), p(0.08));
  return textura(c);
}

/** Etiqueta blanca en P: solo texto (sin logos ni sellos) y una matriz de datos. */
function texturaEtiqueta(): THREE.CanvasTexture {
  const PX = 220;
  const ancho = ETIQUETA.x1 - ETIQUETA.x0;
  const alto = ETIQUETA.y1 - ETIQUETA.y0;
  const [c, g] = lienzo(Math.round(ancho * PX), Math.round(alto * PX));
  const p = (cm: number) => cm * PX;
  g.fillStyle = '#f3f3f1';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1c1c1e';
  g.textBaseline = 'alphabetic';
  const texto = (t: string, x: number, y: number, tam: number, peso = 600, familia = '"Segoe UI", Arial, sans-serif') => {
    g.font = `${peso} ${Math.round(p(tam))}px ${familia}`;
    g.fillText(t, p(x), p(y));
  };
  // Modelo
  texto('NV3', 0.3, 1.32, 0.46, 300, '"Bahnschrift", "Segoe UI", Arial, sans-serif');
  texto('PCIe 4.0 NVMe M.2', 0.3, 1.58, 0.15, 500);
  // Datos del centro
  texto('WARRANTY VOID IF REMOVED', 1.75, 0.38, 0.12, 700);
  texto('SNV3S/1000G', 2.05, 0.7, 0.13, 700);
  texto('9907655-002.A00G', 2.05, 0.9, 0.13, 700);
  texto('10437228 - 2431', 2.05, 1.1, 0.13, 700);
  texto('DC 3.3V', 3.75, 0.7, 0.13, 700);
  texto('CHINA', 3.75, 0.9, 0.13, 700);
  texto('CAN ICES-3(B)/NMB-3(B)', 2.75, 1.6, 0.085, 500);
  // Capacidad, número de serie y matriz de datos
  texto('1TB', 5.0, 0.62, 0.24, 700);
  texto('50026B7685A1C3F2', 4.75, 0.9, 0.11, 600);
  let semilla = 313;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const n = 14;
  const celda = p(0.42) / n;
  const [mx, my] = [p(5.95), p(0.14)];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const borde = i === 0 || j === n - 1 || (j === 0 && i % 2 === 0) || (i === n - 1 && j % 2 === 1);
      if (borde || azar() < 0.48) g.fillRect(mx + i * celda, my + j * celda, celda + 0.5, celda + 0.5);
    }
  }
  return textura(c);
}

/** Alto de la etiqueta en un punto de P: se apoya en los chips y, como es rígida, baja suave y poco entre ellos. */
function altoEtiqueta(X: number, Y: number): number {
  let h = T + 0.004;
  for (const ch of CHIPS) {
    const dx = Math.max(0, Math.abs(X - ch.x) - ch.largo / 2);
    const dy = Math.max(0, Math.abs(Y - ch.y) - ch.ancho / 2);
    const d = Math.hypot(dx, dy);
    const t = Math.max(0, 1 - d / 0.7);
    h = Math.max(h, T + 0.004 + ch.alto * t * t * (3 - 2 * t));
  }
  return h;
}

export function crearNv3(m: Materiales): THREE.Group {
  const g = new THREE.Group();

  // PCB: las dos caras con la misma textura (los contactos están en las dos)
  const geo = new THREE.ExtrudeGeometry(formaPcb(), { depth: T, bevelEnabled: false, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2);
  const mapa = texturaPcb();
  // UV de las tapas = (x, s) en cm; en el lienzo, X = L − x e Y = s + W/2
  mapa.repeat.set(-1 / L, -1 / W);
  mapa.offset.set(1, 0.5);
  const pcb = new THREE.Mesh(geo, [
    new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.45, metalness: 0.15 }),
    new THREE.MeshStandardMaterial({ color: 0x23426f, roughness: 0.6 }),
  ]);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  g.add(pcb);

  // Controlador y memorias NAND (negros, mate); quedan bajo la etiqueta
  const negro = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.55 });
  for (const ch of CHIPS) {
    const chip = new THREE.Mesh(new THREE.BoxGeometry(ch.largo, ch.alto, ch.ancho), negro);
    chip.position.set(aX(ch.x), T + ch.alto / 2, aZ(ch.y));
    chip.castShadow = true;
    g.add(chip);
  }

  // Componentes chicos donde no llega la etiqueta: junto al conector y junto al tornillo
  const smd: [number, number, boolean][] = [
    [7.45, 0.45, false], [7.45, 0.75, false], [7.45, 1.25, true], [7.5, 1.55, false], [7.42, 1.95, true],
    [0.62, 1.2, true], [0.66, 1.42, false], [0.6, 0.95, false],
  ];
  const cuerpos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.04, 0.1).translate(0, T + 0.02, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a6f4c, roughness: 0.6 }), smd.length);
  const puntas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.036, 0.13).translate(0, T + 0.018, 0), m.metal, smd.length);
  const mm = new THREE.Matrix4();
  smd.forEach(([X, Y, giro], i) => {
    mm.makeRotationY(giro ? Math.PI / 2 : 0).setPosition(aX(X), 0, aZ(Y));
    cuerpos.setMatrixAt(i, mm);
    puntas.setMatrixAt(i, mm);
  });
  g.add(puntas, cuerpos);

  // Etiqueta: una malla que se apoya en los chips (vértice por vértice), con el texto en la orientación de P
  const ancho = ETIQUETA.x1 - ETIQUETA.x0;
  const alto = ETIQUETA.y1 - ETIQUETA.y0;
  const tela = new THREE.PlaneGeometry(ancho, alto, 180, 50);
  const pos = tela.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    // En el plano: px de −ancho/2 (borde izquierdo de P) a +ancho/2; py de −alto/2 (abajo en P) a +alto/2
    const X = ETIQUETA.x0 + pos.getX(i) + ancho / 2;
    const Y = ETIQUETA.y0 + alto / 2 - pos.getY(i);
    pos.setXYZ(i, aX(X), altoEtiqueta(X, Y), aZ(Y));
  }
  tela.computeVertexNormals();
  const etiqueta = new THREE.Mesh(tela, new THREE.MeshStandardMaterial({ map: texturaEtiqueta(), roughness: 0.6 }));
  etiqueta.receiveShadow = true;
  g.add(etiqueta);
  return g;
}
