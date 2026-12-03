// Mundo 3D de la mesa de trabajo: renderizador, cámara, luces, zonas clicables y piezas que se mueven según el
// estado del armado (el mismo reductor que usa el dibujo 2D). Código imperativo de three.js; React solo lo monta.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { componente } from '../../data/componentes';
import { MODULOS_RAM, RANURAS_M2, type ArmadoEstado } from '../../logic/armado';
import { CHASIS, ESCRITORIO, MESA, MESA_INICIO } from '../escenas/zonas';
import {
  ALTURA_PLACA, BANDEJA_Z, CAJA, CHASIS3D, CONECTORES, DIMM, DISIPADOR_M2, DISIPADOR_M2_FUERA, ENFOQUE_DEL_PASO, ENFOQUES, FONDO_ESCRITORIO,
  BASE_MONITOR, FUENTE, GPU, M2, MONITOR, PALANCA, PANTALLA_PX, PASACABLES_Y, PCIE, PLACA_CM, PLACA_EN_CHASIS, RANURAS_DIMM, SOCKET, TAPETE, TORRE_ESCRITORIO,
  ZONAS_3D,
} from './medidas';
import { centrarLuces, girarLuces, giroDeCamara, luzDeEstudio, type LucesEstudio } from './iluminacion';
import { Oclusion } from './oclusion';
import {
  crearBolsa, crearBrazo, crearCaja, crearChasis, crearCpu, crearDisipadorTorre, crearEscritorio, crearFuente,
  crearMateriales, crearModuloRam, crearSsd, crearTapete, geometriaCable, geometriaTubo, type ChasisModelo,
  type EscritorioModelo, type Materiales,
} from './modelos';
import { crearFreezer36 } from './freezer';
import { crearCx650 } from './fuente';
import { crearGpu } from './gpu';
import { crearPlaca, type PlacaModelo } from './placa';
import { mapaTrenzado } from './acabados';

/** Escenas que tienen vista 3D (todas las del armado). */
export type Escena3DId = 'mesa' | 'chasis' | 'escritorio' | 'encendido';

export interface Vista3D {
  e: ArmadoEstado;
  escena: Escena3DId;
  activas: string[];
  destacadas: string[];
  hayAlgoElegido: boolean;
  /** Sección "PC armado": el equipo completo, sin zonas; se señalan piezas en lugar de zonas. */
  explorar?: boolean;
}

/** Piezas que se pueden señalar en la sección "PC armado" (ids del catálogo). */
export type PiezaArmada = 'case' | 'board' | 'cpu' | 'cooler' | 'ram' | 'ssd' | 'gpu' | 'psu' | 'monitor' | 'combo' | 'tablet' | 'ups';

/**
 * Desde dónde se mira cada pieza. Las de la torre van en el sistema de la torre (+z = lado de vidrio, +x = frente) y
 * se giran con ella; se miran en diagonal por el frente y el vidrio, porque entre el vidrio y el monitor no cabe la cámara; las del escritorio, en el mundo.
 */
const VISTA_PIEZA: Record<PiezaArmada, { desde: [number, number, number]; enTorre: boolean; minimo: number }> = {
  case: { desde: [1, 0.38, 0.9], enTorre: true, minimo: 100 },
  board: { desde: [0.75, 0.3, 0.9], enTorre: true, minimo: 68 },
  cpu: { desde: [0.8, 0.4, 0.8], enTorre: true, minimo: 40 },
  cooler: { desde: [0.85, 0.4, 0.8], enTorre: true, minimo: 46 },
  ram: { desde: [0.85, 0.35, 0.8], enTorre: true, minimo: 42 },
  ssd: { desde: [0.8, 0.45, 0.8], enTorre: true, minimo: 48 },
  gpu: { desde: [0.9, 0.3, 0.8], enTorre: true, minimo: 62 },
  psu: { desde: [0.95, 0.3, 0.75], enTorre: true, minimo: 56 },
  monitor: { desde: [0.15, 0.3, 1], enTorre: false, minimo: 90 },
  combo: { desde: [0.15, 0.95, 0.75], enTorre: false, minimo: 62 },
  tablet: { desde: [-0.25, 0.95, 0.7], enTorre: false, minimo: 50 },
  ups: { desde: [0.45, 0.4, 1], enTorre: false, minimo: 58 },
};
const AMBAR = new THREE.Color(0xffc23d);

interface Zona3D {
  id: string;
  golpe: THREE.Mesh;
  borde: THREE.LineSegments;
  relleno: THREE.Mesh;
}

interface Animado {
  obj: THREE.Object3D;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  /** Flota en la mano (se balancea). */
  flota: boolean;
}

const ETIQUETAS: Record<string, string> = {
  ...Object.fromEntries([...MESA_INICIO, ...MESA, ...CHASIS, ...ESCRITORIO].map((z) => [z.id, z.etiqueta])),
  encender: 'Botón de encendido',
};
/** La placa parada en el chasis: x igual, z de la placa → −y del mundo, y de la placa → +z. */
const GIRO_CHASIS = new THREE.Euler(Math.PI / 2, 0, 0);
const MATRIZ_PLACA_CHASIS = new THREE.Matrix4().compose(
  new THREE.Vector3(PLACA_EN_CHASIS.x, PLACA_EN_CHASIS.y, PLACA_EN_CHASIS.z), new THREE.Quaternion().setFromEuler(GIRO_CHASIS), new THREE.Vector3(1, 1, 1));
const enChasis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(MATRIZ_PLACA_CHASIS);
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const VERDE = new THREE.Color(0x4cc26a);
const BLANCO = new THREE.Color(0xffffff);
const rad = (g: number) => (g * Math.PI) / 180;

/** Para un cable ordenado: agrega puntos junto a cada esquina, así la curva sigue las rectas y dobla corto. */
function conEsquinas(ps: THREE.Vector3[], r = 1.2): THREE.Vector3[] {
  const out = [ps[0]!];
  for (let i = 1; i < ps.length - 1; i++) {
    const [a, b, c] = [ps[i - 1]!, ps[i]!, ps[i + 1]!];
    out.push(b.clone().add(a.clone().sub(b).setLength(Math.min(r, a.distanceTo(b) / 2))));
    out.push(b.clone().add(c.clone().sub(b).setLength(Math.min(r, c.distanceTo(b) / 2))));
  }
  out.push(ps[ps.length - 1]!);
  return out;
}

function lineas(referencia: string): string[] {
  const [marca, ...resto] = referencia.split(' ');
  return [marca ?? '', resto.join(' ')];
}

export class Mundo {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly escena = new THREE.Scene();
  private readonly camara = new THREE.PerspectiveCamera(34, 1, 0.5, 600);
  private readonly controles: OrbitControls;
  private readonly rayo = new THREE.Raycaster();
  private readonly reloj = new THREE.Timer();
  private readonly zonas = new Map<string, Zona3D>();
  private readonly animados = new Map<THREE.Object3D, Animado>();
  private readonly etiquetasDiv = new Map<string, HTMLDivElement>();
  private readonly placaRaiz = new THREE.Group();
  private readonly placa: PlacaModelo;
  private readonly cpu: Record<string, THREE.Group>;
  private readonly ram: Record<string, THREE.Group>;
  private readonly ssd: THREE.Group;
  private readonly disipadores: Record<string, { grupo: THREE.Group; ventilador: THREE.Vector3 }>;
  private readonly cable: THREE.Mesh;
  private readonly m: Materiales;
  private readonly grupoMesa = new THREE.Group();
  private readonly grupoChasis = new THREE.Group();
  private readonly chasis: ChasisModelo;
  private readonly fuentes: Record<string, THREE.Group>;
  private readonly gpu = new THREE.Group();
  private readonly cablesChasis = new THREE.Group();
  private claveCables = '';
  private brazo: THREE.Group | null = null;
  private claveBrazo = '';
  private readonly torre = new THREE.Group();
  private readonly tapete: THREE.Mesh;
  private readonly grupoEscritorio = new THREE.Group();
  private readonly escritorio: EscritorioModelo;
  private readonly cablesEscritorio = new THREE.Group();
  private claveEscritorio = '';
  private readonly css: CSS3DRenderer;
  private readonly pantallaCss: CSS3DObject;
  /** Elemento HTML que se ve dentro del monitor 3D (la BIOS); React lo llena con un portal. */
  readonly pantallaDom: HTMLDivElement;
  private readonly rotores: THREE.Object3D[] = [];
  private readonly lucesRam: THREE.MeshStandardMaterial[] = [];
  private encendido = false;
  /** "Ver a través": la cara de la torre que mira hacia la cámara se vuelve transparente. */
  private rayosX = true;
  private escenaActual: Escena3DId | null = null;
  private readonly luces: LucesEstudio;
  private readonly oclusion: Oclusion;
  /** Al cambiar de escena las piezas saltan a su lugar en vez de cruzar la pantalla. */
  private saltar = false;
  private vista: Vista3D | null = null;
  private pasoEnfocado = '';
  private sobre: string | null = null;
  private transicion: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; inicio: number; dur: number } | null = null;
  private cuadro = 0;
  private abajo: { x: number; y: number } | null = null;
  // Sección "PC armado"
  private alPieza: ((id: PiezaArmada | null) => void) | null = null;
  private readonly marca = new THREE.Group();
  private readonly marcaCajas: { relleno: THREE.Mesh; borde: THREE.LineSegments }[] = [];
  private cajaMarca: THREE.Box3 | null = null;
  private etiquetaPieza: HTMLDivElement | null = null;
  private ocultas: THREE.Object3D[] = [];
  private readonly observador: ResizeObserver;

  constructor(
    private readonly contenedor: HTMLElement,
    private readonly capaEtiquetas: HTMLElement,
    private readonly alClic: (zona: string) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    contenedor.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Mesa de trabajo en 3D');
    // Luz de estudio (iluminacion.ts): entorno, luz principal con sombra, contraluz y rebote
    this.luces = luzDeEstudio(this.escena, this.renderer);
    this.oclusion = new Oclusion(this.renderer, this.escena, this.camara);

    const m = crearMateriales();
    this.m = m;
    this.grupoMesa.add(crearCaja(componente('board').referencia), crearBolsa());
    this.chasis = crearChasis(m);
    this.fuentes = {
      psu: crearCx650(m),
      'test-psu-450': crearFuente(m, componente('test-psu-450').referencia, 14),
    };
    // Luz dentro del chasis (por el lado abierto), para que el interior oscuro no quede negro
    const interior = new THREE.PointLight(0xfff1e0, 900, 0, 2);
    interior.position.set(-2, CHASIS3D.alto * 0.62, CHASIS3D.ancho / 2 + 10);
    this.grupoChasis.add(this.chasis.grupo, ...Object.values(this.fuentes), this.cablesChasis, interior);
    for (const f of Object.values(this.fuentes)) f.visible = false;
    this.tapete = crearTapete();
    this.escritorio = crearEscritorio(m, { monitor: componente('monitor').referencia, ups: componente('ups').referencia });
    this.grupoEscritorio.add(this.escritorio.grupo, this.cablesEscritorio);
    // La torre (chasis + placa) se mueve entera al escritorio
    this.torre.add(this.grupoChasis);
    this.escena.add(this.tapete, this.grupoMesa, this.torre, this.grupoEscritorio, this.marca);
    this.placa = crearPlaca(m);
    this.placaRaiz.add(this.placa.grupo);
    this.torre.add(this.placaRaiz);
    this.gpu.add(crearGpu(m));
    // Un tornillo por slot, sobre la pestaña del soporte
    const tornillos = new THREE.Group();
    tornillos.name = 'tornillos';
    const tornillo = new THREE.CylinderGeometry(0.28, 0.28, 0.3, 12);
    for (const z of [0.75, 2.75]) {
      const t = new THREE.Mesh(tornillo, m.metal);
      t.position.set(GPU.x0 - 0.3, GPU.soporte + 0.15, z);
      tornillos.add(t);
    }
    this.gpu.add(tornillos);
    this.gpu.visible = false;
    this.placaRaiz.add(this.gpu);

    this.cpu = {
      cpu: crearCpu(m, false, lineas(componente('cpu').referencia)),
      'test-cpu-intel': crearCpu(m, true, lineas(componente('test-cpu-intel').referencia)),
    };
    this.ram = Object.fromEntries(Object.keys(MODULOS_RAM).map((id) => [id, crearModuloRam(m, id.startsWith('test-'))]));
    this.ssd = crearSsd(m);
    this.disipadores = {
      cooler: crearFreezer36(),
      'test-cooler-alto': crearDisipadorTorre(m, (componente('test-cooler-alto').tecnico.alturaMm ?? 175) / 10, false),
    };
    for (const o of [...Object.values(this.cpu), ...Object.values(this.ram), this.ssd, ...Object.values(this.disipadores).map((d) => d.grupo)]) {
      o.visible = false;
      this.placaRaiz.add(o);
    }
    this.cable = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 }));
    this.cable.castShadow = true;
    this.placaRaiz.add(this.cable);

    // Lo que se anima al encender: ventiladores y barras de luz de la memoria
    this.torre.traverse((o) => {
      if (o.name === 'rotor') this.rotores.push(o);
    });
    for (const g of Object.values(this.ram)) {
      const luz = g.getObjectByName('luz') as THREE.Mesh | undefined;
      if (luz) {
        luz.material = (luz.material as THREE.MeshStandardMaterial).clone();
        this.lucesRam.push(luz.material as THREE.MeshStandardMaterial);
      }
    }

    // Pantalla HTML dentro del monitor (CSS3D): la BIOS real, con sus botones
    this.css = new CSS3DRenderer();
    this.css.domElement.className = 'escena-3d-css';
    contenedor.appendChild(this.css.domElement);
    this.pantallaDom = document.createElement('div');
    this.pantallaDom.className = 'pantalla-3d';
    this.pantallaDom.style.width = `${PANTALLA_PX.ancho}px`;
    this.pantallaDom.style.height = `${PANTALLA_PX.alto}px`;
    this.pantallaCss = new CSS3DObject(this.pantallaDom);
    this.pantallaCss.scale.setScalar(MONITOR.ancho / PANTALLA_PX.ancho);
    this.pantallaCss.position.set(MONITOR.x, MONITOR.centroY, MONITOR.z + 1.3);
    this.pantallaCss.visible = false;
    this.grupoEscritorio.add(this.pantallaCss);

    this.crearZonas();

    this.controles = new OrbitControls(this.camara, this.renderer.domElement);
    this.controles.enableDamping = true;
    this.controles.dampingFactor = 0.08;
    this.controles.minDistance = 8;
    this.controles.maxDistance = 200;
    this.controles.maxPolarAngle = rad(84);
    this.controles.addEventListener('start', () => {
      this.transicion = null;
    });
    this.camara.position.set(4, 54, 52);
    this.controles.target.set(0, 3, 0);

    const lienzo = this.renderer.domElement;
    lienzo.addEventListener('pointerdown', this.alBajar);
    lienzo.addEventListener('pointerup', this.alSubir);
    lienzo.addEventListener('pointermove', this.alMover);
    lienzo.addEventListener('pointerleave', () => this.marcarSobre(null));

    this.observador = new ResizeObserver(() => this.ajustarTamano());
    this.observador.observe(contenedor);
    this.ajustarTamano();
    this.cuadro = requestAnimationFrame(this.dibujar);
  }

  private crearZonas() {
    const invisible = new THREE.MeshBasicMaterial({ visible: false });
    for (const [id, z] of Object.entries(ZONAS_3D)) {
      const geo = new THREE.BoxGeometry(...z.tam);
      const golpe = new THREE.Mesh(geo, invisible);
      golpe.userData.zona = id;
      const borde = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false }));
      const relleno = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0.2, depthWrite: false }));
      borde.renderOrder = 10;
      relleno.renderOrder = 9;
      const grupo = new THREE.Group();
      grupo.position.set(...z.centro);
      grupo.add(golpe, borde, relleno);
      borde.visible = relleno.visible = false;
      if (id === 'palanca') continue;
      ({ placa: this.placaRaiz, mesa: this.grupoMesa, chasis: this.grupoChasis, gpu: this.gpu, escritorio: this.grupoEscritorio })[z.padre].add(grupo);
      this.zonas.set(id, { id, golpe, borde, relleno });
    }
    // La palanca: su zona gira con ella
    const geo = new THREE.BoxGeometry(1.1, 1.1, PALANCA.largo + 0.6);
    const golpe = new THREE.Mesh(geo, invisible);
    golpe.userData.zona = 'palanca';
    const borde = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }));
    const relleno = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0.2, depthWrite: false }));
    borde.renderOrder = 10;
    relleno.renderOrder = 9;
    const grupo = new THREE.Group();
    grupo.position.set(0.2, 0, -PALANCA.largo / 2);
    grupo.add(golpe, borde, relleno);
    borde.visible = relleno.visible = false;
    this.placa.palanca.add(grupo);
    this.zonas.set('palanca', { id: 'palanca', golpe, borde, relleno });
  }

  // --- Estado → escena ------------------------------------------------------------------------------------

  actualizar(v: Vista3D) {
    const anterior = this.vista;
    this.vista = v;
    const { e } = v;
    const sel = e.seleccion;
    const enMano = (id: string) => sel === id;
    const libre = e.modo === 'libre';
    const enMesa = v.escena === 'mesa';
    const enEscritorio = v.escena === 'escritorio' || v.escena === 'encendido';
    this.saltar = this.escenaActual !== v.escena;
    if (this.saltar) {
      // La sombra de la luz principal cubre la escena que se ve: la mesa, el chasis o el escritorio entero. La
      // oclusión alcanza menos en la placa (ranuras y componentes) que en el escritorio.
      if (enMesa) centrarLuces(this.luces, v3(0, 4, 0), TAPETE.ancho / 2 + 4);
      else if (enEscritorio) centrarLuces(this.luces, v3(0, 18, -8), 100);
      else centrarLuces(this.luces, v3(0, CHASIS3D.alto / 2, 0), 46);
      this.oclusion.radio(enMesa ? 1.5 : enEscritorio ? 4 : 2.5);
    }
    this.escenaActual = v.escena;
    this.grupoMesa.visible = enMesa;
    this.grupoChasis.visible = !enMesa;
    this.grupoEscritorio.visible = enEscritorio;
    this.tapete.visible = !enEscritorio;
    // La torre: en su lugar en la mesa y en el chasis; en el escritorio, a la derecha, con la parte trasera a la vista
    if (enEscritorio) {
      this.torre.position.set(TORRE_ESCRITORIO.x, 0, TORRE_ESCRITORIO.z);
      this.torre.rotation.set(0, TORRE_ESCRITORIO.giro, 0);
    } else {
      this.torre.position.set(0, 0, 0);
      this.torre.rotation.set(0, 0, 0);
    }
    this.encendido = !!e.flags.encendido;

    // Placa. En la mesa: sobre la caja (también si ya pasó al chasis) o en la mano. En el chasis: sobre los
    // separadores (en el modo libre ya está montada) o en la mano, frente al lado abierto.
    if (enMesa) {
      const puesta = e.piezas.caja === 'board' || e.piezas['chasis-placa'] === 'board';
      this.placaRaiz.visible = puesta || enMano('board');
      const alto = v3(CAJA.x, ALTURA_PLACA + 12, CAJA.z);
      this.mover(this.placaRaiz, puesta ? v3(CAJA.x, ALTURA_PLACA, CAJA.z) : alto,
        new THREE.Euler(puesta ? 0 : -0.12, 0, puesta ? 0 : 0.06), !puesta, alto);
    } else {
      const montada = libre || e.piezas['chasis-placa'] === 'board';
      this.placaRaiz.visible = montada || enMano('board');
      const mano = v3(PLACA_EN_CHASIS.x, PLACA_EN_CHASIS.y, PLACA_EN_CHASIS.z + 16);
      this.mover(this.placaRaiz, montada ? v3(PLACA_EN_CHASIS.x, PLACA_EN_CHASIS.y, PLACA_EN_CHASIS.z) : mano, GIRO_CHASIS, !montada, mano);
    }
    const placaPuesta = this.placaRaiz.visible && !enMano('board');

    // Socket: palanca y placa de carga
    this.placa.palanca.userData.angulo = e.palancaArriba ? 1.75 : 0;
    this.placa.placaCarga.userData.angulo = e.palancaArriba ? -1.95 : 0;

    // Procesador
    for (const [id, g] of Object.entries(this.cpu)) {
      const puesto = e.piezas.socket === id;
      // En el paso 2 del modo guiado la CPU espera sobre el socket: así se ve hacia dónde apunta el triángulo al rotarla
      const esperando = id === 'cpu' && e.modo === 'guiado' && e.paso === 2 && placaPuesta && !e.piezas.socket;
      const mano = (enMano(id) || esperando) && !puesto;
      g.visible = puesto || mano;
      const giro = -rad(puesto ? 0 : e.cpuRotacion);
      const alto = new THREE.Vector3(SOCKET.x, 5.5, SOCKET.z);
      this.mover(g, puesto ? new THREE.Vector3(SOCKET.x, 0.29, SOCKET.z) : alto, new THREE.Euler(0, giro, 0), mano, alto);
      const pasta = g.getObjectByName('pasta');
      if (pasta) pasta.visible = puesto && !!e.flags.pasta;
    }

    // Memorias: en su ranura o en la mano
    for (const [id, g] of Object.entries(this.ram)) {
      const ranura = RANURAS_DIMM.find((r) => e.piezas[r] === id);
      const mano = enMano(id) && !ranura;
      g.visible = !!ranura || mano;
      const i = ranura ? RANURAS_DIMM.indexOf(ranura) : 1;
      const alto = new THREE.Vector3(DIMM.xs[1]! + 1.2 + (id.endsWith('2') ? 1.4 : 0), 8, DIMM.zCentro);
      this.mover(g, ranura ? new THREE.Vector3(DIMM.xs[i]!, 0.35, DIMM.zCentro) : alto, new THREE.Euler(0, 0, ranura ? 0 : 0.18), mano, alto);
    }
    RANURAS_DIMM.forEach((r) => {
      const ocupada = !!e.piezas[r];
      for (const p of this.placa.pestillos[r]!) p.userData.angulo = ocupada ? 0 : 0.55 * (p.userData.lado as number);
    });

    // SSD: en ángulo hasta fijarlo. Los conectores M.2 están a la derecha: el SSD (conector en su x = 0) se da
    // vuelta y se extiende hacia −x, hasta el separador del tornillo
    const ranuraSsd = RANURAS_M2.find((r) => e.piezas[r]);
    const fijado = !!e.flags['m2-fijar'];
    const manoSsd = enMano('ssd') && !ranuraSsd;
    this.ssd.visible = !!ranuraSsd || manoSsd;
    const xSsd = (r: string) => M2.conector[r]! + 0.35;
    const altoSsd = new THREE.Vector3(xSsd('M2_1'), 5, M2.zs.M2_1!);
    this.mover(this.ssd, ranuraSsd ? new THREE.Vector3(xSsd(ranuraSsd), fijado ? 0.26 : 0.3, M2.zs[ranuraSsd]!) : altoSsd,
      new THREE.Euler(0, Math.PI, ranuraSsd ? (fijado ? 0 : 0.3) : 0.2), manoSsd, altoSsd);

    // Disipador de la M.2_1: puesto (a la misma altura, con o sin SSD debajo), o boca arriba sobre el tapete mientras
    // se instala el SSD. Boca arriba se apoya en los tornillos, que sobresalen 0,12 cm de la tapa.
    const fuera = !!e.flags['m2-disipador-fuera'] && !fijado;
    this.mover(this.placa.disipadorM2,
      fuera ? new THREE.Vector3(DISIPADOR_M2_FUERA.x - CAJA.x, -ALTURA_PLACA + DISIPADOR_M2.alto + 0.12, DISIPADOR_M2_FUERA.z - CAJA.z)
        : new THREE.Vector3(DISIPADOR_M2.x, 0, DISIPADOR_M2.z),
      new THREE.Euler(0, 0, fuera ? Math.PI : 0), false);
    const film = this.placa.disipadorM2.getObjectByName('film');
    if (film) film.visible = !e.flags['m2-plastico'];

    // Soportes y disipador de torre
    this.placa.soportesPlastico.visible = !e.flags['soportes-plastico'];
    this.placa.soportesFreezer.visible = !!e.flags['soportes-freezer'];
    for (const [id, d] of Object.entries(this.disipadores)) {
      const puesto = e.piezas.disipador === id;
      const mano = enMano(id) && !puesto;
      d.grupo.visible = puesto || mano;
      const alto = new THREE.Vector3(SOCKET.x, 9, SOCKET.z);
      this.mover(d.grupo, puesto ? new THREE.Vector3(SOCKET.x, 0.78, SOCKET.z) : alto, new THREE.Euler(0, 0, 0), mano, alto);
    }

    // Cable del ventilador del disipador
    const destino = e.cables['cable-cooler-fan'];
    const dis = e.piezas.disipador ? this.disipadores[e.piezas.disipador] : undefined;
    const conector = destino ? this.placa.conectores[destino] : undefined;
    this.cable.visible = !!(dis && conector);
    if (dis && conector) {
      this.cable.geometry.dispose();
      this.cable.geometry = geometriaCable(new THREE.Vector3(SOCKET.x, 0.78, SOCKET.z).add(dis.ventilador), conector);
    }

    // Tarjeta gráfica (en la placa): en su ranura o en la mano, frente a la ranura superior
    const ranuraGpu = e.piezas.PCIE_SUP ? 'PCIE_SUP' : e.piezas.PCIE_INF ? 'PCIE_INF' : null;
    const manoGpu = enMano('gpu') && !ranuraGpu;
    this.gpu.visible = !!ranuraGpu || manoGpu;
    const zGpu = PCIE.zs[ranuraGpu ?? 'PCIE_SUP']!;
    this.mover(this.gpu, v3(0, ranuraGpu ? 0 : 14, zGpu), new THREE.Euler(0, 0, 0), manoGpu, v3(0, 14, zGpu));
    const tornillos = this.gpu.getObjectByName('tornillos');
    if (tornillos) tornillos.visible = !!e.flags.tornillos;

    if (!enMesa) this.actualizarChasis(v, ranuraGpu);
    if (enEscritorio) this.actualizarEscritorio(e);

    // Zonas: destacadas en verde; las demás activas, tenues mientras hay algo en la mano
    for (const z of this.zonas.values()) {
      const activa = v.activas.includes(z.id);
      const destacada = v.destacadas.includes(z.id);
      z.relleno.visible = activa && destacada;
      z.borde.visible = activa && (destacada || v.hayAlgoElegido || this.sobre === z.id);
      (z.borde.material as THREE.LineBasicMaterial).color = destacada ? VERDE : BLANCO;
      (z.borde.material as THREE.LineBasicMaterial).opacity = destacada || this.sobre === z.id ? 0.95 : 0.4;
    }
    this.actualizarEtiquetas();

    // Cámara: enfoque del paso (o de la escena, en el modo libre) cuando cambia
    for (const o of this.ocultas) o.visible = false;
    const clave = `${e.modo}-${libre ? 0 : e.paso}-${v.escena}-${v.explorar ? 'explorar' : ''}`;
    if (clave !== this.pasoEnfocado) {
      this.pasoEnfocado = clave;
      const porEscena: Record<Escena3DId, string> = { mesa: 'todo', chasis: 'chasis', escritorio: 'escritorio', encendido: 'monitor' };
      const enfoque = v.explorar ? 'armado' : libre ? porEscena[v.escena] : ENFOQUE_DEL_PASO[e.paso] ?? porEscena[v.escena];
      this.enfocar(enfoque, !anterior || this.saltar);
    }
    this.saltar = false;
  }

  /** Chasis: panel de vidrio, separadores, tapas, fuente, brazo antipandeo y cables. */
  private actualizarChasis(v: Vista3D, ranuraGpu: string | null) {
    const { e } = v;
    const libre = e.modo === 'libre';
    const { ancho: W, cubierta } = CHASIS3D;

    // Vidrio: puesto al principio y al cerrar; retirado mientras se arma
    const vidrioPuesto = !!e.flags.cerrar || (!libre && !e.flags.paneles);
    this.chasis.vidrio.visible = vidrioPuesto;
    this.mover(this.chasis.vidrio, v3(0, 0, W / 2 + 0.25), new THREE.Euler(0, 0, 0), false, v3(0, 0, W / 2 + 14));

    for (const s of this.chasis.separadores) (s.material as THREE.MeshStandardMaterial).color.set(e.flags.separadores ? 0xd6b25a : 0xc3c8ce);
    this.chasis.tapas.forEach((t, i) => {
      t.visible = !(e.flags.tapas && i < 2);
    });

    // Fuente: en su espacio de la cubierta, o en la mano frente al chasis
    for (const [id, f] of Object.entries(this.fuentes)) {
      const puesta = e.piezas['chasis-fuente'] === id;
      const mano = e.seleccion === id && !puesta;
      f.visible = puesta || mano;
      const fuera = v3(FUENTE.x + 4, 6, W / 2 + 14);
      this.mover(f, puesta ? v3(FUENTE.x, FUENTE.y, 0) : fuera, new THREE.Euler(0, 0, 0), mano, fuera);
    }

    // Brazo antipandeo: de la cubierta al borde inferior de la tarjeta, cerca del frente
    const claveBrazo = ranuraGpu && e.flags.brazo ? ranuraGpu : '';
    if (claveBrazo !== this.claveBrazo) {
      this.claveBrazo = claveBrazo;
      if (this.brazo) this.grupoChasis.remove(this.brazo);
      this.brazo = null;
      if (ranuraGpu) {
        const abajo = enChasis(0, 0, PCIE.zs[ranuraGpu]! + GPU.grosor);
        const brazo = crearBrazo(this.m, abajo.y - cubierta);
        const punta = enChasis(GPU.x0 + GPU.largo - 3, GPU.alto / 2, 0);
        brazo.position.set(punta.x, cubierta, punta.z);
        this.grupoChasis.add(brazo);
        this.brazo = brazo;
      }
    }

    this.dibujarCables(e);
  }

  /** Escritorio: pantalla del monitor, UPS, luz de encendido y cables de los periféricos. */
  private actualizarEscritorio(e: ArmadoEstado) {
    const on = this.encendido;
    // El monitor muestra la BIOS (HTML) solo encendido y con señal de video conectada
    this.pantallaCss.visible = on && !!e.cables['cable-monitor'];
    // La UPS prende su luz verde de línea (no tiene pantalla: tres luces)
    (this.escritorio.upsLuz.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 0.7 : 0;
    const led = this.chasis.grupo.getObjectByName('led-encendido') as THREE.Mesh | undefined;
    // El aro del botón se prende blanco, como en el FRAME 4000D
    if (led) (led.material as THREE.MeshStandardMaterial).emissive.set(on ? 0xdfe9ff : 0x000000);
    // La luz del monitor (a la izquierda del botón de encendido) se prende blanca con el equipo
    const ledMonitor = this.escritorio.grupo.getObjectByName('led-monitor') as THREE.Mesh | undefined;
    if (ledMonitor) (ledMonitor.material as THREE.MeshStandardMaterial).emissive.set(on ? 0xe8f0ff : 0x000000);

    const ordenados = !!e.flags['ordenar-escritorio'];
    const clave = JSON.stringify([e.cables['cable-monitor'], e.cables.tablet, e.cables.combo, e.cables['cable-torre'], e.piezas.PCIE_SUP, e.piezas.PCIE_INF, ordenados]);
    if (clave === this.claveEscritorio) return;
    this.claveEscritorio = clave;
    for (const c of [...this.cablesEscritorio.children]) {
      this.cablesEscritorio.remove(c);
      if ((c as THREE.Mesh).geometry) (c as THREE.Mesh).geometry.dispose();
    }
    // Las piezas ya están en su lugar: se toman las posiciones finales para los extremos de los cables
    for (const an of this.animados.values()) {
      an.obj.position.copy(an.pos);
      an.obj.quaternion.setFromEuler(an.rot);
    }
    this.escena.updateMatrixWorld(true);
    const punto = (zona: string) => this.zonas.get(zona)?.golpe.getWorldPosition(new THREE.Vector3()) ?? null;
    // Cables de goma: lisos y con un poco de brillo
    const negro = new THREE.MeshPhysicalMaterial({ color: 0x131416, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.5 });
    const tubo = (puntos: THREE.Vector3[], radio: number) => {
      const t = new THREE.Mesh(geometriaTubo(ordenados ? conEsquinas(puntos) : puntos, radio), negro);
      t.castShadow = true;
      this.cablesEscritorio.add(t);
    };
    // Los puertos de la torre miran hacia la pared (−z): "salir del puerto" es ir hacia −z
    const fuera = (p: THREE.Vector3, dz: number) => v3(p.x, p.y, p.z - dz);
    // Ordenados: bajan derecho, van juntos por el borde de atrás del escritorio y suben derecho a su conector
    const F = FONDO_ESCRITORIO;

    const mon = e.cables['cable-monitor'];
    const finMon = mon ? punto(mon) : null;
    if (finMon) {
      const ini = this.escritorio.entradaMonitor;
      // Enchufe DisplayPort en la entrada de atrás del monitor (mira hacia la pared, −z)
      const enchufeDp = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 2.3), negro);
      enchufeDp.position.copy(ini).add(v3(0, 0, -1.15));
      enchufeDp.castShadow = true;
      this.cablesEscritorio.add(enchufeDp);
      // Borde de atrás de la base del monitor: el cable ordenado pasa sobre ella y baja después
      const atrasBase = MONITOR.z + BASE_MONITOR.frente - BASE_MONITOR.fondo;
      const sobreBase = BASE_MONITOR.alto + 0.45;
      tubo(ordenados
        // Baja por detrás del monitor, pasa sobre su base y sigue por el borde del escritorio
        ? [ini, fuera(ini, 2.6), v3(ini.x, sobreBase, ini.z - 2.6), v3(ini.x, sobreBase, atrasBase - 0.6), v3(ini.x, 0.5, atrasBase - 2.2), v3(ini.x, 0.5, F), v3(finMon.x, 0.5, F),
          v3(finMon.x, 0.5, finMon.z - 2.5), fuera(finMon, 2.5), finMon]
        : [ini, fuera(ini, 2.6), v3(ini.x + 2, 5, ini.z - 7), v3(ini.x + 24, 0.6, atrasBase - 3), v3(finMon.x - 5, 0.8, finMon.z - 5), v3(finMon.x - 1, finMon.y - 9, finMon.z - 5), fuera(finMon, 2.5), finMon], 0.35);
    }
    const usb = punto('USB_TORRE');
    if (usb && e.cables.tablet) {
      const ini = this.escritorio.salidaTableta;
      // Enchufe USB-C en el canto de atrás de la tableta (el cable sale de su cola, hacia −z)
      const enchufeUsb = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.42, 1.4, 2, 0.15), negro);
      enchufeUsb.position.copy(ini).add(v3(0, 0, 0.7));
      enchufeUsb.castShadow = true;
      this.cablesEscritorio.add(enchufeUsb);
      const x = usb.x - 0.8;
      tubo(ordenados
        ? [ini, v3(ini.x, 0.5, F + 0.9), v3(x, 0.5, F + 0.9), v3(x, 0.5, usb.z - 3), v3(x, usb.y, usb.z - 3), usb]
        : [ini, v3(ini.x, 0.5, ini.z - 8), v3(-22, 0.7, -35), v3(usb.x - 8, 0.8, usb.z - 5), v3(usb.x - 1, usb.y - 9, usb.z - 5), fuera(usb, 2.5), usb], 0.2);
    }
    if (usb && e.cables.combo) {
      // Receptor del teclado y mouse: un USB corto enchufado en el panel trasero
      const r = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5 }));
      r.position.copy(usb).add(v3(0.8, -0.9, -0.9));
      this.cablesEscritorio.add(r);
    }
    if (e.cables['cable-torre']) {
      // Cable de poder: del enchufe de la fuente (atrás, abajo) a la UPS
      const enchufe = this.torre.localToWorld(v3(FUENTE.x - 0.4, FUENTE.y + FUENTE.enchufe.y, FUENTE.enchufe.z));
      const toma = this.escritorio.tomaUps;
      // Clavija NEMA 5-15P metida en la toma con batería de la UPS: el cable sale de su cola, 3 cm hacia atrás
      const clavija = new THREE.Mesh(new RoundedBoxGeometry(2.6, 2.3, 3, 3, 0.45), negro);
      clavija.position.copy(toma).add(v3(0, 0, -1.5));
      clavija.castShadow = true;
      this.cablesEscritorio.add(clavija);
      const cola = fuera(toma, 3);
      tubo(ordenados
        ? [enchufe, fuera(enchufe, 2.5), v3(enchufe.x, 0.5, enchufe.z - 2.5), v3(enchufe.x, 0.5, F + 1.8), v3(toma.x, 0.5, F + 1.8), v3(toma.x, 0.5, toma.z - 6.5), fuera(toma, 4.2), cola]
        : [enchufe, v3(enchufe.x, 2, enchufe.z - 7), v3(20, 1, -40), v3(toma.x + 10, 0.8, toma.z - 12), v3(toma.x + 1, 0.8, toma.z - 7.5), fuera(toma, 4.4), cola], 0.45);
    }
    if (ordenados) {
      // Amarres de velcro sobre el haz de cables
      const velcro = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.8 });
      for (const x of [-20, 10, 38]) {
        const amarre = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 3.4), velcro);
        amarre.position.set(x, 0.7, F + 0.9);
        this.cablesEscritorio.add(amarre);
      }
    }
  }

  /** Cables de la fuente y del panel frontal: sueltos, o pasados por detrás de la bandeja después de "Organizar". */
  private dibujarCables(e: ArmadoEstado) {
    const ordenados = !!e.flags.organizar;
    const fuente = e.piezas['chasis-fuente'];
    const ranuraGpu = e.piezas.PCIE_SUP ? 'PCIE_SUP' : e.piezas.PCIE_INF ? 'PCIE_INF' : null;
    const clave = JSON.stringify([e.cables, ordenados, fuente, ranuraGpu]);
    if (clave === this.claveCables) return;
    this.claveCables = clave;
    for (const c of [...this.cablesChasis.children]) {
      this.cablesChasis.remove(c);
      (c as THREE.Mesh).geometry.dispose();
    }
    const { largo: L, alto: H, ancho: W } = CHASIS3D;
    const detras = BANDEJA_Z - 1.1;
    const pasacables = PLACA_EN_CHASIS.x + PLACA_CM / 2 + 2.4;
    const largoFuente = fuente === 'test-psu-450' ? 14 : FUENTE.largo;
    const salida = v3(FUENTE.x + largoFuente + 0.4, FUENTE.y + FUENTE.salida.y, FUENTE.salida.z);
    // Los cables de la fuente llevan funda trenzada; los del panel frontal, la funda lisa
    const negro = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.68, normalMap: mapaTrenzado() });
    negro.normalScale.set(0.9, 0.9);
    const gris = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6 });
    const tubo = (puntos: THREE.Vector3[], radio: number, mat = negro) => {
      const t = new THREE.Mesh(geometriaTubo(puntos, radio), mat);
      t.castShadow = true;
      this.cablesChasis.add(t);
    };

    // Sueltos: salen por el lado abierto de la fuente y cruzan por delante de la placa
    const fuera = (dz: number) => v3(salida.x - 1.5, salida.y, W / 2 - 1.5 - dz);
    // Ordenados: bajan detrás de la bandeja y salen por los pasacables junto al conector
    const atras = v3(salida.x - 2, salida.y, detras);
    const enConector = (id: keyof typeof CONECTORES, alto: number) => enChasis(CONECTORES[id][0], alto, CONECTORES[id][1]);
    // Pasacables de goma junto al borde derecho de la placa: el más cercano
    const pasaCercano = (y: number) => PASACABLES_Y.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
    if (fuente && e.cables['cable-24']) {
      const fin = enConector('ATX24', 1.4);
      tubo(ordenados
        ? [salida, atras, v3(pasacables, fin.y - 10, detras), v3(pasacables, fin.y, detras), v3(pasacables, fin.y, BANDEJA_Z + 1.4), fin.clone().add(v3(1.6, 0, 0.6)), fin]
        : [salida, fuera(0), v3(salida.x + 4, 17, 10), v3(0, 28, 11), fin.clone().add(v3(-1, -2, 4)), fin], 0.55);
    }
    if (fuente && e.cables['cable-eps']) {
      const fin = enConector('EPS8', 1.4);
      tubo(ordenados
        ? [salida, atras, v3(-L / 2 + 2.6, 20, detras), v3(-L / 2 + 2.6, H - 2.4, detras), v3(-L / 2 + 3.2, H - 2.4, BANDEJA_Z + 1.2), fin.clone().add(v3(0, 0.8, 0.6)), fin]
        : [salida, fuera(1), v3(-8, 18, 10), v3(-12, 36, 9), fin.clone().add(v3(1, 1, 3)), fin], 0.32);
    }
    if (fuente && ranuraGpu && e.cables['cable-pcie8']) {
      const fin = enChasis(GPU.x0 + GPU.conector8, GPU.alto + 0.3, PCIE.zs[ranuraGpu]! + 0.6);
      tubo(ordenados
        ? [salida, atras, v3(pasacables, 14, detras), v3(pasacables, 18, BANDEJA_Z + 1.2), fin.clone().add(v3(0.5, -3, 1.2)), fin]
        : [salida, fuera(2), v3(salida.x + 5, 14, 9), v3(fin.x - 4, fin.y + 3, fin.z + 4), fin], 0.32);
    }
    // Panel frontal (la barra de puertos está abajo, al frente: los cables suben por detrás de los ventiladores) →
    // cabezales: audio, ventilador y panel en el borde de abajo de la placa; los USB internos en el borde derecho (entran
    // por el pasacables de al lado)
    const frente = v3(L / 2 - 5.2, CHASIS3D.cubierta + 0.8, W / 2 - 5);
    const cabezales = ['AUDIO', 'USBC', 'USB3', 'PANEL', 'CHA_FAN'] as const;
    const alDerecho = (id: string) => id === 'USB3' || id === 'USBC';
    (['cable-power', 'cable-usb3', 'cable-usbc', 'cable-audio', 'cable-fans'] as const).forEach((k, i) => {
      const destino = cabezales.find((c) => c === e.cables[k]);
      if (!destino) return;
      const fin = enConector(destino, 0.9);
      const inicio = k === 'cable-fans' ? v3(L / 2 - 5, 25, -2) : frente.clone().add(v3(0, i * 0.4, 0));
      const pasa = pasaCercano(fin.y);
      const ordenado = alDerecho(destino)
        ? [inicio, v3(L / 2 - 4.5, inicio.y, detras), v3(L / 2 - 4.5, pasa, detras), v3(pasacables, pasa, detras), v3(pasacables, pasa, BANDEJA_Z + 1.2),
          v3(pasacables - 1.2, fin.y, BANDEJA_Z + 1.6), fin.clone().add(v3(0.9, 0, 0.5)), fin]
        : [inicio, v3(L / 2 - 4.5, inicio.y, detras), v3(L / 2 - 4.5, 13.5, detras), v3(fin.x, 13.5, detras), v3(fin.x, 15, BANDEJA_Z + 1.2), fin.clone().add(v3(0, -1, 0.4)), fin];
      tubo(ordenados
        ? ordenado
        : [inicio, v3(fin.x + 6, 30 - i, 9 + i * 0.6), fin.clone().add(v3(0, -2.5, 2.5)), fin], k === 'cable-fans' ? 0.16 : 0.13, k === 'cable-power' ? gris : negro);
    });
  }

  /** Fija el destino de una pieza; si estaba oculta, aparece desde `desde` (la mano). */
  private mover(obj: THREE.Object3D, pos: THREE.Vector3, rot: THREE.Euler, flota: boolean, desde?: THREE.Vector3) {
    const nuevo = !this.animados.has(obj);
    const aparece = obj.visible && !obj.userData.estabaVisible;
    if (this.saltar) {
      obj.position.copy(pos);
      obj.rotation.copy(rot);
    } else {
      if (nuevo || aparece) obj.position.copy(aparece && desde ? desde : pos);
      if (nuevo) obj.rotation.copy(rot);
    }
    obj.userData.estabaVisible = obj.visible;
    this.animados.set(obj, { obj, pos, rot, flota });
  }

  // --- Cámara ---------------------------------------------------------------------------------------------

  /** Lleva la cámara a una zona o enfoque ("todo", "socket", "A2"...). Devuelve false si no existe. */
  enfocar(id: string, inmediato = false): boolean {
    const f = ENFOQUES[id] ?? (this.zonas.has(id) ? { zona: id, distancia: 26, desde: [0.3, 0.75, 0.6] as [number, number, number] } : null);
    if (!f) return false;
    const zona = this.zonas.get(f.zona);
    if (!zona) return false;
    // El centro se toma con las piezas ya en su lugar final (no a mitad de una animación)
    for (const an of this.animados.values()) {
      an.obj.position.copy(an.pos);
      an.obj.quaternion.setFromEuler(an.rot);
    }
    this.escena.updateMatrixWorld(true);
    const centro = f.centro ? new THREE.Vector3(...f.centro) : zona.golpe.getWorldPosition(new THREE.Vector3());
    if (id === 'todo' || id === 'caja' || id === 'bolsa') centro.set(4, 2, 1);
    // En el chasis, una zona de la placa se mira de frente (la placa está parada), no desde arriba
    if (!ENFOQUES[id] && this.escenaActual === 'chasis') f.desde = [0.1, 0.2, 1];
    const dir = new THREE.Vector3(...f.desde).normalize();
    const pos = centro.clone().addScaledVector(dir, f.distancia);
    if (inmediato) {
      this.camara.position.copy(pos);
      this.controles.target.copy(centro);
      this.transicion = null;
    } else {
      this.transicion = { p0: this.camara.position.clone(), p1: pos, t0: this.controles.target.clone(), t1: centro, inicio: performance.now(), dur: 1100 };
    }
    return true;
  }

  // --- Puntero --------------------------------------------------------------------------------------------

  /** Zona activa bajo un punto de la pantalla (para clics y para soltar lo que se arrastra). */
  zonaEn(x: number, y: number): string | null {
    if (!this.vista) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    const p = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.rayo.setFromCamera(p, this.camara);
    const candidatas = this.vista.activas.map((id) => this.zonas.get(id)?.golpe).filter((g): g is THREE.Mesh => !!g && this.visibleEnEscena(g));
    const hits = this.rayo.intersectObjects(candidatas, false);
    // Si el rayo cruza varias zonas (el disipador envuelve el socket y tapa CPU_FAN), gana la más pequeña: es la más
    // específica, y la grande sigue siendo fácil de acertar por sus bordes.
    let mejor: string | null = null;
    let menor = Infinity;
    for (const h of hits) {
      const id = h.object.userData.zona as string;
      const p = ((h.object as THREE.Mesh).geometry as THREE.BoxGeometry).parameters;
      const vol = p.width * p.height * p.depth;
      if (vol < menor) {
        menor = vol;
        mejor = id;
      }
    }
    return mejor;
  }

  /** Activa o apaga "ver a través" de la torre. */
  ponerRayosX(v: boolean) {
    this.rayosX = v;
  }

  /** Resalta la zona bajo el puntero mientras se arrastra una pieza del inventario. */
  resaltar(x: number | null, y: number | null) {
    this.marcarSobre(x === null || y === null ? null : this.zonaEn(x, y));
  }

  /** Centro de una zona en la pantalla (para pruebas automáticas que hacen clic de verdad). */
  puntoDeZona(id: string): { x: number; y: number } | null {
    const z = this.zonas.get(id);
    if (!z || !this.visibleEnEscena(z.golpe)) return null;
    const p = z.golpe.getWorldPosition(new THREE.Vector3()).project(this.camara);
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }

  private visibleEnEscena(o: THREE.Object3D): boolean {
    for (let n: THREE.Object3D | null = o.parent; n; n = n.parent) if (!n.visible) return false;
    return true;
  }

  private marcarSobre(id: string | null) {
    if (id === this.sobre) return;
    this.sobre = id;
    this.renderer.domElement.style.cursor = id ? 'pointer' : '';
    if (this.vista) this.actualizar(this.vista);
  }

  private readonly alBajar = (ev: PointerEvent) => {
    this.abajo = { x: ev.clientX, y: ev.clientY };
  };

  private readonly alSubir = (ev: PointerEvent) => {
    if (!this.abajo) return;
    const movio = Math.hypot(ev.clientX - this.abajo.x, ev.clientY - this.abajo.y) > 6;
    this.abajo = null;
    if (movio) return;
    if (this.alPieza) {
      this.alPieza(this.piezaEn(ev.clientX, ev.clientY));
      return;
    }
    const zona = this.zonaEn(ev.clientX, ev.clientY);
    if (zona) this.alClic(zona);
  };

  private readonly alMover = (ev: PointerEvent) => {
    if (ev.buttons) return;
    if (this.alPieza) {
      this.renderer.domElement.style.cursor = this.piezaEn(ev.clientX, ev.clientY) ? 'pointer' : '';
      return;
    }
    this.marcarSobre(this.zonaEn(ev.clientX, ev.clientY));
  };

  // --- Sección "PC armado": señalar piezas --------------------------------------------------------------------

  /** Activa el modo de señalar piezas: un clic sobre una pieza (o en el vacío, null) llama a `alPieza`. */
  explorarPiezas(alPieza: ((id: PiezaArmada | null) => void) | null) {
    this.alPieza = alPieza;
  }

  /** Objetos 3D de cada pieza (todos ya puestos en el equipo armado). */
  private objetosDePieza(id: PiezaArmada): THREE.Object3D[] {
    const p = this.escritorio.piezas;
    const lista: Record<PiezaArmada, (THREE.Object3D | undefined)[]> = {
      case: [this.chasis.grupo], board: [this.placa.grupo], cpu: [this.cpu.cpu], cooler: [this.disipadores.cooler?.grupo],
      ram: [this.ram['ram-1'], this.ram['ram-2']], ssd: [this.ssd], gpu: [this.gpu], psu: [this.fuentes.psu],
      monitor: [p.monitor], combo: [p.teclado, p.mouse], tablet: [p.tableta], ups: [p.ups],
    };
    return lista[id].filter((o): o is THREE.Object3D => !!o);
  }

  /** Lo que tapa a la pieza y se quita mientras está señalada (como al desarmar). */
  private tapasDe(id: PiezaArmada): THREE.Object3D[] {
    if (id === 'cpu') return this.objetosDePieza('cooler');
    if (id === 'ssd') return [this.placa.disipadorM2, ...this.objetosDePieza('cooler')];
    return [];
  }

  /** Caja (en el mundo) de las mallas visibles de un objeto, sin las zonas invisibles de clic. */
  private cajaDe(objs: THREE.Object3D[]): THREE.Box3 {
    const caja = new THREE.Box3();
    const parcial = new THREE.Box3();
    for (const o of objs) {
      o.updateWorldMatrix(true, true);
      o.traverseVisible((n) => {
        const mesh = n as THREE.Mesh;
        if (!mesh.isMesh || n.userData.zona) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (mats.every((mt) => !mt.visible)) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        parcial.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld);
        caja.union(parcial);
      });
    }
    // Lo que cuelga por debajo de la mesa (el cable de poder de la UPS) no cuenta
    if (objs.length && objs.every((o) => this.grupoEscritorio.children.includes(o) || o.parent?.parent === this.grupoEscritorio)) {
      caja.min.y = Math.max(caja.min.y, 0);
    }
    return caja;
  }

  /** Pieza bajo un punto de la pantalla. Las piezas de adentro ganan sobre el chasis (se ven a través del vidrio). */
  piezaEn(x: number, y: number): PiezaArmada | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    this.rayo.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camara);
    const dueno = new Map<THREE.Object3D, PiezaArmada>();
    for (const id of Object.keys(VISTA_PIEZA) as PiezaArmada[]) for (const o of this.objetosDePieza(id)) dueno.set(o, id);
    const hits = this.rayo.intersectObjects([...dueno.keys()], true).filter((h) => {
      const mesh = h.object as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      return !h.object.userData.zona && mats.some((mt) => mt?.visible) && h.object.visible && this.visibleEnEscena(h.object);
    });
    const piezaDe = (o: THREE.Object3D): PiezaArmada | null => {
      for (let n: THREE.Object3D | null = o; n; n = n.parent) {
        const id = dueno.get(n);
        if (id) return id;
      }
      return null;
    };
    const ids = hits.map((h) => piezaDe(h.object)).filter((id): id is PiezaArmada => !!id);
    return ids.find((id) => id !== 'case') ?? ids[0] ?? null;
  }

  /** Señala una pieza: caja que late a su alrededor (se ve aunque esté tapada), etiqueta y cámara que la enfoca. */
  marcarPieza(id: PiezaArmada | null, texto = '') {
    for (const o of this.ocultas) o.visible = true;
    this.ocultas = id ? this.tapasDe(id) : [];
    if (this.vista) this.actualizar(this.vista);
    // Piezas en su lugar final antes de medir
    for (const an of this.animados.values()) {
      an.obj.position.copy(an.pos);
      an.obj.quaternion.setFromEuler(an.rot);
    }
    this.escena.updateMatrixWorld(true);

    for (const c of this.marcaCajas) {
      this.marca.remove(c.relleno, c.borde);
      c.relleno.geometry.dispose();
      c.borde.geometry.dispose();
    }
    this.marcaCajas.length = 0;
    this.cajaMarca = null;
    if (!id) {
      this.etiquetaPieza?.remove();
      this.etiquetaPieza = null;
      this.enfocar('armado');
      return;
    }
    const objs = this.objetosDePieza(id);
    const relleno = new THREE.MeshBasicMaterial({ color: AMBAR, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false });
    const borde = new THREE.LineBasicMaterial({ color: AMBAR, transparent: true, opacity: 1, depthTest: false });
    for (const o of objs) {
      const caja = this.cajaDe([o]);
      if (caja.isEmpty()) continue;
      const tam = caja.getSize(new THREE.Vector3()).addScalar(0.6);
      const geo = new THREE.BoxGeometry(tam.x, tam.y, tam.z);
      const r = new THREE.Mesh(geo, relleno);
      const b = new THREE.LineSegments(new THREE.EdgesGeometry(geo), borde);
      r.renderOrder = 20;
      b.renderOrder = 21;
      caja.getCenter(r.position);
      b.position.copy(r.position);
      this.marca.add(r, b);
      this.marcaCajas.push({ relleno: r, borde: b });
    }
    const total = this.cajaDe(objs);
    if (total.isEmpty()) return;
    this.cajaMarca = total;

    if (!this.etiquetaPieza) {
      this.etiquetaPieza = document.createElement('div');
      this.etiquetaPieza.className = 'etiqueta-3d etiqueta-pieza';
      this.capaEtiquetas.appendChild(this.etiquetaPieza);
    }
    this.etiquetaPieza.textContent = texto || id;

    // Cámara: a una distancia en la que la pieza llena buena parte del cuadro
    const f = VISTA_PIEZA[id];
    const dir = new THREE.Vector3(...f.desde).normalize();
    if (f.enTorre) dir.applyQuaternion(this.torre.getWorldQuaternion(new THREE.Quaternion()));
    const centro = total.getCenter(new THREE.Vector3());
    const radio = total.getSize(new THREE.Vector3()).length() / 2;
    const ajuste = Math.min(1, this.camara.aspect);
    const distancia = Math.max(f.minimo, (radio / Math.tan(rad(this.camara.fov / 2)) / ajuste) * 1.6);
    this.transicion = {
      p0: this.camara.position.clone(), p1: centro.clone().addScaledVector(dir, distancia),
      t0: this.controles.target.clone(), t1: centro, inicio: performance.now(), dur: 1100,
    };
  }

  // --- Etiquetas HTML sobre las zonas destacadas ------------------------------------------------------------

  private actualizarEtiquetas() {
    const v = this.vista;
    const ids = new Set(v ? v.activas.filter((id) => v.destacadas.includes(id) || id === this.sobre) : []);
    for (const [id, div] of this.etiquetasDiv) {
      if (!ids.has(id)) {
        div.remove();
        this.etiquetasDiv.delete(id);
      }
    }
    for (const id of ids) {
      if (this.etiquetasDiv.has(id) || !this.zonas.has(id)) continue;
      const div = document.createElement('div');
      div.className = 'etiqueta-3d';
      div.textContent = ETIQUETAS[id] ?? id;
      this.capaEtiquetas.appendChild(div);
      this.etiquetasDiv.set(id, div);
    }
  }

  private posicionarEtiquetas() {
    const w = this.contenedor.clientWidth;
    const h = this.contenedor.clientHeight;
    if (this.etiquetaPieza && this.cajaMarca) {
      const c = this.cajaMarca;
      const p = new THREE.Vector3((c.min.x + c.max.x) / 2, c.max.y + 0.6, (c.min.z + c.max.z) / 2).project(this.camara);
      this.etiquetaPieza.style.display = p.z > 1 ? 'none' : '';
      const x = Math.min(w - 8, Math.max(8, ((p.x + 1) / 2) * w));
      const y = Math.min(h - 8, Math.max(36, ((1 - p.y) / 2) * h));
      this.etiquetaPieza.style.transform = `translate(${x}px, ${y}px) translate(-50%, -120%)`;
    }
    for (const [id, div] of this.etiquetasDiv) {
      const z = this.zonas.get(id);
      if (!z || !this.visibleEnEscena(z.golpe)) {
        div.style.display = 'none';
        continue;
      }
      const caja = new THREE.Box3().setFromObject(z.golpe);
      const p = new THREE.Vector3((caja.min.x + caja.max.x) / 2, caja.max.y + 0.4, (caja.min.z + caja.max.z) / 2).project(this.camara);
      if (p.z > 1) {
        div.style.display = 'none';
        continue;
      }
      div.style.display = '';
      div.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px) translate(-50%, -120%)`;
      div.classList.toggle('etiqueta-destacada', !!this.vista?.destacadas.includes(id));
    }
  }

  // --- Bucle ----------------------------------------------------------------------------------------------

  private ajustarTamano() {
    const w = Math.max(1, this.contenedor.clientWidth);
    const h = Math.max(1, this.contenedor.clientHeight);
    this.renderer.setSize(w, h, false);
    this.oclusion.ajustar();
    this.css.setSize(w, h);
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
  }

  private readonly dibujar = () => {
    this.cuadro = requestAnimationFrame(this.dibujar);
    this.reloj.update();
    const dt = Math.min(this.reloj.getDelta(), 0.1);
    const t = this.reloj.getElapsed();
    const a = 1 - Math.exp(-dt * 7);

    for (const an of this.animados.values()) {
      const destino = an.pos.clone();
      if (an.flota) destino.y += Math.sin(t * 2.2) * 0.35;
      an.obj.position.lerp(destino, a);
      const q = new THREE.Quaternion().setFromEuler(an.rot);
      an.obj.quaternion.slerp(q, a);
    }
    for (const o of [this.placa.palanca, this.placa.placaCarga, ...Object.values(this.placa.pestillos).flat()]) {
      o.rotation.x += (((o.userData.angulo as number | undefined) ?? 0) - o.rotation.x) * a;
    }
    // Ver a través: se aclara cada cara de la torre que la cámara mira desde afuera y casi de frente
    if (this.grupoChasis.visible) {
      const cam = this.grupoChasis.worldToLocal(this.camara.position.clone());
      for (const c of this.chasis.caras) {
        const d = cam.clone().sub(c.centro);
        const frente = d.dot(c.normal);
        // Queda como vidrio ahumado con su contorno (no desaparece del todo: así la torre no se ve cortada)
        const objetivo = this.rayosX && frente > 0 && frente / d.length() > 0.35 ? 0.28 : 1;
        for (const mat of c.mats) {
          mat.opacity += (objetivo - mat.opacity) * a;
          mat.depthWrite = mat.opacity > 0.97;
        }
        const aclarado = (1 - (c.mats[0]?.opacity ?? 1)) / 0.72;
        for (const b of c.bordes) b.opacity = 0.85 * aclarado;
      }
    }

    const pulso = 0.16 + 0.12 * (0.5 + 0.5 * Math.sin(t * 4));
    for (const z of this.zonas.values()) if (z.relleno.visible) (z.relleno.material as THREE.MeshBasicMaterial).opacity = pulso;
    const marca = this.marcaCajas[0];
    if (marca) (marca.relleno.material as THREE.MeshBasicMaterial).opacity = 0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 4));

    // Encendido: giran los ventiladores y la memoria muestra su luz RGB
    if (this.encendido) {
      for (const r of this.rotores) r.rotateX(dt * 9);
      this.lucesRam.forEach((mat, i) => mat.emissive.setHSL((t * 0.12 + i * 0.08) % 1, 0.9, 0.5));
    } else {
      for (const mat of this.lucesRam) mat.emissive.set(0x000000);
    }

    if (this.transicion) {
      const k = Math.min(1, (performance.now() - this.transicion.inicio) / this.transicion.dur);
      const s = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      this.camara.position.lerpVectors(this.transicion.p0, this.transicion.p1, s);
      this.controles.target.lerpVectors(this.transicion.t0, this.transicion.t1, s);
      if (k >= 1) this.transicion = null;
    }
    this.controles.update();
    girarLuces(this.luces, giroDeCamara(this.camara, this.controles.target));
    this.oclusion.dibujar(this.escena, this.camara);
    this.css.render(this.escena, this.camara);
    this.posicionarEtiquetas();
  };

  destruir() {
    cancelAnimationFrame(this.cuadro);
    this.observador.disconnect();
    this.controles.dispose();
    for (const div of this.etiquetasDiv.values()) div.remove();
    this.etiquetaPieza?.remove();
    this.escena.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      for (const mt of mats) {
        for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
        mt.dispose();
      }
    });
    this.oclusion.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.css.domElement.remove();
  }
}
