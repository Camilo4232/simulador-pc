// Luz de estudio para el simulador y el visor de piezas. Sigue el esquema de PC Anatomy (MIT, ver
// AVISOS_DE_TERCEROS.md): el entorno de una sala para los reflejos, una luz principal cálida de adelante a la
// izquierda (la única con sombra), un contraluz frío desde atrás que marca los cantos contra el fondo oscuro, un
// rebote suave desde abajo y un cielo tenue. Los valores son los suyos, con las distancias en centímetros.
// A diferencia de PC Anatomy, aquí la cámara da la vuelta entera (la parte de atrás de la torre, de la UPS y del
// monitor son pasos del armado), así que las luces giran con ella alrededor del eje vertical: lo que se mira siempre
// tiene la luz principal adelante a la izquierda y el contraluz detrás. La altura de las luces no cambia.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface LucesEstudio {
  /** Luz principal, con sombra. */
  clave: THREE.DirectionalLight;
  contraluz: THREE.DirectionalLight;
  rebote: THREE.DirectionalLight;
  cielo: THREE.HemisphereLight;
  /** Centro y radio (cm) de lo que se ilumina, y giro (radianes) alrededor del eje vertical. */
  centro: THREE.Vector3;
  radio: number;
  giro: number;
}

/**
 * Direcciones (desde el objeto hacia la luz) de PC Anatomy, para su cámara, que mira desde (9, 11, 14): la principal
 * queda unos 60° a la izquierda de la cámara (las sombras caen a un lado y se ven) y el contraluz casi detrás. La
 * principal va más alta que en PC Anatomy (47° en vez de 36°): sombras más cortas, debajo de cada cosa, que la
 * asientan en la mesa desde cualquier lado.
 */
const DIRECCION = {
  clave: new THREE.Vector3(-5, 11, 9).normalize(),
  contraluz: new THREE.Vector3(-6, 3.5, -5).normalize(),
  rebote: new THREE.Vector3(7, -4, 8).normalize(),
};
const GIRO_REFERENCIA = Math.atan2(9, 14);
const EJE_Y = new THREE.Vector3(0, 1, 0);

/** Configura el renderer (tono, color y sombras) y pone el entorno y las luces de estudio en la escena. */
export function luzDeEstudio(escena: THREE.Scene, renderer: THREE.WebGLRenderer): LucesEstudio {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  // PCF con radio: three.js quitó PCFSoftShadowMap y ahora el radio de la sombra la suaviza
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  escena.environment = pmrem.fromScene(sala, 0.04).texture;
  sala.dispose();
  pmrem.dispose();
  escena.environmentIntensity = 0.7;

  const cielo = new THREE.HemisphereLight(0xccd9e2, 0x23211f, 0.3);
  const clave = new THREE.DirectionalLight(0xfff2e2, 2.4);
  clave.castShadow = true;
  clave.shadow.mapSize.set(2048, 2048);
  clave.shadow.bias = -0.0003;
  clave.shadow.normalBias = 0.03;
  clave.shadow.radius = 3;
  const contraluz = new THREE.DirectionalLight(0xb6d0e0, 1.6);
  const rebote = new THREE.DirectionalLight(0xa2bdcf, 0.55);
  escena.add(cielo, clave, clave.target, contraluz, contraluz.target, rebote, rebote.target);
  const luces: LucesEstudio = { clave, contraluz, rebote, cielo, centro: new THREE.Vector3(), radio: 60, giro: 0 };
  ubicar(luces);
  return luces;
}

/**
 * Centra las luces en `centro` y ajusta la sombra de la principal a un cuadro de `radio` centímetros alrededor
 * (la mesa, el chasis o el escritorio).
 */
export function centrarLuces(luces: LucesEstudio, centro: THREE.Vector3, radio: number) {
  luces.centro.copy(centro);
  luces.radio = radio;
  ubicar(luces);
}

/** Gira las luces con la cámara: `giro` es el ángulo de la cámara alrededor del eje vertical (0 mirando hacia −z). */
export function girarLuces(luces: LucesEstudio, giro: number) {
  if (Math.abs(giro - luces.giro) < 0.002) return;
  luces.giro = giro;
  ubicar(luces);
}

/** Ángulo de una cámara alrededor del eje vertical, visto desde `centro` (0 si mira desde +z). */
export function giroDeCamara(camara: THREE.Camera, centro: THREE.Vector3): number {
  return Math.atan2(camara.position.x - centro.x, camara.position.z - centro.z);
}

function ubicar(luces: LucesEstudio) {
  const distancia = luces.radio * 2.2;
  for (const [luz, dir] of [[luces.clave, DIRECCION.clave], [luces.contraluz, DIRECCION.contraluz], [luces.rebote, DIRECCION.rebote]] as const) {
    luz.position.copy(dir).applyAxisAngle(EJE_Y, luces.giro - GIRO_REFERENCIA).multiplyScalar(distancia).add(luces.centro);
    luz.target.position.copy(luces.centro);
    luz.target.updateMatrixWorld();
  }
  const sc = luces.clave.shadow.camera;
  sc.left = -luces.radio;
  sc.right = luces.radio;
  sc.top = luces.radio;
  sc.bottom = -luces.radio;
  sc.near = distancia - luces.radio * 1.6;
  sc.far = distancia + luces.radio * 1.6;
  sc.updateProjectionMatrix();
}
