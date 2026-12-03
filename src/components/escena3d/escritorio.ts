// Escritorio del paso 12, hecho en código: mesa de madera, monitor ASUS ProArt PA278QGV (en detalle en monitor.ts),
// teclado y mouse Logitech MK540 (en detalle en combo.ts), tableta Wacom One M (en tableta.ts) y la UPS Wattana
// ST-U-1200 Ultra (en ups.ts). Sin logos: las marcas van solo como texto.
//
// Ejes del escritorio: x a lo ancho, y hacia arriba desde la superficie, z hacia quien mira (el monitor en −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { repetida, texturaMadera } from './acabados';
import { MONITOR, UPS3D } from './medidas';
import { mouse, teclado } from './combo';
import { crearPa278qgv } from './monitor';
import type { Materiales } from './modelos';
import { PUERTO_TABLETA, tableta } from './tableta';
import { crearUps } from './ups';

export interface EscritorioModelo {
  grupo: THREE.Group;
  /** Pantalla del monitor (negra mientras está apagado). */
  pantalla: THREE.Mesh;
  /** Luz verde de línea de la UPS (se prende con el equipo encendido). */
  upsLuz: THREE.Mesh;
  /** Puntos (en el mundo) de donde salen los cables: entrada DisplayPort del monitor, tableta y UPS. */
  entradaMonitor: THREE.Vector3;
  salidaTableta: THREE.Vector3;
  tomaUps: THREE.Vector3;
  /** Cada periférico por separado (la sección "PC armado" los resalta). */
  piezas: { monitor: THREE.Object3D; teclado: THREE.Object3D; mouse: THREE.Object3D; tableta: THREE.Object3D; ups: THREE.Object3D };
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

// La UPS Wattana ST-U-1200 Ultra está en detalle en ups.ts (medida en las fotos de producto).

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

  // La UPS, con su cable de poder colgando por el borde de atrás de la mesa
  const u = crearUps(nombres.ups, -4 - 84 / 2 - UPS3D.z);
  u.grupo.position.set(UPS3D.x, 0, UPS3D.z);
  g.add(u.grupo);

  return {
    grupo: g,
    pantalla: mon.pantalla,
    upsLuz: u.luz,
    entradaMonitor: mon.entrada.clone().add(new THREE.Vector3(x, 0, z)),
    // El cable de la tableta sale de la cola del enchufe USB-C (1,4 cm), en el canto de atrás
    salidaTableta: PUERTO_TABLETA.clone().add(tab.position).add(new THREE.Vector3(0, 0, -1.4)),
    // Cara de la toma con batería donde se enchufa la torre (atrás, arriba a la izquierda vista desde atrás)
    tomaUps: u.toma.clone().add(u.grupo.position),
    piezas: { monitor: mon.grupo, teclado: tec, mouse: mou, tableta: tab, ups: u.grupo },
  };
}
