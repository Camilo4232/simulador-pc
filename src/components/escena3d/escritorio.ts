// Escritorio del paso 12, hecho en código: mesa de madera, monitor ASUS ProArt PA278QGV (en detalle en monitor.ts),
// teclado y mouse Logitech MK540 (en detalle en combo.ts), tableta Wacom One M y la UPS. Lo que el documento no trae
// (forma de la UPS) es esquema. Sin logos: las marcas van solo como texto.
//
// Ejes del escritorio: x a lo ancho, y hacia arriba desde la superficie, z hacia quien mira (el monitor en −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano, repetida, texturaDibujada, texturaMadera } from './acabados';
import { MONITOR, UPS3D } from './medidas';
import { mouse, teclado } from './combo';
import { crearPa278qgv } from './monitor';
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

// El monitor ProArt PA278QGV está en detalle en monitor.ts (medido en las fotos de ASUS).

// El teclado y el mouse Logitech MK540 están en detalle en combo.ts (medidos en las fotos de Logitech).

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

  // Monitor (monitor.ts): su origen va en el escritorio, bajo el centro de la pantalla
  const { x, z } = MONITOR;
  const mon = crearPa278qgv();
  mon.grupo.position.set(x, 0, z);
  g.add(mon.grupo);

  const tec = teclado();
  tec.position.set(x + 2, 0, 16);
  g.add(tec);
  const mou = mouse();
  mou.position.set(x + 34, 0, 18);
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
    entradaMonitor: mon.entrada.clone().add(new THREE.Vector3(x, 0, z)),
    salidaTableta: new THREE.Vector3(x - 42 + 13, 0.6, 8),
    tomaUps: new THREE.Vector3(UPS3D.x + 3, UPS3D.alto - 4, UPS3D.z - UPS3D.fondo / 2),
  };
}
