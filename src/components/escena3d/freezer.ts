// Disipador ARCTIC Freezer 36, hecho en código. Medidas del plano oficial de ARCTIC (escala 1:2) y de su ficha:
// 104 × 126 × 159 mm con los dos ventiladores, 4 heatpipes de cobre de 6 mm, 59 aletas de aluminio de 0,4 mm y dos
// ventiladores P12 de 120 mm en push-pull. El plano y las fotos se usaron solo como referencia: no lleva logos.
//
// Ejes: y hacia arriba desde la base (y = 0 apoya sobre el procesador), x en el sentido del aire (los ventiladores en
// ±x; el aire sale hacia −x, la parte trasera del chasis) y z a lo ancho (126 mm).
import * as THREE from 'three';
import { mapasGrano, texturaTapaP12 } from './acabados';
import { aspasEnCirculo, geometriaAspa } from './aspas';

type P2 = [number, number];

// --- Medidas (cm) -----------------------------------------------------------------------------------------------------
/** Torre de aletas: 54 mm en el sentido del aire, 126 mm de ancho; empieza a 39,4 mm de la base. */
const ALETAS = { x: 2.7, z: 6.3, y0: 3.94, y1: 15.6, n: 59, grosor: 0.04 };
/** Tapa de arriba, con chaflanes y cuatro tornillos (100 × 32 mm entre ellos). */
const TAPA = { y0: 15.6, y1: 15.9, chaflan: 0.25 };
/** Ventilador P12: 120 × 120 × 25 mm, aspas de 112 mm, 5 aspas, tornillos a 105 mm. */
const P12 = { lado: 12, fondo: 2.5, borde: 0.5, rAbertura: 5.85, rAspa: 5.6, rCubo: 1.72, tornillo: 5.25, aspas: 5 };
const X_VENT = ALETAS.x + P12.fondo / 2;
const Y_VENT = 9.9;
/** Heatpipes en U: dos abiertos (43,6 mm del centro) y dos cerrados (32 mm), alternados en el sentido del aire. */
const TUBOS = [
  { x: -1.05, medio: 4.36, curva: 2.0 },
  { x: -0.35, medio: 3.2, curva: 1.45 },
  { x: 0.35, medio: 4.36, curva: 2.0 },
  { x: 1.05, medio: 3.2, curva: 1.45 },
];
const R_TUBO = 0.3;
const Y_TUBO = 0.32;
/** Barra de montaje: va en el sentido del aire, con los tornillos de resorte a ±31,75 mm. */
const BARRA = { x: 3.79, y0: 1.6, y1: 2.23, z: 0.55, tornillo: 3.18, resorte: 3.2, puntaTornillo: 1.05 };
/** Distancia entre la barra y el centro, para los soportes de la placa (también se usa en modelos.ts). */
export const FREEZER_TORNILLOS_X = BARRA.tornillo;

// --- Utilidades -----------------------------------------------------------------------------------------------------

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = sombra;
  return m;
}

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material): THREE.Mesh {
  const m = malla(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return m;
}

/** Cilindro a lo largo de y, de y0 a y1. */
function columna(r: number, y0: number, y1: number, mat: THREE.Material, lados = 20): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(r, r, y1 - y0, lados);
  geo.translate(0, (y0 + y1) / 2, 0);
  return malla(geo, mat);
}

function poligono(puntos: P2[], cerrado: THREE.Shape | THREE.Path): void {
  puntos.forEach(([a, b], i) => (i ? cerrado.lineTo(a, b) : cerrado.moveTo(a, b)));
  cerrado.closePath();
}

// --- Ventilador P12 ---------------------------------------------------------------------------------------------------

/**
 * Cara del marco del P12 (vista de frente, u a lo ancho y v hacia arriba): cuadrado con esquinas redondeadas, abertura
 * circular, agujeros de los tornillos y las ranuras inclinadas de las esquinas.
 */
function caraMarco(): THREE.Shape {
  const s = new THREE.Shape();
  const m = P12.lado / 2;
  const r = 0.5;
  s.moveTo(-m + r, -m);
  s.lineTo(m - r, -m);
  s.absarc(m - r, -m + r, r, -Math.PI / 2, 0, false);
  s.lineTo(m, m - r);
  s.absarc(m - r, m - r, r, 0, Math.PI / 2, false);
  s.lineTo(-m + r, m);
  s.absarc(-m + r, m - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-m, -m + r);
  s.absarc(-m + r, -m + r, r, Math.PI, Math.PI * 1.5, false);
  const abertura = new THREE.Path();
  abertura.absarc(0, 0, P12.rAbertura, 0, Math.PI * 2, true);
  s.holes.push(abertura);
  const borde = P12.rAbertura + 0.25;
  const vCirculo = (u: number) => Math.sqrt(Math.max(borde * borde - u * u, 0));
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      const t = new THREE.Path();
      t.absarc(su * P12.tornillo, sv * P12.tornillo, 0.22, 0, Math.PI * 2, true);
      s.holes.push(t);
      // Tres ranuras inclinadas sobre cada borde de la esquina (la de arriba y la del lado, simétricas)
      for (let k = 0; k < 3; k++) {
        const u = 3.0 + k * 0.45;
        const ancho = 0.18;
        const inclinacion = 0.35;
        const vb = vCirculo(u) + 0.15;
        const vt = m - 0.45;
        const ranura: P2[] = [[u, vb], [u + ancho, vb], [u + ancho + inclinacion, vt], [u + inclinacion, vt]];
        for (const cambio of [false, true]) {
          // ExtrudeGeometry ordena el giro de los agujeros por su cuenta (el contorno va en sentido antihorario)
          const h = new THREE.Path();
          poligono(ranura.map(([a, b]) => (cambio ? [b, a] : [a, b]) as P2).map(([a, b]) => [su * a, sv * b] as P2), h);
          s.holes.push(h);
        }
      }
    }
  }
  return s;
}

/** Rotor del P12: 5 aspas anchas, cubo y tapa. Se llama "rotor" y gira sobre x (el mundo 3D lo anima así). */
function rotorP12(matAspa: THREE.Material, matCubo: THREE.Material, matTapa: THREE.Material): THREE.Group {
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const aspas = new THREE.Group();
  aspas.rotation.z = -Math.PI / 2; // y del ventilador → x
  rotor.add(aspas);
  // Aspas anchas que se curvan como en el plano de ARCTIC (en sentido horario vistas desde la toma de aire)
  const perfil = geometriaAspa({ r0: P12.rCubo * 0.97, r1: P12.rAspa, axial: 1.25, grosor: 0.06, cuerda: [1.1, 1.32], barrido: 0.95, comba: 0.16, sentido: -1 });
  aspas.add(aspasEnCirculo(perfil, matAspa, P12.aspas));
  aspas.add(malla(new THREE.CylinderGeometry(P12.rCubo, P12.rCubo, 1.9, 48), matCubo));
  const tapa = malla(new THREE.CircleGeometry(P12.rCubo * 0.985, 48), matTapa, false);
  tapa.rotation.x = -Math.PI / 2;
  tapa.position.y = 0.955;
  aspas.add(tapa);
  return rotor;
}

interface MatsP12 {
  marco: THREE.Material;
  aspa: THREE.Material;
  tapa: THREE.Material;
  oscuro: THREE.Material;
}

/** Ventilador P12 completo, centrado en el origen, soplando hacia −x (la toma de aire mira hacia +x). */
function ventiladorP12(mats: MatsP12): THREE.Group {
  const g = new THREE.Group();
  const cara = new THREE.ExtrudeGeometry(caraMarco(), { depth: P12.borde - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 40 });
  cara.rotateY(Math.PI / 2); // la extrusión (z) pasa a x; u queda en −z
  for (const x0 of [P12.fondo / 2 - P12.borde + 0.03, -P12.fondo / 2 + 0.03]) {
    const m = malla(cara, mats.marco);
    m.position.x = x0;
    g.add(m);
  }
  // Pared circular (venturi) entre las dos caras y postes de los tornillos
  const pared = new THREE.CylinderGeometry(P12.rAbertura + 0.06, P12.rAbertura + 0.06, P12.fondo - 0.1, 72, 1, true);
  pared.rotateZ(Math.PI / 2);
  const paredM = malla(pared, mats.marco);
  paredM.material = (mats.marco as THREE.MeshStandardMaterial).clone();
  (paredM.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(paredM);
  const poste = new THREE.CylinderGeometry(0.55, 0.55, P12.fondo - 2 * P12.borde + 0.02, 16);
  poste.rotateZ(Math.PI / 2);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const p = malla(poste, mats.marco);
    p.position.set(0, sv * P12.tornillo, su * P12.tornillo);
    g.add(p);
  }
  // Motor y cuatro brazos en el lado de salida del aire (−x)
  const motor = new THREE.CylinderGeometry(P12.rCubo + 0.05, P12.rCubo + 0.05, 0.55, 40);
  motor.rotateZ(Math.PI / 2);
  const motorM = malla(motor, mats.oscuro);
  motorM.position.x = -P12.fondo / 2 + 0.3;
  g.add(motorM);
  for (let k = 0; k < 4; k++) {
    const brazo = malla(new THREE.BoxGeometry(0.28, P12.rAbertura - P12.rCubo + 0.1, 0.32), mats.marco);
    brazo.position.set(-P12.fondo / 2 + 0.2, (P12.rCubo + P12.rAbertura) / 2, 0);
    const eje = new THREE.Group();
    eje.rotation.x = Math.PI / 4 + (k * Math.PI) / 2;
    eje.add(brazo);
    g.add(eje);
  }
  const rotor = rotorP12(mats.aspa, mats.oscuro, mats.tapa);
  rotor.position.x = 0.15;
  g.add(rotor);
  // Ganchos de las grapas que lo sujetan a las aletas, a los lados
  for (const sz of [-1, 1]) for (const [v0, v1] of [[4.1, 5.0], [-4.15, -3.3]] as const) {
    g.add(caja(-0.6, 0.6, v0, v1, sz > 0 ? 5.95 : -6.1, sz > 0 ? 6.1 : -5.95, mats.oscuro));
  }
  return g;
}

// --- Heatpipes y montaje -------------------------------------------------------------------------------------------------

/** Recorrido de un heatpipe en U, en el plano zy a la altura x dada: sube por los dos lados de la torre. */
function recorridoTubo(x: number, medio: number, curva: number, arriba: number): THREE.CurvePath<THREE.Vector3> {
  const p = (z: number, y: number) => new THREE.Vector3(x, y, z);
  const camino = new THREE.CurvePath<THREE.Vector3>();
  camino.add(new THREE.LineCurve3(p(-medio, arriba), p(-medio, Y_TUBO + curva)));
  camino.add(new THREE.QuadraticBezierCurve3(p(-medio, Y_TUBO + curva), p(-medio, Y_TUBO), p(-medio + curva, Y_TUBO)));
  camino.add(new THREE.LineCurve3(p(-medio + curva, Y_TUBO), p(medio - curva, Y_TUBO)));
  camino.add(new THREE.QuadraticBezierCurve3(p(medio - curva, Y_TUBO), p(medio, Y_TUBO), p(medio, Y_TUBO + curva)));
  camino.add(new THREE.LineCurve3(p(medio, Y_TUBO + curva), p(medio, arriba)));
  return camino;
}

/** Resorte de un tornillo de montaje: hélice de alambre alrededor de y. */
function resorte(r: number, y0: number, y1: number, vueltas: number, mat: THREE.Material): THREE.Mesh {
  const n = Math.round(vueltas * 16);
  const puntos = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = t * vueltas * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r);
  });
  return malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), n * 2, 0.06, 8, false), mat);
}

// --- Disipador --------------------------------------------------------------------------------------------------------

/**
 * Freezer 36 armado, con sus dos ventiladores. Devuelve también el punto donde sale el cable del ventilador de adelante
 * (para tender el cable hasta CPU_FAN).
 */
export function crearFreezer36(): { grupo: THREE.Group; ventilador: THREE.Vector3 } {
  const g = new THREE.Group();
  const grano = mapasGrano(1.2);
  const plastico = new THREE.MeshStandardMaterial({
    color: 0x3a3c41, roughness: 1, metalness: 0.02,
    normalMap: grano.normal, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: grano.rugosidad,
  });
  const aspa = new THREE.MeshPhysicalMaterial({ color: 0x393b40, roughness: 0.5, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.6, metalness: 0.1 });
  const tapaMat = new THREE.MeshStandardMaterial({ map: texturaTapaP12(), roughness: 0.65, metalness: 0.02 });
  const aluminio = new THREE.MeshStandardMaterial({ color: 0xb0b4b9, metalness: 0.85, roughness: 0.4 });
  const cobre = new THREE.MeshStandardMaterial({ color: 0xc8794a, metalness: 1, roughness: 0.26 });
  const niquel = new THREE.MeshStandardMaterial({ color: 0xd3d6da, metalness: 1, roughness: 0.22 });
  const negro = new THREE.MeshStandardMaterial({
    color: 0x1b1c1f, roughness: 1, metalness: 0.25,
    normalMap: grano.normal, normalScale: new THREE.Vector2(0.25, 0.25), roughnessMap: grano.rugosidad,
  });
  const acero = new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.4, metalness: 0.7 });

  // Base de cobre niquelado y la pieza que aprieta los heatpipes
  g.add(caja(-1.5, 1.5, 0, 0.62, -1.4, 1.4, niquel));
  g.add(caja(-1.6, 1.6, 0.62, 1.16, -1.2, 1.2, negro));

  // Heatpipes de cobre
  for (const t of TUBOS) {
    g.add(malla(new THREE.TubeGeometry(recorridoTubo(t.x, t.medio, t.curva, TAPA.y0 - 0.15), 160, R_TUBO, 14, false), cobre));
  }

  // Torre de 59 aletas
  const aleta = new THREE.BoxGeometry(2 * ALETAS.x, ALETAS.grosor, 2 * ALETAS.z);
  const torre = new THREE.InstancedMesh(aleta, aluminio, ALETAS.n);
  const mm = new THREE.Matrix4();
  const paso = (ALETAS.y1 - ALETAS.y0 - ALETAS.grosor) / (ALETAS.n - 1);
  for (let i = 0; i < ALETAS.n; i++) {
    mm.makeTranslation(0, ALETAS.y0 + ALETAS.grosor / 2 + i * paso, 0);
    torre.setMatrixAt(i, mm);
  }
  torre.castShadow = true;
  torre.receiveShadow = true;
  g.add(torre);
  // Cada aleta dobla sus bordes largos hacia abajo: a los lados la torre se ve como una pared rayada y no deja ver los
  // heatpipes de lleno
  const doblez = new THREE.BoxGeometry(2 * ALETAS.x, paso * 0.86, 0.03);
  const dobleces = new THREE.InstancedMesh(doblez, aluminio, ALETAS.n * 2);
  let k = 0;
  for (let i = 0; i < ALETAS.n; i++) {
    for (const sz of [-1, 1]) {
      mm.makeTranslation(0, ALETAS.y0 + ALETAS.grosor + i * paso - paso * 0.43, sz * (ALETAS.z - 0.015));
      dobleces.setMatrixAt(k++, mm);
    }
  }
  dobleces.castShadow = true;
  dobleces.receiveShadow = true;
  g.add(dobleces);

  // Tapa negra con chaflanes y cuatro tornillos
  const tapa = new THREE.Shape();
  const c = TAPA.chaflan;
  poligono([
    [-ALETAS.x + c, -ALETAS.z], [ALETAS.x - c, -ALETAS.z], [ALETAS.x, -ALETAS.z + c], [ALETAS.x, ALETAS.z - c],
    [ALETAS.x - c, ALETAS.z], [-ALETAS.x + c, ALETAS.z], [-ALETAS.x, ALETAS.z - c], [-ALETAS.x, -ALETAS.z + c],
  ], tapa);
  const tapaGeo = new THREE.ExtrudeGeometry(tapa, { depth: TAPA.y1 - TAPA.y0 - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  tapaGeo.rotateX(Math.PI / 2); // la extrusión baja por y; la forma queda en xz
  tapaGeo.translate(0, TAPA.y1 - 0.03, 0);
  g.add(malla(tapaGeo, negro));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const t = columna(0.27, TAPA.y1 - 0.02, TAPA.y1 + 0.04, acero, 24);
    t.position.set(sx * 1.62, 0, sz * 5.0);
    g.add(t);
    const estrella = columna(0.12, TAPA.y1 + 0.035, TAPA.y1 + 0.045, oscuro, 6);
    estrella.position.set(sx * 1.62, 0, sz * 5.0);
    g.add(estrella);
  }

  // Barra de montaje con sus tornillos de resorte
  g.add(caja(-0.9, 0.9, 1.16, BARRA.y0, -BARRA.z, BARRA.z, negro));
  g.add(caja(-BARRA.x, BARRA.x, BARRA.y0, BARRA.y1, -BARRA.z, BARRA.z, negro));
  for (const sx of [-1, 1]) {
    const x = sx * BARRA.tornillo;
    const piezas = [
      // El tornillo baja hasta los soportes metálicos de la placa (ver crearPlaca en modelos.ts)
      columna(0.13, BARRA.puntaTornillo, BARRA.resorte, acero, 12),
      columna(0.42, BARRA.resorte, BARRA.resorte + 0.22, acero, 28),
      columna(0.26, 1.28, BARRA.y0, acero, 6),
      resorte(0.3, BARRA.y1, BARRA.resorte, 4.5, acero),
    ];
    for (const p of piezas) {
      p.position.x += x;
      g.add(p);
    }
  }

  // Ventiladores en push-pull: los dos soplan hacia −x
  const mats: MatsP12 = { marco: plastico, aspa, tapa: tapaMat, oscuro };
  for (const sx of [1, -1]) {
    const v = ventiladorP12(mats);
    v.position.set(sx * X_VENT, Y_VENT, 0);
    g.add(v);
  }
  return { grupo: g, ventilador: new THREE.Vector3(X_VENT, Y_VENT - 5.6, 5.6) };
}
