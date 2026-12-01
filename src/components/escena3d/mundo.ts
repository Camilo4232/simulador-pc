// Mundo 3D de la mesa de trabajo: renderizador, cámara, luces, zonas clicables y piezas que se mueven según el
// estado del armado (el mismo reductor que usa el dibujo 2D). Código imperativo de three.js; React solo lo monta.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { componente } from '../../data/componentes';
import { MODULOS_RAM, RANURAS_M2, type ArmadoEstado } from '../../logic/armado';
import { MESA, MESA_INICIO } from '../escenas/zonas';
import {
  ALTURA_PLACA, CAJA, DIMM, DISIPADOR_M2_FUERA, ENFOQUE_DEL_PASO, ENFOQUES, M2, PALANCA, RANURAS_DIMM, SOCKET, ZONAS_3D,
} from './medidas';
import {
  crearBolsa, crearCaja, crearCpu, crearDisipadorTorre, crearMateriales, crearModuloRam, crearPlaca, crearSsd, crearTapete,
  geometriaCable, type PlacaModelo,
} from './modelos';

export interface Vista3D {
  e: ArmadoEstado;
  activas: string[];
  destacadas: string[];
  hayAlgoElegido: boolean;
}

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

const ETIQUETAS: Record<string, string> = Object.fromEntries([...MESA_INICIO, ...MESA].map((z) => [z.id, z.etiqueta]));
const VERDE = new THREE.Color(0x4cc26a);
const BLANCO = new THREE.Color(0xffffff);
const rad = (g: number) => (g * Math.PI) / 180;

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
  private readonly reloj = new THREE.Clock();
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
  private vista: Vista3D | null = null;
  private pasoEnfocado = '';
  private sobre: string | null = null;
  private transicion: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; inicio: number; dur: number } | null = null;
  private cuadro = 0;
  private abajo: { x: number; y: number } | null = null;
  private readonly observador: ResizeObserver;

  constructor(
    private readonly contenedor: HTMLElement,
    private readonly capaEtiquetas: HTMLElement,
    private readonly alClic: (zona: string) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    contenedor.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Mesa de trabajo en 3D');

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.escena.environmentIntensity = 0.55;
    pmrem.dispose();

    const sol = new THREE.DirectionalLight(0xfff4e6, 2.4);
    sol.position.set(22, 60, 28);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const sc = sol.shadow.camera;
    sc.left = -48;
    sc.right = 48;
    sc.top = 36;
    sc.bottom = -36;
    sc.near = 10;
    sc.far = 140;
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.03;
    this.escena.add(sol, new THREE.HemisphereLight(0xdfe8f2, 0x2a2d31, 0.55));
    const relleno = new THREE.DirectionalLight(0xbcd3ff, 0.5);
    relleno.position.set(-30, 25, -20);
    this.escena.add(relleno);

    const m = crearMateriales();
    this.escena.add(crearTapete(), crearCaja(componente('board').referencia), crearBolsa());
    this.placa = crearPlaca(m, componente('board').referencia);
    this.placaRaiz.add(this.placa.grupo);
    this.escena.add(this.placaRaiz);

    this.cpu = {
      cpu: crearCpu(m, false, lineas(componente('cpu').referencia)),
      'test-cpu-intel': crearCpu(m, true, lineas(componente('test-cpu-intel').referencia)),
    };
    this.ram = Object.fromEntries(Object.keys(MODULOS_RAM).map((id) => [id, crearModuloRam(m, id.startsWith('test-'))]));
    this.ssd = crearSsd(m, componente('ssd').referencia);
    this.disipadores = {
      cooler: crearDisipadorTorre(m, (componente('cooler').tecnico.alturaMm ?? 159) / 10, true),
      'test-cooler-alto': crearDisipadorTorre(m, (componente('test-cooler-alto').tecnico.alturaMm ?? 175) / 10, false),
    };
    for (const o of [...Object.values(this.cpu), ...Object.values(this.ram), this.ssd, ...Object.values(this.disipadores).map((d) => d.grupo)]) {
      o.visible = false;
      this.placaRaiz.add(o);
    }
    this.cable = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 }));
    this.cable.castShadow = true;
    this.placaRaiz.add(this.cable);

    this.crearZonas();

    this.controles = new OrbitControls(this.camara, this.renderer.domElement);
    this.controles.enableDamping = true;
    this.controles.dampingFactor = 0.08;
    this.controles.minDistance = 8;
    this.controles.maxDistance = 140;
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
      (z.enPlaca ? this.placaRaiz : this.escena).add(grupo);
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
    const placaPuesta = e.piezas.caja === 'board';
    const enMano = (id: string) => sel === id;

    // Placa: sobre la caja, en la mano (flotando sobre la caja) o fuera de la escena
    this.placaRaiz.visible = placaPuesta || enMano('board');
    this.mover(this.placaRaiz, new THREE.Vector3(CAJA.x, placaPuesta ? ALTURA_PLACA : ALTURA_PLACA + 12, CAJA.z),
      new THREE.Euler(placaPuesta ? 0 : -0.12, 0, placaPuesta ? 0 : 0.06), !placaPuesta, new THREE.Vector3(CAJA.x, ALTURA_PLACA + 12, CAJA.z));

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

    // SSD: en ángulo hasta fijarlo
    const ranuraSsd = RANURAS_M2.find((r) => e.piezas[r]);
    const fijado = !!e.flags['m2-fijar'];
    const manoSsd = enMano('ssd') && !ranuraSsd;
    this.ssd.visible = !!ranuraSsd || manoSsd;
    const altoSsd = new THREE.Vector3(M2.x0 + 0.3, 5, M2.zs.M2_1!);
    this.mover(this.ssd, ranuraSsd ? new THREE.Vector3(M2.x0 + 0.3, fijado ? 0.38 : 0.42, M2.zs[ranuraSsd]!) : altoSsd,
      new THREE.Euler(0, 0, ranuraSsd ? (fijado ? 0 : 0.3) : 0.2), manoSsd, altoSsd);

    // Disipador de la M.2_1: puesto, o boca arriba sobre el tapete mientras se instala el SSD
    const fuera = !!e.flags['m2-disipador-fuera'] && !fijado;
    const conSsd = e.piezas.M2_1 && fijado;
    this.mover(this.placa.disipadorM2,
      fuera ? new THREE.Vector3(DISIPADOR_M2_FUERA.x - CAJA.x, -ALTURA_PLACA + 0.66, DISIPADOR_M2_FUERA.z - CAJA.z)
        : new THREE.Vector3(M2.x0 + 4.45, conSsd ? 0.62 : 0.06, M2.zs.M2_1!),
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

    // Cámara: enfoque del paso cuando cambia
    const clave = `${e.modo}-${e.modo === 'libre' ? 0 : e.paso}`;
    if (clave !== this.pasoEnfocado) {
      this.pasoEnfocado = clave;
      this.enfocar(e.modo === 'libre' ? 'todo' : ENFOQUE_DEL_PASO[e.paso] ?? 'todo', !anterior);
    }
  }

  /** Fija el destino de una pieza; si estaba oculta, aparece desde `desde` (la mano). */
  private mover(obj: THREE.Object3D, pos: THREE.Vector3, rot: THREE.Euler, flota: boolean, desde?: THREE.Vector3) {
    const nuevo = !this.animados.has(obj);
    const aparece = obj.visible && !obj.userData.estabaVisible;
    if (nuevo || aparece) obj.position.copy(aparece && desde ? desde : pos);
    if (nuevo) obj.rotation.copy(rot);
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
    this.escena.updateMatrixWorld(true);
    const centro = zona.golpe.getWorldPosition(new THREE.Vector3());
    if (id === 'todo' || id === 'caja' || id === 'bolsa') centro.set(4, 2, 1);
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
    const zona = this.zonaEn(ev.clientX, ev.clientY);
    if (zona) this.alClic(zona);
  };

  private readonly alMover = (ev: PointerEvent) => {
    if (ev.buttons) return;
    this.marcarSobre(this.zonaEn(ev.clientX, ev.clientY));
  };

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
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
  }

  private readonly dibujar = () => {
    this.cuadro = requestAnimationFrame(this.dibujar);
    const dt = Math.min(this.reloj.getDelta(), 0.1);
    const t = this.reloj.elapsedTime;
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
    const pulso = 0.16 + 0.12 * (0.5 + 0.5 * Math.sin(t * 4));
    for (const z of this.zonas.values()) if (z.relleno.visible) (z.relleno.material as THREE.MeshBasicMaterial).opacity = pulso;

    if (this.transicion) {
      const k = Math.min(1, (performance.now() - this.transicion.inicio) / this.transicion.dur);
      const s = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      this.camara.position.lerpVectors(this.transicion.p0, this.transicion.p1, s);
      this.controles.target.lerpVectors(this.transicion.t0, this.transicion.t1, s);
      if (k >= 1) this.transicion = null;
    }
    this.controles.update();
    this.renderer.render(this.escena, this.camara);
    this.posicionarEtiquetas();
  };

  destruir() {
    cancelAnimationFrame(this.cuadro);
    this.observador.disconnect();
    this.controles.dispose();
    for (const div of this.etiquetasDiv.values()) div.remove();
    this.escena.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      for (const mt of mats) {
        for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
        mt.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
