// Escritorio del paso 12, hecho en código: mesa de madera, monitor ASUS ProArt PA278QGV (en detalle en monitor.ts),
// teclado y mouse Logitech MK540 (en detalle en combo.ts), tableta Wacom One M (en tableta.ts) y la UPS. Lo que el
// documento no trae (forma de la UPS) es esquema. Sin logos: las marcas van solo como texto.
//
// Ejes del escritorio: x a lo ancho, y hacia arriba desde la superficie, z hacia quien mira (el monitor en −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mapasGrano, repetida, texturaDibujada, texturaMadera } from './acabados';
import { MONITOR, UPS3D } from './medidas';
import { mouse, teclado } from './combo';
import { crearPa278qgv } from './monitor';
import type { Materiales } from './modelos';
import { PUERTO_TABLETA, tableta } from './tableta';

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

// El monitor ProArt PA278QGV está en detalle en monitor.ts (medido en las fotos de ASUS).

// El teclado y el mouse Logitech MK540 están en detalle en combo.ts (medidos en las fotos de Logitech).

// La tableta Wacom One M está en detalle en tableta.ts (medidas de Wacom y su foto oficial).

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
  // La tableta entre la UPS (que llega hasta x = −54,5) y el teclado, sin tocar ninguno
  const tab = tableta();
  tab.position.set(x - 36.5, 0, 15);
  g.add(tab);

  const u = ups(nombres.ups);
  u.grupo.position.set(UPS3D.x, 0, UPS3D.z);
  g.add(u.grupo);

  return {
    grupo: g,
    pantalla: mon.pantalla,
    upsPantalla: u.pantalla,
    entradaMonitor: mon.entrada.clone().add(new THREE.Vector3(x, 0, z)),
    // El cable de la tableta sale de la cola del enchufe USB-C (1,4 cm), en el canto de atrás
    salidaTableta: PUERTO_TABLETA.clone().add(tab.position).add(new THREE.Vector3(0, 0, -1.4)),
    tomaUps: new THREE.Vector3(UPS3D.x + 3, UPS3D.alto - 4, UPS3D.z - UPS3D.fondo / 2),
  };
}
