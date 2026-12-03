// Escritorio del paso 12, hecho en código: mesa de madera, monitor ASUS ProArt PA278QGV (27", pantalla de 59,8 × 33,6 cm
// por la diagonal), teclado y mouse Logitech MK540 (tamaño completo, con teclado numérico, como dice el documento),
// tableta Wacom One M y la UPS. Lo que el documento no trae (base y columna del monitor, distribución del teclado, forma
// del mouse y de la UPS) es esquema. Sin logos: las marcas van solo como texto.
//
// Ejes del escritorio: x a lo ancho, y hacia arriba desde la superficie, z hacia quien mira (el monitor en −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapaCepillado, mapasGrano, repetida, texturaDibujada, texturaMadera } from './acabados';
import { MONITOR, UPS3D } from './medidas';
import type { Materiales } from './modelos';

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

function bloque(w: number, h: number, d: number, mat: THREE.Material, r = 0.04): THREE.Mesh {
  const radio = Math.min(r, w / 2, h / 2, d / 2);
  const g = radio > 0.001 ? new RoundedBoxGeometry(w, h, d, 3, radio) : new THREE.BoxGeometry(w, h, d);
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

/** Losa con esquinas redondeadas en planta (ancho × fondo), extruida hacia arriba `alto`, con bisel. */
function losa(ancho: number, fondo: number, alto: number, r: number, mat: THREE.Material, bisel = 0.15): THREE.Mesh {
  const s = new THREE.Shape();
  const [a, b] = [ancho / 2 - bisel, fondo / 2 - bisel];
  const rr = Math.max(0.01, r - bisel);
  s.moveTo(-a + rr, -b);
  s.lineTo(a - rr, -b);
  s.absarc(a - rr, -b + rr, rr, -Math.PI / 2, 0, false);
  s.lineTo(a, b - rr);
  s.absarc(a - rr, b - rr, rr, 0, Math.PI / 2, false);
  s.lineTo(-a + rr, b);
  s.absarc(-a + rr, b - rr, rr, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + rr);
  s.absarc(-a + rr, -b + rr, rr, Math.PI, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, alto - 2 * bisel), bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 3, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bisel, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// --- Monitor ------------------------------------------------------------------------------------------------------

function monitor(nombre: string): { grupo: THREE.Group; pantalla: THREE.Mesh } {
  const g = new THREE.Group();
  const { x, z, ancho, alto, centroY } = MONITOR;
  const { normal, rugosidad } = mapasGrano(1 / 30);
  const carcasa = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.15, roughness: 0.62, normalMap: normal, roughnessMap: rugosidad });
  carcasa.normalScale.set(0.25, 0.25);
  const bisel = new THREE.MeshStandardMaterial({ color: 0x0d0e10, metalness: 0.1, roughness: 0.45 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.85, roughness: 0.38, roughnessMap: mapaCepillado(6) });

  // Base rectangular con cantos redondeados y columna con el agujero para ordenar cables
  g.add(en(losa(26, 20, 1.0, 2.2, metal, 0.3), x, 0, z + 1));
  const zCol = z - 3.1;
  const columna = bloque(5.4, centroY + 2, 2.4, metal, 0.6);
  columna.position.set(x, 0.6, zCol);
  g.add(columna);
  const agujero = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }));
  agujero.scale.y = 1.6;
  agujero.rotation.y = Math.PI;
  agujero.position.set(x, 9, zCol - 1.21);
  g.add(agujero);

  // Cuerpo: carcasa de atrás (más honda arriba del centro, donde va la electrónica) y el marco de adelante
  const marcoAncho = ancho + 1.2;
  const marcoAlto = alto + 2.6;
  const yMarco = centroY - alto / 2 - 1.9;
  g.add(en(bloque(marcoAncho, marcoAlto, 1.8, carcasa, 0.35), x, yMarco, z + 0.15));
  g.add(en(bloque(ancho * 0.7, alto * 0.62, 1.4, carcasa, 0.9), x, centroY - alto * 0.22, z - 1.2));
  // Bisel fino de 3 lados y "mentón" más grueso abajo, con el nombre del modelo
  const frente = new THREE.Group();
  frente.add(en(bloque(marcoAncho, 0.5, 0.2, bisel, 0.05), x, centroY + alto / 2 + 0.05, z + 1.12));
  frente.add(en(bloque(0.55, alto + 0.6, 0.2, bisel, 0.05), x - ancho / 2 - 0.3, centroY - alto / 2 - 0.05, z + 1.12));
  frente.add(en(bloque(0.55, alto + 0.6, 0.2, bisel, 0.05), x + ancho / 2 + 0.3, centroY - alto / 2 - 0.05, z + 1.12));
  frente.add(en(bloque(marcoAncho, 1.9, 0.3, carcasa, 0.1), x, yMarco, z + 1.08));
  g.add(frente);
  const textoNombre = texturaDibujada(`monitor-${nombre}`, 1024, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#c9ccd1';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '600 54px "Segoe UI", Arial, sans-serif';
    c.fillText(nombre, w / 2, h / 2);
  });
  const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.12), new THREE.MeshStandardMaterial({ map: textoNombre, transparent: true, roughness: 0.6 }));
  rotulo.position.set(x, yMarco + 0.85, z + 1.24);
  g.add(rotulo);
  // Luz de encendido y botones abajo a la derecha
  for (let i = 0; i < 5; i++) g.add(en(bloque(0.5, 0.18, 0.5, bisel, 0.08), x + ancho / 2 - 2 - i * 1.1, yMarco - 0.1, z + 0.4));

  // Pantalla: panel mate (antirreflejo) con un poco de brillo para que se note apagada
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshPhysicalMaterial({
    color: 0x040506, roughness: 0.32, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.9,
  }));
  pantalla.position.set(x, centroY, z + 1.22);
  g.add(pantalla);
  // Unión de la columna con la carcasa (bisagra)
  g.add(en(bloque(10, 6, 1.3, metal, 0.4), x, centroY - 4, z - 2.4));
  return { grupo: g, pantalla };
}

// --- Teclado MK540 ------------------------------------------------------------------------------------------------

/** Una fila: ancho de cada tecla en unidades (u); un número negativo es un espacio de ese ancho. */
type Fila = [number, string][];
const U = 1.9;
/** Bloque principal, flechas y teclado numérico, de arriba (funciones) hacia abajo. */
const FILAS: { y: number; teclas: Fila }[] = [
  { y: 0, teclas: [[1, 'Esc'], [-1, ''], [1, 'F1'], [1, 'F2'], [1, 'F3'], [1, 'F4'], [-0.5, ''], [1, 'F5'], [1, 'F6'], [1, 'F7'], [1, 'F8'], [-0.5, ''], [1, 'F9'], [1, 'F10'], [1, 'F11'], [1, 'F12'], [-0.25, ''], [1, 'Impr'], [1, 'Bloq'], [1, 'Pausa'], [-0.25, ''], [1, ''], [1, ''], [1, ''], [1, '']] },
  { y: 1.25, teclas: [[1, 'º'], [1, '1'], [1, '2'], [1, '3'], [1, '4'], [1, '5'], [1, '6'], [1, '7'], [1, '8'], [1, '9'], [1, '0'], [1, "'"], [1, '¿'], [2, '←'], [-0.25, ''], [1, 'Ins'], [1, 'Inicio'], [1, 'RePág'], [-0.25, ''], [1, 'Num'], [1, '/'], [1, '*'], [1, '-']] },
  { y: 2.25, teclas: [[1.5, 'Tab'], [1, 'Q'], [1, 'W'], [1, 'E'], [1, 'R'], [1, 'T'], [1, 'Y'], [1, 'U'], [1, 'I'], [1, 'O'], [1, 'P'], [1, '´'], [1, '+'], [1.5, ''], [-0.25, ''], [1, 'Supr'], [1, 'Fin'], [1, 'AvPág'], [-0.25, ''], [1, '7'], [1, '8'], [1, '9'], [1, '+']] },
  { y: 3.25, teclas: [[1.75, 'Mayús'], [1, 'A'], [1, 'S'], [1, 'D'], [1, 'F'], [1, 'G'], [1, 'H'], [1, 'J'], [1, 'K'], [1, 'L'], [1, 'Ñ'], [1, '{'], [1, '}'], [1.25, '↵'], [-3.5, ''], [1, '4'], [1, '5'], [1, '6']] },
  { y: 4.25, teclas: [[1.25, '⇧'], [1, '<'], [1, 'Z'], [1, 'X'], [1, 'C'], [1, 'V'], [1, 'B'], [1, 'N'], [1, 'M'], [1, ','], [1, '.'], [1, '-'], [2.75, '⇧'], [-1.25, ''], [1, '↑'], [-1.25, ''], [1, '1'], [1, '2'], [1, '3'], [1, 'Intro']] },
  { y: 5.25, teclas: [[1.25, 'Ctrl'], [1.25, 'Win'], [1.25, 'Alt'], [6.25, ''], [1.25, 'AltGr'], [1.25, 'Fn'], [1.25, 'Menú'], [1.25, 'Ctrl'], [-0.25, ''], [1, '←'], [1, '↓'], [1, '→'], [-0.25, ''], [2, '0'], [1, '.']] },
];

export function teclado(): THREE.Group {
  const g = new THREE.Group();
  const { normal, rugosidad } = mapasGrano(1.0);
  const cuerpoMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.05, roughness: 0.6, normalMap: normal, roughnessMap: rugosidad });
  cuerpoMat.normalScale.set(0.3, 0.3);
  const anchoTotal = 22.75 * U + 1.6;
  const fondoTeclas = 6.25 * U + 1.2;
  // Cuerpo con el apoyamuñecas integrado (más bajo, adelante) y la parte de las teclas un poco inclinada
  const cuerpo = losa(anchoTotal, fondoTeclas + 5.5, 1.5, 1.2, cuerpoMat, 0.35);
  cuerpo.position.z = 2.75 - 0.6;
  g.add(cuerpo);
  const zona = losa(anchoTotal - 0.8, fondoTeclas - 0.2, 0.25, 0.8, new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.8 }), 0.05);
  zona.position.set(0, 1.4, -0.6);
  g.add(zona);

  // Teclas: tronco de pirámide (más angosto arriba), una instancia por tecla, escalada a su ancho
  const tecla = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.82, Math.SQRT1_2, 0.75, 4, 1);
  tecla.rotateY(Math.PI / 4);
  tecla.translate(0, 0.375, 0);
  const lista: { x: number; z: number; w: number; h: number; texto: string }[] = [];
  const x0 = -anchoTotal / 2 + 0.8;
  const z0 = -fondoTeclas / 2 - 0.6 + 0.6;
  for (const fila of FILAS) {
    let cx = 0;
    for (const [w, texto] of fila.teclas) {
      if (w < 0) {
        cx += -w;
        continue;
      }
      lista.push({ x: x0 + (cx + w / 2) * U, z: z0 + (fila.y + 0.5) * U, w, h: 1, texto });
      cx += w;
    }
  }
  // "+" y "Intro" del teclado numérico ocupan dos filas: se estiran hacia abajo
  for (const t of lista) {
    if (t.x > x0 + 18.5 * U && (t.texto === '+' || t.texto === 'Intro')) {
      t.h = 2;
      t.z += U / 2;
    }
  }
  const capas = new THREE.InstancedMesh(tecla, new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.55 }), lista.length);
  const mm = new THREE.Matrix4();
  lista.forEach((t, i) => {
    mm.compose(new THREE.Vector3(t.x, 1.45, t.z), new THREE.Quaternion(), new THREE.Vector3(t.w * U - 0.3, 1, t.h * U - 0.3));
    capas.setMatrixAt(i, mm);
  });
  capas.castShadow = true;
  capas.receiveShadow = true;
  g.add(capas);

  // Leyendas: un solo plano transparente sobre las teclas con todos los textos dibujados en su lugar
  const ancho = anchoTotal;
  const fondo = fondoTeclas;
  const px = 40; // píxeles por cm
  const leyendas = texturaDibujada('teclado-mk540', Math.round(ancho * px), Math.round(fondo * px), (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#d9dce0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const t of lista) {
      if (!t.texto) continue;
      const largo = t.texto.length;
      c.font = `500 ${largo > 2 ? 15 : 22}px "Segoe UI", Arial, sans-serif`;
      c.fillText(t.texto, (t.x + ancho / 2) * px, (t.z + fondo / 2) * px);
    }
  });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), new THREE.MeshBasicMaterial({ map: leyendas, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }));
  plano.rotation.x = -Math.PI / 2;
  plano.position.y = 2.21;
  g.add(plano);
  return g;
}

/** Mouse del MK540: forma de gota simétrica, dos botones, rueda. */
export function mouse(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 48, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    // Más ancho y alto atrás (z > 0) que adelante; la base es plana
    const atras = (z + 1) / 2;
    const ancho = 3.0 * (0.82 + 0.18 * Math.sin(atras * Math.PI * 0.9));
    const alto = 3.0 * (0.62 + 0.38 * Math.sin(Math.min(1, atras * 1.1) * Math.PI * 0.62));
    pos.setXYZ(i, x * ancho, Math.max(y, -0.05) * alto, z * 5.2);
  }
  geo.computeVertexNormals();
  const cuerpo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.45, metalness: 0.05 }));
  cuerpo.castShadow = true;
  cuerpo.receiveShadow = true;
  g.add(cuerpo);
  // Rueda entre los dos botones
  const rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.42, 24), new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.8 }));
  rueda.rotation.z = Math.PI / 2;
  rueda.position.set(0, 2.4, -2.1);
  g.add(rueda);
  return g;
}

// --- Tableta Wacom One M --------------------------------------------------------------------------------------------

export function tableta(): THREE.Group {
  const g = new THREE.Group();
  // 27,7 × 18,9 cm y 0,9 cm de grosor (tamaño mediano)
  const [A, F] = [27.7, 18.9];
  const cuerpo = losa(A, F, 0.9, 1.0, new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.55 }), 0.25);
  g.add(cuerpo);
  // Área activa: superficie un poco más áspera, con las cuatro esquinas marcadas
  const area = texturaDibujada('wacom-area', 864, 540, (c, w, h) => {
    c.fillStyle = '#26282c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8d939a';
    c.lineWidth = 6;
    const l = 40;
    for (const [x, y, sx, sy] of [[8, 8, 1, 1], [w - 8, 8, -1, 1], [8, h - 8, 1, -1], [w - 8, h - 8, -1, -1]] as const) {
      c.beginPath();
      c.moveTo(x, y + sy * l);
      c.lineTo(x, y);
      c.lineTo(x + sx * l, y);
      c.stroke();
    }
  });
  const activa = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 13.5), new THREE.MeshStandardMaterial({ map: area, roughness: 0.85 }));
  activa.rotation.x = -Math.PI / 2;
  activa.position.set(0, 0.91, 0.6);
  activa.receiveShadow = true;
  g.add(activa);
  // Nombre (solo texto) en el borde de arriba y el puerto USB-C en el canto de atrás
  const nombre = texturaDibujada('wacom-nombre', 512, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#9aa0a6';
    c.font = '600 40px "Segoe UI", Arial, sans-serif';
    c.textBaseline = 'middle';
    c.fillText('Wacom One', 4, h / 2);
  });
  const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.5), new THREE.MeshStandardMaterial({ map: nombre, transparent: true }));
  rotulo.rotation.x = -Math.PI / 2;
  rotulo.position.set(-A / 2 + 3.2, 0.905, -F / 2 + 1.3);
  g.add(rotulo);
  g.add(en(bloque(0.9, 0.3, 0.2, new THREE.MeshStandardMaterial({ color: 0x050506 }), 0.1), 13, 0.3, -F / 2 - 0.02));
  // Lápiz: cuerpo delgado, punta, botón lateral y extremo de otro color
  const lapiz = new THREE.Group();
  const cuerpoLapiz = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 13.5, 20), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4 }));
  lapiz.add(cuerpoLapiz);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5 }));
  punta.rotation.x = Math.PI;
  punta.position.y = -7.45;
  lapiz.add(punta);
  const extremo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0x8b8f95, metalness: 0.6, roughness: 0.35 }));
  extremo.position.y = 7.2;
  lapiz.add(extremo);
  const boton = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 0.25), new THREE.MeshStandardMaterial({ color: 0x15161a }));
  boton.position.set(0, -3, 0.42);
  lapiz.add(boton);
  for (const o of lapiz.children) o.castShadow = true;
  lapiz.rotation.z = Math.PI / 2;
  lapiz.rotation.y = 0.3;
  lapiz.position.set(0.5, 1.35, 6.5);
  g.add(lapiz);
  return g;
}

// --- UPS ----------------------------------------------------------------------------------------------------------

function ups(nombre: string): { grupo: THREE.Group; pantalla: THREE.Mesh } {
  const g = new THREE.Group();
  const { ancho: A, alto: H, fondo: F } = UPS3D;
  const { normal, rugosidad } = mapasGrano(1 / 20);
  const plastico = new THREE.MeshStandardMaterial({ color: 0x18191c, metalness: 0.05, roughness: 0.6, normalMap: normal, roughnessMap: rugosidad });
  plastico.normalScale.set(0.3, 0.3);
  const brillo = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  // Cuerpo y frente de piano negro, un poco más alto y ancho
  g.add(bloque(A - 0.4, H - 0.2, F - 1.4, plastico, 0.6));
  const frente = bloque(A, H, 1.6, brillo, 0.6);
  frente.position.z = F / 2 - 0.8;
  g.add(frente);
  // Rejillas de ventilación en los costados (ranuras horizontales)
  const ranura = new THREE.BoxGeometry(0.06, 0.32, 10);
  const ranuras = new THREE.InstancedMesh(ranura, new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 }), 24);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) {
    const lado = i < 12 ? -1 : 1;
    mm.makeTranslation(lado * (A / 2 - 0.18), 4 + (i % 12) * 0.9, -4);
    ranuras.setMatrixAt(i, mm);
  }
  g.add(ranuras);
  // Pantalla LCD (la textura la cambia mundo.ts: "EN LÍNEA" o rayas) con su marco, y el botón de encendido
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  pantalla.position.set(0, H - 6, F / 2 + 0.02);
  g.add(pantalla);
  g.add(en(bloque(10, 4.2, 0.08, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.3, metalness: 0.4 }), 0.3), 0, H - 8.1, F / 2 - 0.03));
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 32), new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.7, roughness: 0.3 }));
  boton.rotation.x = Math.PI / 2;
  boton.position.set(0, H - 11.5, F / 2 + 0.12);
  g.add(boton);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 8, 40), new THREE.MeshStandardMaterial({ color: 0x4cc26a, emissive: 0x153a1f, roughness: 0.4 }));
  anillo.position.set(0, H - 11.5, F / 2 + 0.05);
  g.add(anillo);
  const textoNombre = texturaDibujada(`ups-${nombre}`, 1024, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#c9ccd1';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '600 62px "Segoe UI", Arial, sans-serif';
    c.fillText(nombre, w / 2, h / 2);
  });
  const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshStandardMaterial({ map: textoNombre, transparent: true, roughness: 0.4 }));
  rotulo.position.set(0, 4, F / 2 + 0.02);
  g.add(rotulo);
  // Atrás: tomacorrientes (donde llega el cable de la torre) y ventilador
  const tomas = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.7 });
  for (const [dx, dy] of [[3, H - 4], [-3, H - 4], [3, H - 9], [-3, H - 9]] as const) {
    const t = bloque(3.6, 3.2, 0.3, tomas, 0.3);
    t.position.set(dx, dy - 1.6, -F / 2 - 0.1);
    g.add(t);
  }
  return { grupo: g, pantalla };
}

/** Escritorio (paso 12): mesa, monitor ProArt de 27", teclado y mouse, tableta y UPS. */
export function crearEscritorio(_m: Materiales, nombres: { monitor: string; ups: string }): EscritorioModelo {
  const g = new THREE.Group();
  // Mesa de madera con canto y patas metálicas
  const madera = texturaMadera();
  const tapa = bloque(190, 3, 84, new THREE.MeshStandardMaterial({ map: repetida(madera, 2.2, 3.4), roughness: 0.62, metalness: 0.0 }), 0.6);
  g.add(en(tapa, 0, -3, -4));
  const patas = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.7, roughness: 0.4 });
  for (const x of [-88, 88]) for (const z of [-40, 32]) g.add(en(bloque(4, 70, 4, patas, 0.3), x, -73, z));

  const mon = monitor(nombres.monitor);
  g.add(mon.grupo);
  const { x } = MONITOR;

  const tec = teclado();
  tec.position.set(x + 2, 0, 16);
  g.add(tec);
  const mou = mouse();
  mou.position.set(x + 34, 0.15, 18);
  g.add(mou);
  const tab = tableta();
  tab.position.set(x - 42, 0, 14);
  g.add(tab);

  const u = ups(nombres.ups);
  u.grupo.position.set(UPS3D.x, 0, UPS3D.z);
  g.add(u.grupo);

  return {
    grupo: g,
    pantalla: mon.pantalla,
    upsPantalla: u.pantalla,
    entradaMonitor: new THREE.Vector3(x + 9, MONITOR.centroY - 12, MONITOR.z - 1.4),
    salidaTableta: new THREE.Vector3(x - 42 + 13, 0.6, 8),
    tomaUps: new THREE.Vector3(UPS3D.x + 3, UPS3D.alto - 4, UPS3D.z - UPS3D.fondo / 2),
  };
}
