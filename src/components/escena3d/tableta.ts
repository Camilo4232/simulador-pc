// Tableta Wacom One M (CTC6110WL, la de 2023), hecha en código. Medidas de la hoja de datos de Wacom: 252 × 181 × 8 mm,
// área activa de 216 × 135 mm. La grilla de cruces (que marca el área activa), la luz, el borde blanco y la presilla del
// lápiz se midieron en la foto oficial de arriba; el orden de lo que va en el canto de atrás (botón de encendido, USB-C,
// botón de modo y la ranura de la correa) sale del manual de Wacom, y sus posiciones son aproximadas. Las fotos se
// usaron solo para medir. Sin el logo de la marca.
//
// Ejes: x a lo ancho, y hacia arriba desde el escritorio, z hacia quien dibuja (el canto de atrás queda en −z). El origen
// queda en el escritorio, bajo el centro de la tableta.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano, repetida, texturaDibujada } from './acabados';

/** Cuerpo, en cm. */
const W = { ancho: 25.2, fondo: 18.1, alto: 0.8, radio: 0.6, borde: 0.2 };
/** Grilla de cruces: 21 columnas y 14 filas, medidas desde la esquina de arriba a la izquierda del cuerpo. */
const GRILLA = { x0: 1.76, pasoX: 1.0825, columnas: 21, c0: 3.12, pasoC: 1.04, filas: 14 };
/** Luz de estado, desde la misma esquina. */
const LUZ = { x: 2.28, c: 1.74 };
/** Lápiz Wacom One: 149 × 9,5 mm, blanco con el extremo gris y el botón doble. */
const LAPIZ = { largo: 14.9, radio: 0.475, cono: 1.5, blanco: 8.4, boton: [3.1, 5.15] as const };
/** Presilla de tela elástica, centrada en el canto de atrás: 39 mm de ancho y sobresale 14 mm. */
const PRESILLA = { ancho: 3.9, sale: 1.4 };

/** Posición del puerto USB-C (en el canto de atrás, coordenadas de la tableta), para el cable. */
export const PUERTO_TABLETA = new THREE.Vector3(-W.ancho / 2 + 3.2, W.alto / 2, -W.fondo / 2);

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

function rectRedondeado(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const [a, b] = [w / 2, h / 2];
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, b - r);
  s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b);
  s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + r);
  s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Superficie oscura: la grilla de cruces y la luz de estado, dibujadas con la medida de la foto. */
function texturaSuperficie(ancho: number, fondo: number): THREE.CanvasTexture {
  const PX = 48;
  return texturaDibujada('wacom-one-m-superficie', Math.round(ancho * PX), Math.round(fondo * PX), (g, w, h) => {
    g.fillStyle = '#2b2c2d';
    g.fillRect(0, 0, w, h);
    const X = (x: number) => (x - W.borde) * PX;
    const C = (c: number) => (c - W.borde) * PX;
    g.strokeStyle = '#7d8083';
    g.lineWidth = 0.035 * PX;
    const brazo = 0.11 * PX;
    for (let i = 0; i < GRILLA.columnas; i++) {
      for (let j = 0; j < GRILLA.filas; j++) {
        const x = X(GRILLA.x0 + i * GRILLA.pasoX);
        const y = C(GRILLA.c0 + j * GRILLA.pasoC);
        g.beginPath();
        g.moveTo(x - brazo, y);
        g.lineTo(x + brazo, y);
        g.moveTo(x, y - brazo);
        g.lineTo(x, y + brazo);
        g.stroke();
      }
    }
    // Luz de estado apagada: un punto gris
    g.fillStyle = '#6c6f72';
    g.beginPath();
    g.arc(X(LUZ.x), C(LUZ.c), 0.06 * PX, 0, Math.PI * 2);
    g.fill();
  });
}

/** Lápiz: punta cónica blanca con la mina gris, cuerpo blanco con el botón doble y el extremo gris. El eje va en +y. */
function lapiz(): THREE.Group {
  const g = new THREE.Group();
  const { largo: L, radio: r, cono, blanco } = LAPIZ;
  const blancoMat = new THREE.MeshStandardMaterial({ color: 0xdcdcd9, roughness: 0.45 });
  const grisMat = new THREE.MeshStandardMaterial({ color: 0x6e7074, roughness: 0.35, metalness: 0.3 });
  // Perfil de la punta (de la mina al cuerpo), girado alrededor del eje
  const punta = new THREE.LatheGeometry(
    [0, 0.1, 0.3, 0.55, 0.8, 1.0].map((t) => new THREE.Vector2(0.09 + (r - 0.09) * Math.sin((t * Math.PI) / 2), t * cono)),
    32,
  );
  g.add(malla(punta, blancoMat));
  const mina = malla(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x9a9c9f, roughness: 0.6 }), false);
  mina.position.y = -0.05;
  g.add(mina);
  const cuerpo = malla(new THREE.CylinderGeometry(r, r, blanco - cono, 32), blancoMat);
  cuerpo.position.y = (cono + blanco) / 2;
  g.add(cuerpo);
  // Extremo gris, con el borde del final apenas redondeado
  const largoGris = L - blanco;
  const extremo = new THREE.LatheGeometry(
    [[r, 0], [r, largoGris - 0.12], [r - 0.04, largoGris - 0.035], [r - 0.14, largoGris], [0, largoGris]].map(([x, y]) => new THREE.Vector2(x, y)),
    32,
  );
  extremo.translate(0, blanco, 0);
  g.add(malla(extremo, grisMat));
  // Botón doble (balancín), un poco salido del cuerpo, del lado −x (que queda arriba con el lápiz acostado)
  const [b0, b1] = LAPIZ.boton;
  const boton = malla(new RoundedBoxGeometry(0.12, b1 - b0, 0.42, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0xe6e6e3, roughness: 0.4 }), false);
  boton.position.set(-(r - 0.02), (b0 + b1) / 2, 0);
  g.add(boton);
  const junta = malla(new THREE.BoxGeometry(0.13, 0.012, 0.44), new THREE.MeshStandardMaterial({ color: 0xa9aaa8 }), false);
  junta.position.set(-r, (b0 + b1) / 2, 0);
  g.add(junta);
  return g;
}

/** Textura de la tela de la presilla: estrías a lo largo del lápiz. */
function texturaPresilla(): THREE.CanvasTexture {
  return texturaDibujada('wacom-presilla', 256, 32, (g, w, h) => {
    g.fillStyle = '#18191a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c2d2f';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h);
  });
}

/** Wacom One M con el lápiz guardado en su presilla. */
export function tableta(): THREE.Group {
  const g = new THREE.Group();
  const { ancho: A, fondo: F, alto: H, radio: R, borde: B } = W;

  // Cuerpo blanco con los cantos redondeados (el bisel del extruido)
  const cuerpo = new THREE.ExtrudeGeometry(rectRedondeado(A - 2 * B, F - 2 * B, R - B), {
    depth: H - 2 * B, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 5, curveSegments: 10,
  });
  cuerpo.rotateX(-Math.PI / 2);
  cuerpo.translate(0, B, 0);
  g.add(malla(cuerpo, new THREE.MeshStandardMaterial({ color: 0xe4e4e2, roughness: 0.5 })));

  // Superficie oscura de dibujo, áspera (para que el lápiz se sienta como en papel)
  const [sw, sf] = [A - 2 * B, F - 2 * B];
  const sup = new THREE.ShapeGeometry(rectRedondeado(sw, sf, R - B), 10);
  const uv = sup.attributes.uv as THREE.BufferAttribute;
  const pos = sup.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sf + 0.5);
  sup.rotateX(-Math.PI / 2);
  const { normal, rugosidad } = mapasGrano(0.5);
  const superficie = new THREE.MeshStandardMaterial({
    map: texturaSuperficie(sw, sf), roughness: 0.9,
    normalMap: repetida(normal, sw / 0.5, sf / 0.5), roughnessMap: repetida(rugosidad, sw / 0.5, sf / 0.5),
    polygonOffset: true, polygonOffsetFactor: -1,
  });
  superficie.normalScale.set(0.15, 0.15);
  const s = malla(sup, superficie, false);
  s.position.y = H + 0.002;
  g.add(s);

  // Canto de atrás, de izquierda a derecha (el orden del manual): botón de encendido, USB-C, botón de modo y, al otro
  // extremo, la ranura de la correa del lápiz. El USB-C queda a la izquierda de la punta del lápiz guardado.
  const atras = -F / 2;
  const negro = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.6 });
  const detalles: [number, number, number, THREE.Material][] = [
    [-A / 2 + 1.5, 0.55, 0.2, new THREE.MeshStandardMaterial({ color: 0xcfd0cd, roughness: 0.45 })],
    [PUERTO_TABLETA.x, 0.86, 0.28, negro],
    [-A / 2 + 4.6, 0.16, 0.16, negro],
    [A / 2 - 1.5, 0.5, 0.14, negro],
  ];
  for (const [x, w, h, mat] of detalles) {
    const d = malla(new RoundedBoxGeometry(w, h, 0.06, 2, Math.min(w, h) / 2 - 0.001), mat, false);
    d.position.set(x, H / 2, atras + 0.01);
    g.add(d);
  }

  // Presilla de tela en el centro del canto de atrás, con el lápiz adentro (la punta a la izquierda). El tubo de tela
  // sobresale 1,4 cm del canto, y una lengüeta lo une a la tableta.
  const radioTela = LAPIZ.radio + 0.08;
  const zLapiz = atras - PRESILLA.sale + radioTela;
  const yLapiz = radioTela + 0.005;
  const tela = new THREE.MeshStandardMaterial({ map: repetida(texturaPresilla(), 4, 1), roughness: 0.85, side: THREE.DoubleSide });
  const tubo = malla(new THREE.CylinderGeometry(radioTela, radioTela, PRESILLA.ancho, 36, 1, true), tela);
  tubo.rotation.z = Math.PI / 2;
  tubo.position.set(0, yLapiz, zLapiz);
  g.add(tubo);
  const [zA, zB] = [zLapiz, atras + 0.3];
  const lengueta = malla(new THREE.BoxGeometry(PRESILLA.ancho, 0.1, zB - zA), tela);
  lengueta.position.set(0, H / 2, (zA + zB) / 2);
  g.add(lengueta);
  const l = lapiz();
  l.rotation.z = -Math.PI / 2;
  l.position.set(-LAPIZ.largo * 0.51, yLapiz, zLapiz);
  g.add(l);
  return g;
}
