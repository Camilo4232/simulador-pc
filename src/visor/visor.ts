// Visor de una pieza, solo para desarrollo: muestra la pieza sola, con la misma luz del simulador, en cuatro vistas a la
// vez (o una sola, ampliada). Se abre con el servidor de Vite en /visor.html#gpu (o #freezer, #placa). Opciones en el "#":
//   solo=N      una sola vista (el número de la vista en la lista de la pieza, desde 0)
//   zoom=Z      acerca la cámara (1 = la pieza entera)
//   mira=x,y,z  punto al que mira la cámara, en cm desde el centro de la pieza
//   fondo=hex   color de fondo (por defecto 24272c)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { crearFrame4000D } from '../components/escena3d/chasis';
import { crearFreezer36 } from '../components/escena3d/freezer';
import { CHASIS3D } from '../components/escena3d/medidas';
import { crearPa278qgv } from '../components/escena3d/monitor';
import { crearCx650 } from '../components/escena3d/fuente';
import { crearGpu } from '../components/escena3d/gpu';
import { crearRyzen } from '../components/escena3d/cpu';
import { crearMateriales, type Materiales } from '../components/escena3d/modelos';
import { crearKlevv } from '../components/escena3d/memoria';
import { crearPlaca } from '../components/escena3d/placa';
import { crearNv3 } from '../components/escena3d/ssd';
import { crearVentilador120 } from '../components/escena3d/ventilador';
import { mouse, teclado } from '../components/escena3d/combo';
import { tableta } from '../components/escena3d/tableta';
import { crearUps } from '../components/escena3d/ups';

interface Vista {
  nombre: string;
  dir: THREE.Vector3;
  arriba: THREE.Vector3;
}
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ARRIBA = v(0, 1, 0);

/** Cada pieza con sus vistas: las cuatro primeras van en la cuadrícula; las demás, solo con solo=N. */
const PIEZAS: Record<string, { crear: (m: Materiales) => THREE.Object3D; vistas: Vista[] }> = {
  gpu: {
    crear: (m) => crearGpu(m),
    vistas: [
      { nombre: 'Frente (ventiladores)', dir: v(0.12, 0.08, 1), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.85, 0.5, 0.95), arriba: ARRIBA },
      { nombre: 'Atrás (placa trasera)', dir: v(-0.1, -0.12, -1), arriba: v(0, -1, 0) },
      // En el chasis: la tarjeta acostada, mirada desde el vidrio y un poco desde arriba (arriba del chasis = −z)
      { nombre: 'Como en el chasis', dir: v(0.3, 1, -0.28), arriba: v(0, 0, -1) },
      { nombre: 'Soporte (puertos)', dir: v(-1, 0.12, 0.3), arriba: ARRIBA },
    ],
  },
  freezer: {
    crear: () => crearFreezer36().grupo,
    vistas: [
      { nombre: 'Frente (ventilador)', dir: v(1, 0.08, 0.1), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.9, 0.45, 0.85), arriba: ARRIBA },
      { nombre: 'Lado (aletas)', dir: v(0.08, 0.1, 1), arriba: ARRIBA },
      { nombre: 'Desde abajo (base y heatpipes)', dir: v(0.75, -0.35, 0.7), arriba: ARRIBA },
      { nombre: 'Arriba (tapa)', dir: v(0.25, 1, 0.3), arriba: v(-1, 0, 0) },
      { nombre: 'Atrás (salida del aire)', dir: v(-1, 0.15, 0.25), arriba: ARRIBA },
    ],
  },
  placa: {
    crear: (m) => {
      // Como sale de la caja: sin los soportes del Freezer (en el simulador aparecen en su paso)
      const p = crearPlaca(m);
      p.soportesFreezer.visible = false;
      return p.grupo;
    },
    vistas: [
      // Desde arriba, con el panel trasero a la izquierda (como el plano del manual)
      { nombre: 'Arriba (como el plano)', dir: v(0, 1, 0.001), arriba: v(0, 0, -1) },
      { nombre: 'Tres cuartos', dir: v(0.55, 0.85, 0.8), arriba: ARRIBA },
      { nombre: 'Panel trasero (puertos)', dir: v(-1, 0.22, 0.18), arriba: ARRIBA },
      { nombre: 'Borde de abajo (SATA y cabezales)', dir: v(0.35, 0.5, 1), arriba: ARRIBA },
      { nombre: 'Borde derecho (24 pines y USB)', dir: v(1, 0.45, -0.1), arriba: ARRIBA },
    ],
  },
  memoria: {
    crear: () => crearKlevv(),
    vistas: [
      // La cara +x tiene la etiqueta; la −x, solo el disipador
      { nombre: 'Cara con la etiqueta', dir: v(1, 0.05, 0.02), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.8, 0.5, 0.6), arriba: ARRIBA },
      { nombre: 'Arriba (barra de luz)', dir: v(0.35, 1, 0.12), arriba: ARRIBA },
      { nombre: 'Cara sin etiqueta', dir: v(-1, 0.05, 0.02), arriba: ARRIBA },
      { nombre: 'Extremo (grosor y contactos)', dir: v(0.2, 0.15, 1), arriba: ARRIBA },
    ],
  },
  cpu: {
    crear: (m) => crearRyzen(m, 'AMD Ryzen 5 9600X'),
    vistas: [
      // Con el texto derecho (como la foto): la parte de arriba del texto mira a −x
      { nombre: 'Arriba (texto derecho)', dir: v(0.001, 1, 0), arriba: v(-1, 0, 0) },
      { nombre: 'Tres cuartos', dir: v(0.7, 0.75, 0.9), arriba: ARRIBA },
      { nombre: 'Como en la placa', dir: v(0, 1, 0.001), arriba: v(0, 0, -1) },
      { nombre: 'Abajo (contactos)', dir: v(0.15, -1, 0.2), arriba: v(0, 0, -1) },
      { nombre: 'Canto (grosor)', dir: v(1, 0.18, 0.35), arriba: ARRIBA },
    ],
  },
  ssd: {
    // Girado media vuelta, como lo pone mundo.ts: conector a la derecha y la llave M hacia quien mira
    crear: (m) => {
      const g = new THREE.Group();
      const s = crearNv3(m);
      s.rotation.y = Math.PI;
      g.add(s);
      return g;
    },
    vistas: [
      { nombre: 'Arriba (etiqueta)', dir: v(0, 1, 0.001), arriba: v(0, 0, -1) },
      { nombre: 'Tres cuartos', dir: v(0.5, 0.7, 0.9), arriba: ARRIBA },
      { nombre: 'Conector (llave M)', dir: v(1, 0.35, 0.25), arriba: ARRIBA },
      { nombre: 'Abajo', dir: v(0.1, -1, 0.15), arriba: v(0, 0, -1) },
      { nombre: 'Tornillo (media luna)', dir: v(-1, 0.5, 0.3), arriba: ARRIBA },
    ],
  },
  fuente: {
    // Como va en el chasis: ventilador abajo, el enchufe atrás (−x) y la calcomanía hacia el vidrio (+z)
    crear: (m) => crearCx650(m),
    vistas: [
      { nombre: 'Lado del vidrio (calcomanía)', dir: v(0.08, 0.12, 1), arriba: ARRIBA },
      { nombre: 'Tres cuartos desde atrás', dir: v(-0.85, 0.55, 0.75), arriba: ARRIBA },
      { nombre: 'Atrás (enchufe e interruptor)', dir: v(-1, 0.08, 0.06), arriba: ARRIBA },
      { nombre: 'Abajo (ventilador)', dir: v(0.12, -1, 0.15), arriba: v(-1, 0, 0) },
      { nombre: 'Arriba (etiqueta de datos)', dir: v(0, 1, 0.001), arriba: v(0, 0, -1) },
      { nombre: 'Adelante (salida de cables)', dir: v(1, 0.25, 0.35), arriba: ARRIBA },
    ],
  },
  monitor: {
    // La pantalla mira hacia +z; el origen está en el escritorio, bajo el centro de la pantalla
    crear: () => crearPa278qgv().grupo,
    vistas: [
      { nombre: 'Frente', dir: v(0, 0.08, 1), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.75, 0.22, 1), arriba: ARRIBA },
      { nombre: 'Atrás', dir: v(-0.2, 0.12, -1), arriba: ARRIBA },
      { nombre: 'De lado', dir: v(1, 0.06, 0.02), arriba: ARRIBA },
      { nombre: 'Atrás, desde abajo (puertos)', dir: v(0.25, -0.35, -1), arriba: ARRIBA },
      { nombre: 'Tres cuartos de atrás', dir: v(-0.8, 0.3, -0.8), arriba: ARRIBA },
    ],
  },
  chasis: {
    // Vacío y cerrado: el vidrio donde lo pone mundo.ts (z = W/2 + 0,25); frente en +x y el vidrio en +z
    crear: (m) => {
      const c = crearFrame4000D(m);
      c.vidrio.position.z = CHASIS3D.ancho / 2 + 0.25;
      return c.grupo;
    },
    vistas: [
      { nombre: 'Frente', dir: v(1, 0.12, 0.02), arriba: ARRIBA },
      { nombre: 'Tres cuartos (frente y vidrio)', dir: v(0.75, 0.35, 1), arriba: ARRIBA },
      { nombre: 'Atrás', dir: v(-1, 0.12, 0.02), arriba: ARRIBA },
      { nombre: 'Lado cerrado', dir: v(-0.05, 0.1, -1), arriba: ARRIBA },
      { nombre: 'Arriba', dir: v(0.2, 1, 0.25), arriba: v(-1, 0, 0) },
      { nombre: 'Lado del vidrio', dir: v(0.02, 0.1, 1), arriba: ARRIBA },
    ],
  },
};

Object.assign(PIEZAS, {
  perifericos: {
    crear: () => {
      const g = new THREE.Group();
      const t = teclado();
      const m = mouse();
      m.position.set(30, 0, 2);
      const w = tableta();
      w.position.set(-42, 0, 0);
      g.add(t, m, w);
      return g;
    },
    vistas: [
      { nombre: 'Arriba', dir: v(0, 1, 0.35), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.5, 0.6, 0.9), arriba: ARRIBA },
      { nombre: 'Frente', dir: v(0, 0.25, 1), arriba: ARRIBA },
      { nombre: 'Costado', dir: v(1, 0.3, 0.3), arriba: ARRIBA },
    ],
  },
  ups: {
    // El frente mira hacia +z; el cable de poder termina sobre la mesa, atrás
    crear: () => crearUps('Wattana ST-U-1200 Ultra').grupo,
    vistas: [
      { nombre: 'Frente', dir: v(0, 0.1, 1), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.75, 0.4, 1), arriba: ARRIBA },
      { nombre: 'Atrás', dir: v(0, 0.08, -1), arriba: ARRIBA },
      { nombre: 'Costado', dir: v(1, 0.15, 0.02), arriba: ARRIBA },
    ],
  },
  ventilador: {
    crear: () => crearVentilador120(),
    vistas: [
      { nombre: 'Toma de aire', dir: v(1, 0.1, 0.12), arriba: ARRIBA },
      { nombre: 'Tres cuartos', dir: v(0.8, 0.4, 0.8), arriba: ARRIBA },
      { nombre: 'Salida (brazos)', dir: v(-1, 0.1, 0.15), arriba: ARRIBA },
      { nombre: 'Canto', dir: v(0.1, 0.2, 1), arriba: ARRIBA },
    ],
  },
});

const opciones = new URLSearchParams(location.hash.slice(1).replace(/^[^&]*&?/, ''));
const id = location.hash.slice(1).split('&')[0] || 'gpu';
const solo = opciones.has('solo') ? Number(opciones.get('solo')) : null;
const zoom = Number(opciones.get('zoom') ?? 1);
const mira = (opciones.get('mira') ?? '0,0,0').split(',').map(Number);
const fondo = new THREE.Color(`#${opciones.get('fondo') ?? '24272c'}`);

const contenedor = document.getElementById('lienzo')!;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);
contenedor.appendChild(renderer.domElement);

// La misma luz que el mundo 3D del simulador (mundo.ts)
const escena = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.55;
pmrem.dispose();
const sol = new THREE.DirectionalLight(0xfff4e6, 2.4);
sol.position.set(22, 60, 28);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 140 });
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
escena.add(sol, new THREE.HemisphereLight(0xdfe8f2, 0x2a2d31, 0.55));
const relleno = new THREE.DirectionalLight(0xbcd3ff, 0.5);
relleno.position.set(-30, 25, -20);
escena.add(relleno);

const elegida = PIEZAS[id];
if (!elegida) throw new Error(`No hay pieza "${id}". Hay: ${Object.keys(PIEZAS).join(', ')}`);
const pieza = elegida.crear(crearMateriales());
const caja = new THREE.Box3().setFromObject(pieza);
const centro = caja.getCenter(new THREE.Vector3());
pieza.position.sub(centro);
escena.add(pieza);
const radio = caja.getBoundingSphere(new THREE.Sphere()).radius;
const objetivo = new THREE.Vector3(mira[0] ?? 0, mira[1] ?? 0, mira[2] ?? 0);

const vistas = solo === null ? elegida.vistas.slice(0, 4) : [elegida.vistas[solo]!];
const camaras = vistas.map((v) => {
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  const dist = (radio / Math.sin(THREE.MathUtils.degToRad(15))) * 1.02 / zoom;
  cam.position.copy(objetivo).addScaledVector(v.dir.clone().normalize(), dist);
  cam.up.copy(v.arriba);
  cam.lookAt(objetivo);
  return cam;
});
const rotulos = vistas.map((v) => {
  const d = document.createElement('div');
  d.className = 'rotulo';
  d.textContent = v.nombre;
  document.body.appendChild(d);
  return d;
});

function dibujar() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  const cols = vistas.length > 1 ? 2 : 1;
  const filas = Math.ceil(vistas.length / cols);
  const cw = w / cols;
  const ch = h / filas;
  camaras.forEach((cam, i) => {
    const x = (i % cols) * cw;
    const yArriba = Math.floor(i / cols) * ch;
    const y = h - yArriba - ch;
    renderer.setViewport(x, y, cw, ch);
    renderer.setScissor(x, y, cw, ch);
    renderer.setClearColor(fondo);
    cam.aspect = cw / ch;
    cam.updateProjectionMatrix();
    renderer.render(escena, cam);
    const r = rotulos[i]!;
    r.style.left = `${x + 8}px`;
    r.style.top = `${yArriba + 8}px`;
  });
}

dibujar();
requestAnimationFrame(() => {
  dibujar();
  (window as unknown as { __visorListo?: boolean }).__visorListo = true;
});
window.addEventListener('resize', dibujar);
