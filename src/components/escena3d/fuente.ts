// Fuente Corsair CX650, hecha en código. Formato ATX: 150 mm de ancho y 86 mm de alto; el largo (125 mm) viene del
// documento. Es no modular: los cables salen juntos por un pasacables al frente. Ventilador de 120 mm en la cara de
// abajo, detrás de una rejilla de alambre; atrás, chapa en panal con el enchufe IEC C14 y el interruptor. La etiqueta del
// costado lleva solo texto (modelo, potencia y 80 PLUS Bronze, del documento), sin logos.
//
// Ejes (los mismos que usaba modelos.ts): x a lo largo, desde la cara trasera (x = 0, enchufe) hasta el frente
// (x = largo, salida de cables); y hacia arriba desde la base (y = 0, donde está el ventilador); z a lo ancho, con la
// etiqueta en +z (hacia el vidrio del chasis).
import * as THREE from 'three';
import { mapasGrano, perforadoEn, texturaDibujada } from './acabados';
import type { Materiales } from './modelos';
import { FUENTE } from './medidas';
import { crearVentilador120 } from './ventilador';

const ALTO = FUENTE.alto;
const ANCHO = FUENTE.ancho;
/** Grosor de la chapa y radio de los cantos doblados. */
const CHAPA = 0.08;
const R_CANTO = 0.25;
/** Centro del ventilador (en x desde atrás) y radio de la abertura de abajo. */
const R_VENT = 5.85;

function malla(geo: THREE.BufferGeometry, mat: THREE.Material, sombra = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = sombra;
  m.receiveShadow = sombra;
  return m;
}

/** Rectángulo con esquinas redondeadas (en el plano), para contornos y huecos. */
function rectRedondeado(s: THREE.Shape | THREE.Path, x0: number, y0: number, x1: number, y1: number, r: number): void {
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - r);
  s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  s.lineTo(x0 + r, y1);
  s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + r);
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
}

/** Etiqueta del costado: fondo negro con franjas, modelo grande y datos en letra chica (texto del documento). */
function texturaEtiqueta(nombre: string, cx650: boolean): THREE.CanvasTexture {
  return texturaDibujada(`etiqueta-fuente-${nombre}`, 1024, 704, (g, w, h) => {
    g.fillStyle = '#0d0e10';
    g.fillRect(0, 0, w, h);
    // Franjas diagonales grises de fondo
    g.save();
    g.globalAlpha = 0.18;
    g.fillStyle = '#7d838b';
    for (let x = -h; x < w; x += 46) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 18, h);
      g.lineTo(x + 18 + h * 0.6, 0);
      g.lineTo(x + h * 0.6, 0);
      g.closePath();
      g.fill();
    }
    g.restore();
    // Recuadro claro abajo con los datos
    g.fillStyle = '#e8e9eb';
    g.fillRect(0, h * 0.72, w, h * 0.28);
    g.fillStyle = '#f2f3f4';
    g.textBaseline = 'alphabetic';
    const [marca, ...resto] = nombre.split(' ');
    if (cx650) {
      g.font = '700 54px "Segoe UI", Arial, sans-serif';
      g.fillText((marca ?? '').toUpperCase(), 60, 130);
      g.font = '800 210px "Segoe UI", "Arial Black", Arial, sans-serif';
      g.fillText(resto.join(' '), 52, 370);
      g.font = '600 44px "Segoe UI", Arial, sans-serif';
      g.fillStyle = '#c9a15a';
      g.fillText('80 PLUS BRONZE', 60, 450);
    } else {
      g.font = '800 120px "Segoe UI", "Arial Black", Arial, sans-serif';
      g.fillText('450 W', 60, 300);
      g.font = '600 46px "Segoe UI", Arial, sans-serif';
      g.fillText(nombre, 60, 400);
    }
    g.fillStyle = '#2a2c30';
    g.font = '500 30px "Segoe UI", Arial, sans-serif';
    g.fillText(cx650 ? '650 W · ATX · AC 100-240 V ~ 50/60 Hz' : 'AC 100-240 V ~ 50/60 Hz', 60, h * 0.72 + 60);
    g.fillText('S/N 0000-0000-0000', 60, h * 0.72 + 110);
    // Cuadritos de certificación sin logos (solo los marcos)
    g.strokeStyle = '#2a2c30';
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) g.strokeRect(w - 420 + i * 76, h * 0.72 + 50, 60, 60);
    // Código de barras
    g.fillStyle = '#1b1c1f';
    let x = w - 420;
    for (let i = 0; x < w - 60; i++) {
      const ancho = 2 + ((i * 7) % 5);
      g.fillRect(x, h * 0.72 + 128, ancho, 44);
      x += ancho + 3 + ((i * 3) % 4);
    }
  });
}

/** Etiqueta chica de la cara trasera con las marcas de voltaje junto al enchufe. */
function texturaTrasera(): THREE.CanvasTexture {
  return texturaDibujada('fuente-trasera', 256, 128, (g, w, h) => {
    g.fillStyle = '#121315';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9ccd0';
    g.font = '700 34px "Segoe UI", Arial, sans-serif';
    g.fillText('I  /  O', 18, 50);
    g.font = '500 20px "Segoe UI", Arial, sans-serif';
    g.fillText('100-240V~ 10A', 18, 100);
  });
}

/** Fuente ATX (la CX650 del armado o la genérica de prueba) con el ventilador hacia abajo. */
export function crearCx650(m: Materiales, nombre: string, largo: number): THREE.Group {
  const g = new THREE.Group();
  const cx650 = /CX650/i.test(nombre);
  const { normal, rugosidad } = mapasGrano(1.4);
  const pintura = new THREE.MeshStandardMaterial({ color: 0x151618, metalness: 0.35, roughness: 0.6, normalMap: normal, roughnessMap: rugosidad });
  pintura.normalScale.set(0.45, 0.45);
  const interior = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.9 });

  // Carcasa en U (arriba y los dos costados) con cantos redondeados: una forma extruida a lo largo de x
  const u = new THREE.Shape();
  const a = ANCHO / 2;
  u.moveTo(-a, 0.2);
  u.lineTo(-a, ALTO - R_CANTO);
  u.absarc(-a + R_CANTO, ALTO - R_CANTO, R_CANTO, Math.PI, Math.PI / 2, true);
  u.lineTo(a - R_CANTO, ALTO);
  u.absarc(a - R_CANTO, ALTO - R_CANTO, R_CANTO, Math.PI / 2, 0, true);
  u.lineTo(a, 0.2);
  u.lineTo(a - CHAPA, 0.2);
  u.lineTo(a - CHAPA, ALTO - R_CANTO);
  u.absarc(a - R_CANTO, ALTO - R_CANTO, R_CANTO - CHAPA, 0, Math.PI / 2, false);
  u.lineTo(-a + R_CANTO, ALTO - CHAPA);
  u.absarc(-a + R_CANTO, ALTO - R_CANTO, R_CANTO - CHAPA, Math.PI / 2, Math.PI, false);
  u.lineTo(-a + CHAPA, 0.2);
  u.closePath();
  const cuerpo = new THREE.ExtrudeGeometry(u, { depth: largo - 0.1, bevelEnabled: false, curveSegments: 8 });
  cuerpo.rotateY(Math.PI / 2); // z de la forma → x; x de la forma → −z
  const cuerpoM = malla(cuerpo, pintura);
  cuerpoM.position.x = 0.05;
  g.add(cuerpoM);

  // Base con la abertura del ventilador (chapa plana, abajo), con la pestaña doblada a los lados
  const base = new THREE.Shape();
  rectRedondeado(base, 0.05, -a, largo - 0.05, a, 0.18);
  const hueco = new THREE.Path();
  const xv = largo / 2;
  const rVent = Math.min(R_VENT, largo / 2 - 0.4);
  hueco.absarc(xv, 0, rVent, 0, Math.PI * 2, true);
  base.holes.push(hueco);
  const baseGeo = new THREE.ExtrudeGeometry(base, { depth: 0.2, bevelEnabled: false, curveSegments: 64 });
  baseGeo.rotateX(Math.PI / 2); // plano xy de la forma → xz; la extrusión baja
  baseGeo.translate(0, 0.2, 0);
  g.add(malla(baseGeo, pintura));

  // Ventilador de 120 mm detrás de la rejilla, soplando hacia adentro (hacia +y, aire tomado desde abajo)
  const vent = crearVentilador120({ lado: Math.min(12, largo - 0.6) });
  vent.rotation.z = -Math.PI / 2; // −x (salida) → +y
  vent.position.set(xv, 1.55, 0);
  g.add(vent);
  // Interior oscuro: tapa sobre el ventilador para que no se vea "vacío" a través de la rejilla
  g.add(malla(new THREE.BoxGeometry(largo - 0.4, 0.1, ANCHO - 0.4), interior).translateX(largo / 2).translateY(3.0));

  // Rejilla de alambre: aros concéntricos y cuatro rayos, en la cara de abajo
  const alambre = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0.6, roughness: 0.4 });
  const rejilla = new THREE.Group();
  for (let r = 0.9; r < rVent; r += 0.62) {
    const aro = malla(new THREE.TorusGeometry(r, 0.045, 6, Math.max(32, Math.round(r * 18))), alambre);
    aro.rotation.x = Math.PI / 2;
    rejilla.add(aro);
  }
  for (let i = 0; i < 4; i++) {
    const rayo = malla(new THREE.CylinderGeometry(0.05, 0.05, rVent * 2, 6), alambre);
    rayo.rotation.z = Math.PI / 2;
    rayo.rotation.y = Math.PI / 4 + (i * Math.PI) / 4;
    rejilla.add(rayo);
  }
  const centro = malla(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 32), alambre);
  rejilla.add(centro);
  rejilla.position.set(xv, 0.02, 0);
  g.add(rejilla);

  // Cara trasera (x = 0): chapa en panal sobre el interior oscuro, con el enchufe y el interruptor en un marco liso
  const trasera = new THREE.Group();
  const panal = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO - 0.5, ALTO - 0.5), new THREE.MeshStandardMaterial({
    color: 0x17181a, metalness: 0.5, roughness: 0.45, alphaMap: perforadoEn('hexagonal', ANCHO - 0.5, ALTO - 0.5, 0.42, 8, 0.7), transparent: true, side: THREE.DoubleSide,
  }));
  panal.rotation.y = -Math.PI / 2;
  panal.position.set(0.04, ALTO / 2, 0);
  trasera.add(panal);
  const fondoTrasero = malla(new THREE.PlaneGeometry(ANCHO - 0.5, ALTO - 0.5), interior, false);
  fondoTrasero.rotation.y = -Math.PI / 2;
  fondoTrasero.position.set(0.2, ALTO / 2, 0);
  trasera.add(fondoTrasero);
  // Marco liso alrededor del enchufe y el interruptor
  const yIec = ALTO - 3.1;
  const marco = malla(new THREE.BoxGeometry(0.12, 3.4, 5.6), new THREE.MeshStandardMaterial({ color: 0x151618, metalness: 0.35, roughness: 0.6 }));
  marco.position.set(0, yIec, -2.4);
  trasera.add(marco);
  // Enchufe IEC C14: borde de plástico, hueco con el chaflán de arriba y tres pines
  const plast = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.55 });
  const iec = new THREE.Shape();
  rectRedondeado(iec, -1.25, -1.0, 1.25, 1.0, 0.18);
  const bocaIec = new THREE.Path();
  bocaIec.moveTo(-1.0, -0.75);
  bocaIec.lineTo(1.0, -0.75);
  bocaIec.lineTo(1.0, 0.45);
  bocaIec.lineTo(0.7, 0.75);
  bocaIec.lineTo(-0.7, 0.75);
  bocaIec.lineTo(-1.0, 0.45);
  bocaIec.closePath();
  iec.holes.push(bocaIec);
  const iecGeo = new THREE.ExtrudeGeometry(iec, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  iecGeo.rotateY(-Math.PI / 2);
  const iecM = malla(iecGeo, plast);
  iecM.position.set(-0.08, yIec, -3.5);
  trasera.add(iecM);
  const fondoIec = malla(new THREE.BoxGeometry(0.1, 1.6, 2.1), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.8 }));
  fondoIec.position.set(0.5, yIec, -3.5);
  trasera.add(fondoIec);
  const pin = new THREE.BoxGeometry(0.9, 0.42, 0.14);
  for (const [dy, dz] of [[-0.15, -0.6], [-0.15, 0.6], [0.4, 0]] as const) {
    const p = malla(pin, m.metal);
    p.position.set(0.05, yIec + dy, -3.5 + dz);
    trasera.add(p);
  }
  // Interruptor de balancín (I / O)
  const caja = malla(new THREE.BoxGeometry(0.3, 1.5, 0.95), plast);
  caja.position.set(-0.05, yIec + 0.2, -0.8);
  trasera.add(caja);
  const tecla = malla(new THREE.BoxGeometry(0.22, 1.2, 0.72), new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.4 }));
  tecla.position.set(-0.2, yIec + 0.2, -0.8);
  tecla.rotation.z = 0.12;
  trasera.add(tecla);
  const rotuloTrasero = malla(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshStandardMaterial({ map: texturaTrasera(), roughness: 0.6 }), false);
  rotuloTrasero.rotation.y = -Math.PI / 2;
  rotuloTrasero.position.set(-0.07, yIec - 1.15, -2.0);
  trasera.add(rotuloTrasero);
  // Tapa trasera (chapa con el hueco del panal ya puesto): marco perimetral
  for (const [h, w, y, z] of [[0.25, ANCHO, 0.12, 0], [0.25, ANCHO, ALTO - 0.12, 0], [ALTO, 0.25, ALTO / 2, -a + 0.12], [ALTO, 0.25, ALTO / 2, a - 0.12]] as const) {
    const b = malla(new THREE.BoxGeometry(0.1, h, w), pintura);
    b.position.set(0.05, y, z);
    trasera.add(b);
  }
  g.add(trasera);

  // Frente (x = largo): chapa con ranuras de ventilación y el pasacables de goma por donde salen los cables
  const frente = new THREE.Shape();
  rectRedondeado(frente, -a + 0.05, 0.2, a - 0.05, ALTO - 0.05, 0.2);
  const yCables = ALTO - 2.2;
  const boca = new THREE.Path();
  boca.absarc(1.5, yCables, 1.15, 0, Math.PI * 2, true);
  frente.holes.push(boca);
  for (let i = 0; i < 7; i++) {
    const ranura = new THREE.Path();
    rectRedondeado(ranura, -a + 1.2 + i * 1.05, 1.0, -a + 1.6 + i * 1.05, 4.6, 0.18);
    frente.holes.push(ranura);
  }
  const frenteGeo = new THREE.ExtrudeGeometry(frente, { depth: 0.1, bevelEnabled: false, curveSegments: 24 });
  frenteGeo.rotateY(Math.PI / 2);
  const frenteM = malla(frenteGeo, pintura);
  frenteM.position.x = largo - 0.1;
  // La forma va en (−z de la forma = x de la shape); se refleja para que el pasacables quede en +z
  frenteM.scale.z = -1;
  g.add(frenteM);
  const fondoFrente = malla(new THREE.PlaneGeometry(ANCHO - 0.6, ALTO - 0.6), interior, false);
  fondoFrente.rotation.y = Math.PI / 2;
  fondoFrente.position.set(largo - 0.6, ALTO / 2, 0);
  g.add(fondoFrente);
  const goma = malla(new THREE.TorusGeometry(1.12, 0.2, 10, 32), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85 }));
  goma.rotation.y = Math.PI / 2;
  goma.position.set(largo + 0.02, yCables, 1.5);
  g.add(goma);
  // Mazo de cables con funda trenzada que asoma por el pasacables (el resto lo dibuja mundo.ts)
  const mazo = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.75 });
  for (const [dy, dz, r] of [[0.35, -0.35, 0.36], [-0.35, -0.3, 0.33], [0.1, 0.42, 0.3], [-0.45, 0.4, 0.26]] as const) {
    const c = malla(new THREE.CylinderGeometry(r, r, 0.9, 12), mazo);
    c.rotation.z = Math.PI / 2;
    c.position.set(largo + 0.3, yCables + dy, 1.5 + dz);
    g.add(c);
  }

  // Etiqueta del costado (+z, hacia el vidrio), un poco por fuera de la chapa
  const etiqueta = malla(new THREE.PlaneGeometry(largo - 1.2, (largo - 1.2) * (704 / 1024)), new THREE.MeshStandardMaterial({ map: texturaEtiqueta(nombre, cx650), roughness: 0.45, metalness: 0.1 }), false);
  etiqueta.position.set(largo / 2, ALTO / 2, a + 0.006);
  g.add(etiqueta);
  // En el otro costado, solo el nombre chico
  const otro = malla(new THREE.PlaneGeometry(4.5, 4.5 * (704 / 1024)), new THREE.MeshStandardMaterial({ map: texturaEtiqueta(nombre, cx650), roughness: 0.45 }), false);
  otro.rotation.y = Math.PI;
  otro.position.set(largo / 2, ALTO / 2, -a - 0.006);
  g.add(otro);

  // Cuatro tornillos atrás (los que la fijan al chasis), de cabeza negra
  const tornillo = new THREE.CylinderGeometry(0.26, 0.26, 0.15, 14);
  tornillo.rotateZ(Math.PI / 2);
  for (const [y, z] of [[0.75, -a + 0.8], [0.75, a - 0.8], [ALTO - 0.75, a - 0.8], [ALTO - 0.75, -a + 4.8]] as const) {
    const t = malla(tornillo, m.metalOscuro);
    t.position.set(-0.05, y, z);
    g.add(t);
  }
  return g;
}
