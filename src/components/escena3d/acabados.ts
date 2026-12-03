// Acabados hechos en código para que las piezas no se vean lisas: el grano del plástico texturizado, el metal
// cepillado y las calcomanías de texto. Todo se dibuja en un canvas (sin imágenes externas) y se reutiliza entre
// piezas. Los mapas de normales y de rugosidad se repiten sin costura.
import * as THREE from 'three';

/** Generador pseudoaleatorio con semilla (siempre el mismo dibujo). */
function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D no disponible');
  return [c, g];
}

/** Ruido de valor suavizado (0 a 1) en una cuadrícula que se repite sin costura. */
function ruido(N: number, celdas: number, semilla: number): Float32Array {
  const r = azar(semilla);
  const rejilla = Array.from({ length: celdas * celdas }, () => r());
  const v = (i: number, j: number) => rejilla[(j % celdas) * celdas + (i % celdas)]!;
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * celdas;
      const fy = (y / N) * celdas;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const a = v(x0, y0);
      const b = v(x0 + 1, y0);
      const c = v(x0, y0 + 1);
      const d = v(x0 + 1, y0 + 1);
      out[y * N + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}

/** Textura lineal (no sRGB) que se repite, a partir de un canvas. */
function texturaDatos(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Mapa de normales a partir de un campo de alturas (diferencias con los vecinos, con vuelta en los bordes). */
function mapaNormales(alturas: Float32Array, N: number, fuerza: number): THREE.CanvasTexture {
  const [c, g] = lienzo(N, N);
  const img = g.createImageData(N, N);
  const h = (x: number, y: number) => alturas[((y + N) % N) * N + ((x + N) % N)]!;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const nx = (h(x - 1, y) - h(x + 1, y)) * fuerza;
      const ny = (h(x, y + 1) - h(x, y - 1)) * fuerza;
      const l = Math.hypot(nx, ny, 1);
      const o = (y * N + x) * 4;
      img.data[o] = ((nx / l) * 0.5 + 0.5) * 255;
      img.data[o + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      img.data[o + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return texturaDatos(c);
}

/** Mapa en grises (la rugosidad se lee del canal verde). */
function mapaGris(valores: Float32Array, N: number): THREE.CanvasTexture {
  const [c, g] = lienzo(N, N);
  const img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const v = Math.max(0, Math.min(255, valores[i]! * 255));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return texturaDatos(c);
}

const cache = new Map<string, THREE.Texture>();
function guardado<T extends THREE.Texture>(clave: string, crear: () => T): T {
  let t = cache.get(clave) as T | undefined;
  if (!t) {
    t = crear();
    cache.set(clave, t);
  }
  return t;
}

/**
 * Grano del plástico texturizado (como el arenado de una carcasa de tarjeta gráfica): normales y rugosidad.
 * Con UV en centímetros (formas extruidas), `escala` es cuántos centímetros cubre una repetición.
 */
export function mapasGrano(escala = 1.5): { normal: THREE.Texture; rugosidad: THREE.Texture } {
  const N = 256;
  const base = guardado('grano', () => {
    const fino = ruido(N, 64, 11);
    const medio = ruido(N, 16, 23);
    const r = azar(37);
    const alt = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) alt[i] = fino[i]! * 0.7 + medio[i]! * 0.2 + r() * 0.35;
    const t = mapaNormales(alt, N, 2.2);
    t.userData.alturas = alt;
    return t;
  });
  const rug = guardado('grano-rug', () => {
    const alt = base.userData.alturas as Float32Array;
    const v = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) v[i] = 0.62 + (alt[i]! - 0.6) * 0.25;
    return mapaGris(v, N);
  });
  return { normal: repetida(base, 1 / escala), rugosidad: repetida(rug, 1 / escala) };
}

/** Metal cepillado: rayas finas a lo largo de u (rugosidad). `escala` en cm por repetición. */
export function mapaCepillado(escala = 4): THREE.Texture {
  const N = 256;
  const base = guardado('cepillado', () => {
    const r = azar(53);
    const v = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      const fila = 0.3 + r() * 0.22;
      for (let x = 0; x < N; x++) v[y * N + x] = fila + r() * 0.05;
    }
    return mapaGris(v, N);
  });
  return repetida(base, 1 / escala);
}

/** Copia de una textura con otra repetición (comparte la imagen). */
export function repetida<T extends THREE.Texture>(t: T, rx: number, ry = rx): T {
  const c = t.clone() as T;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

/** Calcomanía de texto sobre fondo transparente (por ejemplo, lo impreso en una placa trasera). */
export function texturaCalco(lineas: string[], opciones: { ancho?: number; alto?: number; color?: string; peso?: number; espaciado?: number } = {}): THREE.CanvasTexture {
  const { ancho = 1024, alto = 384, color = '#d4d6d8', peso = 800, espaciado = 0.04 } = opciones;
  const [c, g] = lienzo(ancho, alto);
  g.fillStyle = color;
  g.textBaseline = 'alphabetic';
  const tam = (alto / lineas.length) * 0.78;
  g.font = `${peso} ${Math.round(tam)}px "Segoe UI", "Arial Black", Arial, sans-serif`;
  const conEspacio = g as CanvasRenderingContext2D & { letterSpacing?: string };
  conEspacio.letterSpacing = `${Math.round(tam * espaciado)}px`;
  lineas.forEach((l, i) => g.fillText(l, 0, (alto / lineas.length) * (i + 1) - tam * 0.14));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Tapa del cubo de un ventilador P12 (ARCTIC): disco gris granulado con un aro blanco que entra en cuatro muescas
 * cuadradas, arriba, abajo y a los lados. Sin el logo de la marca.
 */
export function texturaTapaP12(): THREE.CanvasTexture {
  return guardado('tapa-p12', () => {
    const N = 512;
    const [c, g] = lienzo(N, N);
    const r = azar(83);
    g.fillStyle = '#34363a';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.18)';
      g.fillRect(r() * N, r() * N, 2, 2);
    }
    const m = N / 2;
    const R = N * 0.4;
    const ancho = 0.2; // medio ancho angular de cada muesca
    const hondo = N * 0.07;
    g.strokeStyle = '#e6e7e9';
    g.lineWidth = N * 0.022;
    g.lineJoin = 'miter';
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      // Arco hasta la muesca y la muesca: entra, cruza y vuelve a salir
      g.arc(m, m, R, a + ancho, a + Math.PI / 2 - ancho);
      const b = a + Math.PI / 2;
      const p = (rad: number, ang: number) => [m + Math.cos(ang) * rad, m + Math.sin(ang) * rad] as const;
      g.lineTo(...p(R - hondo, b - ancho * 0.92));
      g.lineTo(...p(R - hondo, b + ancho * 0.92));
      g.lineTo(...p(R, b + ancho));
    }
    g.closePath();
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
}

/** Tapa del cubo de un ventilador: disco negro granulado, aro claro partido y dos marcas triangulares. Sin logos. */
export function texturaTapaVentilador(): THREE.CanvasTexture {
  return guardado('tapa-ventilador', () => {
    const N = 512;
    const [c, g] = lienzo(N, N);
    const r = azar(71);
    g.fillStyle = '#121315';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.25)';
      g.fillRect(r() * N, r() * N, 2, 2);
    }
    const m = N / 2;
    // Aro partido cerca del borde
    g.strokeStyle = '#c9ccd0';
    g.lineWidth = N * 0.018;
    for (const [a0, a1] of [[-1.35, -0.25], [0.25, 1.35], [1.8, 2.9], [3.4, 4.5]] as const) {
      g.beginPath();
      g.arc(m, m, N * 0.4, a0, a1);
      g.stroke();
    }
    // Triángulo naranja arriba y triángulo rojo hueco abajo
    g.fillStyle = '#e8a33a';
    g.beginPath();
    g.moveTo(m - N * 0.035, N * 0.06);
    g.lineTo(m + N * 0.035, N * 0.06);
    g.lineTo(m, N * 0.12);
    g.closePath();
    g.fill();
    g.strokeStyle = '#c9412f';
    g.lineWidth = N * 0.01;
    g.beginPath();
    g.moveTo(m - N * 0.035, N * 0.94);
    g.lineTo(m + N * 0.035, N * 0.94);
    g.lineTo(m, N * 0.88);
    g.closePath();
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
}

/**
 * Chapa perforada para mallas (frente y techo del chasis, fuente): mapa de transparencia en grises (blanco = chapa,
 * negro = agujero) que se repite sin costura. `hexagonal` dibuja un panal; si no, agujeros redondos en tresbolillo.
 * `porTile` es cuántos agujeros entran a lo ancho de una repetición y `abierto`, la fracción de agujero. De lejos, el promedio deja ver a través a medias,
 * como una malla de verdad.
 */
export function mapaPerforado(tipo: 'redondo' | 'hexagonal', porTile = 8, abierto = 0.62): THREE.CanvasTexture {
  return guardado(`perforado-${tipo}-${porTile}-${abierto}`, () => {
    const N = 256;
    const [c, g] = lienzo(N, N);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#000000';
    const paso = N / porTile;
    if (tipo === 'redondo') {
      // Filas a medio paso de altura, corridas medio paso: el tile cierra con un número par de filas
      const filas = porTile * 2;
      const dy = N / filas;
      // Cada agujero ocupa paso × dy de chapa: el radio sale de la fracción abierta (hasta casi tocarse)
      const r = Math.min(paso * 0.34, Math.sqrt((abierto * paso * dy) / Math.PI));
      for (let f = -1; f <= filas; f++) {
        for (let k = -1; k <= porTile; k++) {
          g.beginPath();
          g.arc(k * paso + (f % 2 ? paso / 2 : 0), f * dy, r, 0, Math.PI * 2);
          g.fill();
        }
      }
    } else {
      // Panal: hexágonos con la punta arriba; dos filas por paso vertical (el tile no es cuadrado: se escala en y)
      const filas = porTile * 2;
      const dy = N / filas;
      const r = (paso / Math.sqrt(3)) * Math.sqrt(abierto);
      for (let f = -1; f <= filas; f++) {
        for (let k = -1; k <= porTile; k++) {
          const cx = k * paso + (f % 2 ? paso / 2 : 0);
          const cy = f * dy;
          g.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 6 + (i * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r * ((dy * 2) / (paso * Math.sqrt(3)));
            if (i) g.lineTo(px, py);
            else g.moveTo(px, py);
          }
          g.closePath();
          g.fill();
        }
      }
    }
    return texturaDatos(c);
  });
}

/**
 * Funda trenzada de un cable: mapa de normales con dos hilos cruzados a ±45°, que pasan uno sobre otro. Con UV donde
 * una unidad mide lo mismo a lo largo y alrededor del cable (geometriaTubo las ajusta así).
 */
export function mapaTrenzado(): THREE.CanvasTexture {
  return guardado('trenzado', () => {
    const N = 128;
    const k = 4; // hilos por repetición en cada sentido
    const alt = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const a = ((x + y) / N) * k;
        const b = ((x - y + N) / N) * k;
        const ia = Math.floor(a);
        const ib = Math.floor(b);
        const pa = Math.sin((a - ia) * Math.PI);
        const pb = Math.sin((b - ib) * Math.PI);
        // Tejido de canasta: en celdas alternas va arriba un hilo o el otro
        const arribaA = (ia + ib) % 2 === 0;
        alt[y * N + x] = arribaA ? 0.55 + pa * 0.45 - pb * 0.1 : 0.55 + pb * 0.45 - pa * 0.1;
      }
    }
    return mapaNormales(alt, N, 3.2);
  });
}

/** Madera clara del escritorio: vetas largas a lo largo de u, con nudos suaves. Color (sRGB) que se repite. */
export function texturaMadera(): THREE.CanvasTexture {
  return guardado('madera', () => {
    const W = 1024;
    const H = 256;
    const [c, g] = lienzo(W, H);
    const r = azar(97);
    const ondas = ruido(256, 8, 101);
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        // Las vetas se ondulan apenas con un ruido que se repite (sin costura en u ni en v)
        const o = ondas[(y % 256) * 256 + Math.floor((x / W) * 256)]!;
        const v = y / H + o * 0.08;
        const veta = Math.sin(v * Math.PI * 2 * 22 + Math.sin((x / W) * Math.PI * 2 * 2) * 1.2);
        const fina = Math.sin(v * Math.PI * 2 * 90) * 0.5;
        const t = 0.5 + veta * 0.22 + fina * 0.07 + (r() - 0.5) * 0.05;
        const i = (y * W + x) * 4;
        img.data[i] = 182 - t * 40;
        img.data[i + 1] = 144 - t * 38;
        img.data[i + 2] = 104 - t * 32;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });
}

/** Etiqueta con fondo propio (no transparente): `dibujar` pinta sobre un canvas de ancho × alto. */
export function texturaDibujada(clave: string, ancho: number, alto: number, dibujar: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  return guardado(clave, () => {
    const [c, g] = lienzo(ancho, alto);
    dibujar(g, ancho, alto);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
}

/**
 * Copia de una chapa perforada (mapaPerforado) repetida para cubrir ancho × alto cm (UV de 0 a 1), con agujeros cada
 * `pasoCm`. En el panal el tile es √3 veces más alto que ancho.
 */
export function perforadoEn(tipo: 'redondo' | 'hexagonal', anchoCm: number, altoCm: number, pasoCm: number, porTile = 8, abierto = 0.62): THREE.CanvasTexture {
  const tile = porTile * pasoCm;
  return repetida(mapaPerforado(tipo, porTile, abierto), anchoCm / tile, altoCm / (tipo === 'hexagonal' ? tile * Math.sqrt(3) : tile));
}
