// AMD Ryzen 5 9600X (AM5, LGA1718) hecho en código. Paquete de 40 × 40 mm (formato AM5). El contorno del IHS se midió en
// una foto de reseña (TechPowerUp), usada solo como referencia: 38,5 mm de lado, esquinas redondeadas y dos muescas por
// lado (poco hondas del lado del triángulo; hondas, con condensadores a la vista, en los otros tres). Lo impreso es solo
// texto (nombre y números de parte), sin los logos de AMD ni de Ryzen.
//
// Ejes: x a la derecha, z hacia el usuario, y hacia arriba. El triángulo dorado queda en la esquina (−x, +z) sin girar,
// como espera mundo.ts. En la foto, con el texto derecho, el triángulo está arriba a la izquierda: así que el texto queda
// de lado, con su parte de arriba hacia −x (como se ve una CPU AM5 puesta en la placa). La tapa llega a 0,47 cm (el
// Freezer se asienta sobre esa altura) y la pasta se llama 'pasta'.
import * as THREE from 'three';
import type { Materiales } from './modelos';
import { lienzo, textura, texturaPines } from './texturas';

const LADO = 4.0;
const SUSTRATO = 0.12;
const TAPA = { mitad: 3.85 / 2, arriba: 0.47 };
/**
 * Muescas del IHS. En los lados x = ±H (arriba y abajo en la foto) van de |z| = 0,18 a 1,24 cm: poco hondas en −x (el lado
 * del triángulo), hondas en +x. En los lados z = ±H (los costados de la foto) van de |x| = 0,43 a 1,25 cm, hondas.
 */
const MUESCA = { a0: 0.18, a1: 1.24, b0: 0.43, b1: 1.25, honda: 0.5, baja: 0.2 };

/** Polígono con cada esquina redondeada (radio por vértice), dibujado en (x, −z) para extruirlo hacia arriba. */
function poligonoRedondeado(puntos: [number, number, number][]): THREE.Shape {
  const s = new THREE.Shape();
  const n = puntos.length;
  const p = (i: number) => puntos[((i % n) + n) % n]!;
  const hacia = (a: [number, number, number], b: [number, number, number], d: number): [number, number] => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const t = Math.min(d, l / 2) / l;
    return [a[0] + dx * t, a[1] + dz * t];
  };
  for (let i = 0; i < n; i++) {
    const v = p(i);
    const r = v[2];
    const [ax, az] = hacia(v, p(i - 1), r);
    const [bx, bz] = hacia(v, p(i + 1), r);
    if (i === 0) s.moveTo(ax, -az);
    else s.lineTo(ax, -az);
    s.quadraticCurveTo(v[0], -v[1], bx, -bz);
  }
  s.closePath();
  return s;
}

/** Contorno del IHS en (x, z): muescas poco hondas en el lado −x, hondas en los otros tres. */
function contornoIhs(): THREE.Shape {
  const H = TAPA.mitad;
  const { a0, a1, b0, b1, honda, baja } = MUESCA;
  const e = 0.25; // esquinas de afuera
  const c = 0.07; // esquinas de las muescas
  const pts: [number, number, number][] = [
    [-H, -H, e],
    // Lado −z
    [-b1, -H, c], [-b1, -H + honda, c], [-b0, -H + honda, c], [-b0, -H, c],
    [b0, -H, c], [b0, -H + honda, c], [b1, -H + honda, c], [b1, -H, c],
    [H, -H, e],
    // Lado +x
    [H, -a1, c], [H - honda, -a1, c], [H - honda, -a0, c], [H, -a0, c],
    [H, a0, c], [H - honda, a0, c], [H - honda, a1, c], [H, a1, c],
    [H, H, e],
    // Lado +z
    [b1, H, c], [b1, H - honda, c], [b0, H - honda, c], [b0, H, c],
    [-b0, H, c], [-b0, H - honda, c], [-b1, H - honda, c], [-b1, H, c],
    [-H, H, e],
    // Lado −x (el del triángulo), muescas poco hondas
    [-H, a1, c], [-H + baja, a1, c], [-H + baja, a0, c], [-H, a0, c],
    [-H, -a0, c], [-H + baja, -a0, c], [-H + baja, -a1, c], [-H, -a1, c],
  ];
  return poligonoRedondeado(pts);
}

/**
 * Lo grabado con láser en el IHS (sin logos): la marca de esquina, el nombre, la matriz de datos y los números de parte,
 * en el lugar que tienen en la foto (en cm desde la esquina de arriba a la izquierda del IHS). Fondo transparente.
 */
function texturaImpresion(nombre: string): THREE.CanvasTexture {
  const PX = 200;
  const L = TAPA.mitad * 2;
  const [c, g] = lienzo(Math.round(L * PX), Math.round(L * PX));
  const p = (cm: number) => cm * PX;
  const tinta = 'rgba(48,51,56,0.92)';
  g.fillStyle = tinta;
  g.strokeStyle = tinta;
  // Círculo de la esquina
  g.lineWidth = p(0.018);
  g.beginPath();
  g.arc(p(0.4), p(0.43), p(0.065), 0, Math.PI * 2);
  g.stroke();
  // Nombre del modelo en cursiva
  g.textBaseline = 'middle';
  g.font = `italic 700 ${Math.round(p(0.23))}px "Segoe UI", Arial, sans-serif`;
  g.fillText(nombre, p(0.78), p(1.95));
  // Matriz de datos de 16 × 16 con el borde en L y el reloj del otro lado
  let s = 977;
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 16;
  const celda = p(0.64) / n;
  const [mx, my] = [p(0.75), p(2.34)];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const borde = i === 0 || j === n - 1 || (j === 0 && i % 2 === 0) || (i === n - 1 && j % 2 === 1);
      if (borde || azar() < 0.48) g.fillRect(mx + i * celda, my + j * celda, celda + 0.5, celda + 0.5);
    }
  }
  // Números de parte (los de lote son inventados)
  g.font = `400 ${Math.round(p(0.118))}px "Consolas", "Courier New", monospace`;
  ['100-000001405', 'AF 2430PGT', '9MG7714S20051', 'MADE IN MALAYSIA'].forEach((t, i) => g.fillText(t, p(1.52), p(2.43 + i * 0.142)));
  return textura(c);
}

export function crearRyzen(m: Materiales, nombre: string): THREE.Group {
  const g = new THREE.Group();

  // Sustrato verde azulado, con los contactos abajo
  const sustrato = new THREE.Mesh(new THREE.BoxGeometry(LADO, SUSTRATO, LADO), new THREE.MeshStandardMaterial({ color: 0x1f6f86, roughness: 0.55, metalness: 0.1 }));
  sustrato.position.y = SUSTRATO / 2;
  sustrato.castShadow = true;
  sustrato.receiveShadow = true;
  g.add(sustrato);
  const contactos = new THREE.Mesh(new THREE.PlaneGeometry(LADO - 0.3, LADO - 0.3), new THREE.MeshStandardMaterial({ map: texturaPines(), metalness: 0.7, roughness: 0.35 }));
  contactos.rotation.x = Math.PI / 2;
  contactos.position.y = -0.001;
  g.add(contactos);

  // IHS niquelado: extruido hacia arriba desde el sustrato, con un bisel chico en el canto
  const b = 0.025;
  const geo = new THREE.ExtrudeGeometry(contornoIhs(), { depth: TAPA.arriba - SUSTRATO - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, SUSTRATO + b, 0);
  const ihs = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xc8cbcf, metalness: 0.85, roughness: 0.3 }));
  ihs.castShadow = true;
  ihs.receiveShadow = true;
  g.add(ihs);
  // El texto: arriba del lienzo hacia −x, renglones de +z a −z (ver la nota del principio)
  const impresion = new THREE.Mesh(new THREE.PlaneGeometry(TAPA.mitad * 2, TAPA.mitad * 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: texturaImpresion(nombre), transparent: true, metalness: 0.6, roughness: 0.5, depthWrite: false }));
  impresion.position.y = TAPA.arriba + 0.002;
  g.add(impresion);

  // Condensadores chicos en las muescas hondas: en +x, dos filas a lo largo de z; en ±z, dos filas a lo largo de x
  const posiciones: [number, number, boolean][] = [];
  const H = TAPA.mitad;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const z = s * (MUESCA.a0 + 0.14 + k * 0.155);
      posiciones.push([H - 0.14, z, true], [H - 0.33, z, true]);
    }
    for (const lado of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const x = s * (MUESCA.b0 + 0.13 + k * 0.18);
        posiciones.push([x, lado * (H - 0.14), false], [x, lado * (H - 0.33), false]);
      }
    }
  }
  // Cuerpo café de cerámica y las dos puntas metálicas (una caja más larga y más delgada que asoma por los extremos)
  const tapas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.05, 0.055).translate(0, SUSTRATO + 0.025, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a6f4c, roughness: 0.6 }), posiciones.length);
  const terminales = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.046, 0.05).translate(0, SUSTRATO + 0.023, 0), m.metal, posiciones.length);
  const mm = new THREE.Matrix4();
  posiciones.forEach(([x, z, giro], i) => {
    mm.makeRotationY(giro ? Math.PI / 2 : 0).setPosition(x, 0, z);
    tapas.setMatrixAt(i, mm);
    terminales.setMatrixAt(i, mm);
  });
  g.add(terminales, tapas);

  // Triángulo dorado en la esquina (−x, +z)
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0.5, 0);
  tri.lineTo(0, 0.5);
  tri.closePath();
  const t = new THREE.Mesh(new THREE.ShapeGeometry(tri), m.dorado);
  t.rotation.x = -Math.PI / 2;
  t.position.set(-LADO / 2 + 0.05, SUSTRATO + 0.002, LADO / 2 - 0.05);
  g.add(t);

  // Pasta térmica (aparece al aplicarla)
  const pasta = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.4 }));
  pasta.scale.y = 0.35;
  pasta.position.y = TAPA.arriba;
  pasta.name = 'pasta';
  pasta.visible = false;
  g.add(pasta);
  return g;
}
