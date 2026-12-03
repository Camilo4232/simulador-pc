// Ventilador de 120 mm hecho en código, para el chasis (los tres Corsair RS120 del FRAME 4000D RS), la fuente y el
// disipador de prueba. Medidas del formato: 120 × 120 × 25 mm, tornillos a 105 mm. Marco negro con esquinas
// redondeadas, pared circular, cuatro brazos del motor del lado de salida y rotor con aspas barridas (aspas.ts). Sin
// logos: la tapa del cubo solo lleva un aro.
//
// Ejes: el ventilador queda en el plano yz y sopla hacia −x (la toma de aire mira hacia +x). El rotor se llama "rotor" y
// gira sobre x, como lo anima mundo.ts.
import * as THREE from 'three';
import { mapasGrano } from './acabados';
import { aspasEnCirculo, geometriaAspa } from './aspas';

const F = { lado: 12, fondo: 2.5, cara: 0.42, rAbertura: 5.75, rAspa: 5.55, rCubo: 1.95, tornillo: 5.25, radioEsquina: 0.55 };

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = sombra;
  return m;
}

/** Cara del marco vista de frente: cuadrado redondeado con la abertura circular y los cuatro agujeros. */
function caraMarco(lado: number): THREE.Shape {
  const m = lado / 2;
  const r = F.radioEsquina;
  const s = new THREE.Shape();
  s.moveTo(-m + r, -m);
  s.lineTo(m - r, -m);
  s.absarc(m - r, -m + r, r, -Math.PI / 2, 0, false);
  s.lineTo(m, m - r);
  s.absarc(m - r, m - r, r, 0, Math.PI / 2, false);
  s.lineTo(-m + r, m);
  s.absarc(-m + r, m - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-m, -m + r);
  s.absarc(-m + r, -m + r, r, Math.PI, Math.PI * 1.5, false);
  const k = lado / 12;
  const abertura = new THREE.Path();
  abertura.absarc(0, 0, F.rAbertura * k, 0, Math.PI * 2, true);
  s.holes.push(abertura);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const t = new THREE.Path();
    t.absarc(su * F.tornillo * k, sv * F.tornillo * k, 0.24 * k, 0, Math.PI * 2, true);
    s.holes.push(t);
  }
  return s;
}

export interface OpcionesVentilador {
  /** Lado del marco en cm (12 para 120 mm). */
  lado?: number;
  aspas?: number;
  /** Color del marco y de las aspas. */
  colorMarco?: number;
  colorAspas?: number;
}

/** Ventilador de 120 mm (o del lado dado), centrado en el origen, soplando hacia −x. */
export function crearVentilador120(o: OpcionesVentilador = {}): THREE.Group {
  const lado = o.lado ?? F.lado;
  const k = lado / F.lado;
  const { normal, rugosidad } = mapasGrano(1.2);
  const marco = new THREE.MeshStandardMaterial({ color: o.colorMarco ?? 0x141517, metalness: 0.05, roughness: 0.72, normalMap: normal, roughnessMap: rugosidad });
  marco.normalScale.set(0.35, 0.35);
  const aspa = new THREE.MeshStandardMaterial({ color: o.colorAspas ?? 0x111214, metalness: 0.0, roughness: 0.42, side: THREE.DoubleSide });

  const g = new THREE.Group();
  const fondo = F.fondo * Math.min(1, k * 1.1);
  const caraGeo = new THREE.ExtrudeGeometry(caraMarco(lado), { depth: F.cara, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 48 });
  caraGeo.rotateY(Math.PI / 2);
  for (const x0 of [fondo / 2 - F.cara, -fondo / 2]) {
    const c = malla(caraGeo, marco);
    c.position.x = x0;
    g.add(c);
  }
  // Pared circular (venturi) y paredes laterales entre las dos caras, más los postes de los tornillos
  const pared = new THREE.CylinderGeometry(F.rAbertura * k + 0.05, F.rAbertura * k + 0.05, fondo - 0.1, 72, 1, true);
  pared.rotateZ(Math.PI / 2);
  const paredMat = marco.clone();
  paredMat.side = THREE.DoubleSide;
  g.add(malla(pared, paredMat));
  const poste = new THREE.CylinderGeometry(0.5 * k, 0.5 * k, fondo - 2 * F.cara + 0.04, 16);
  poste.rotateZ(Math.PI / 2);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const p = malla(poste, marco);
    p.position.set(0, sv * F.tornillo * k, su * F.tornillo * k);
    g.add(p);
  }
  // Costados cerrados a media altura (el marco de un ventilador de chasis es macizo por fuera)
  for (const s of [-1, 1]) {
    const lat = malla(new THREE.BoxGeometry(fondo - 2 * F.cara + 0.02, lado * 0.62, 0.16), marco);
    lat.position.z = s * (lado / 2 - 0.08);
    g.add(lat);
    const sup = malla(new THREE.BoxGeometry(fondo - 2 * F.cara + 0.02, 0.16, lado * 0.62), marco);
    sup.position.y = s * (lado / 2 - 0.08);
    g.add(sup);
  }

  // Motor con su etiqueta redonda y cuatro brazos del lado de salida (−x), con uno más ancho por donde va el cable
  const motor = new THREE.CylinderGeometry(F.rCubo * k + 0.08, F.rCubo * k + 0.08, 0.5, 48);
  motor.rotateZ(Math.PI / 2);
  const motorM = malla(motor, marco);
  motorM.position.x = -fondo / 2 + 0.25;
  g.add(motorM);
  const etiqueta = malla(new THREE.CircleGeometry(F.rCubo * k * 0.8, 40), new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.5 }), false);
  etiqueta.rotation.y = -Math.PI / 2;
  etiqueta.position.x = -fondo / 2 - 0.005;
  g.add(etiqueta);
  for (let i = 0; i < 4; i++) {
    const ancho = i === 0 ? 0.5 : 0.3;
    const brazo = malla(new THREE.BoxGeometry(0.34, (F.rAbertura - F.rCubo) * k + 0.15, ancho * k), marco);
    brazo.position.set(-fondo / 2 + 0.2, ((F.rCubo + F.rAbertura) / 2) * k, 0);
    const eje = new THREE.Group();
    eje.rotation.x = Math.PI / 4 + (i * Math.PI) / 2;
    eje.add(brazo);
    g.add(eje);
  }

  // Rotor: aspas barridas y cubo con tapa (gira sobre x)
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const aspas = new THREE.Group();
  aspas.rotation.z = -Math.PI / 2; // y del rotor → x
  rotor.add(aspas);
  const n = o.aspas ?? 9;
  const perfil = geometriaAspa({
    r0: F.rCubo * k * 0.97, r1: F.rAspa * k, axial: 1.15 * Math.min(1, k * 1.1), grosor: 0.05,
    cuerda: [(Math.PI * 2) / n * 0.78, (Math.PI * 2) / n * 0.95], barrido: 0.55, comba: 0.14, sentido: -1,
  });
  aspas.add(aspasEnCirculo(perfil, aspa, n));
  aspas.add(malla(new THREE.CylinderGeometry(F.rCubo * k, F.rCubo * k * 1.02, 1.6 * Math.min(1, k * 1.1), 48), aspa));
  const tapa = malla(new THREE.CircleGeometry(F.rCubo * k * 0.985, 48), new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.35, metalness: 0.2 }), false);
  tapa.rotation.x = -Math.PI / 2;
  tapa.position.y = 0.805 * Math.min(1, k * 1.1);
  aspas.add(tapa);
  const aro = malla(new THREE.RingGeometry(F.rCubo * k * 0.62, F.rCubo * k * 0.68, 48), new THREE.MeshStandardMaterial({ color: 0x5a5e64, roughness: 0.4, metalness: 0.6 }), false);
  aro.rotation.x = -Math.PI / 2;
  aro.position.y = tapa.position.y + 0.004;
  aspas.add(aro);
  rotor.position.x = 0.1;
  g.add(rotor);
  return g;
}
