// Texturas hechas en código (canvas): pines del socket, tapete antiestático, cartón, rótulos y etiquetas (el PCB de la
// placa está en placa.ts). No se carga ninguna imagen externa.
import * as THREE from 'three';

export function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D no disponible');
  return [c, g];
}

export function textura(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Generador pseudoaleatorio con semilla (siempre el mismo dibujo). */
export function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Campo de pines dorados del socket (LGA). */
export function texturaPines(): THREE.CanvasTexture {
  const N = 512;
  const [c, g] = lienzo(N, N);
  g.fillStyle = '#2a2418';
  g.fillRect(0, 0, N, N);
  const paso = N / 44;
  for (let i = 0; i < 44; i++) {
    for (let j = 0; j < 44; j++) {
      if (i > 15 && i < 28 && j > 15 && j < 28) continue; // centro sin pines
      g.fillStyle = (i + j) % 2 ? '#d9b65a' : '#caa64c';
      g.fillRect(i * paso + paso * 0.3, j * paso + paso * 0.3, paso * 0.4, paso * 0.4);
    }
  }
  return textura(c);
}

/** Tapete antiestático: gris azulado con cuadrícula fina. */
export function texturaTapete(): THREE.CanvasTexture {
  const N = 1024;
  const [c, g] = lienzo(N, N);
  g.fillStyle = '#4b5a68';
  g.fillRect(0, 0, N, N);
  g.strokeStyle = 'rgba(255,255,255,0.07)';
  g.lineWidth = 2;
  for (let i = 0; i <= N; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, N);
    g.moveTo(0, i);
    g.lineTo(N, i);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,0.13)';
  g.lineWidth = 3;
  for (let i = 0; i <= N; i += 256) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, N);
    g.moveTo(0, i);
    g.lineTo(N, i);
    g.stroke();
  }
  return textura(c);
}

/** Tapa de la caja de la placa: cartón oscuro con el nombre de la placa (solo texto, sin logos). */
export function texturaCaja(nombre: string): THREE.CanvasTexture {
  const N = 1024;
  const [c, g] = lienzo(N, N);
  const grad = g.createLinearGradient(0, 0, N, N);
  grad.addColorStop(0, '#2a3036');
  grad.addColorStop(1, '#1b1f24');
  g.fillStyle = grad;
  g.fillRect(0, 0, N, N);
  g.strokeStyle = 'rgba(255,255,255,0.06)';
  g.lineWidth = 3;
  for (let i = -N; i < N * 2; i += 46) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + N, N);
    g.stroke();
  }
  g.fillStyle = '#e6e9ec';
  g.font = '700 64px "Segoe UI", Arial, sans-serif';
  g.fillText(nombre, 70, N - 110);
  return textura(c);
}

/** Etiqueta blanca del SSD con su nombre. */
export function texturaEtiqueta(texto: string): THREE.CanvasTexture {
  const [c, g] = lienzo(512, 128);
  g.fillStyle = '#eef0f2';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#20242a';
  g.font = '700 44px "Segoe UI", Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(texto, 24, 64);
  return textura(c);
}

/** Malla metálica del chasis: chapa oscura con agujeros en tresbolillo. */
export function texturaMalla(): THREE.CanvasTexture {
  const N = 256;
  const [c, g] = lienzo(N, N);
  g.fillStyle = '#2a2d31';
  g.fillRect(0, 0, N, N);
  g.fillStyle = '#0b0c0e';
  const paso = 16;
  for (let y = 0; y < N + paso; y += paso) {
    for (let x = 0; x < N + paso; x += paso) {
      const dx = (y / paso) % 2 ? paso / 2 : 0;
      g.beginPath();
      g.arc(x + dx, y, paso * 0.32, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Rótulo de texto claro sobre fondo oscuro (nombre de la fuente o de la tarjeta gráfica). */
export function texturaRotulo(texto: string, ancho = 1024, alto = 192): THREE.CanvasTexture {
  const [c, g] = lienzo(ancho, alto);
  g.fillStyle = '#17181b';
  g.fillRect(0, 0, ancho, alto);
  g.fillStyle = '#e8eaed';
  g.font = `700 ${Math.round(alto * 0.42)}px "Segoe UI", Arial, sans-serif`;
  g.textBaseline = 'middle';
  g.fillText(texto, alto * 0.3, alto / 2);
  return textura(c);
}

/** Grabado láser sobre el procesador. */
export function texturaGrabado(lineas: string[]): THREE.CanvasTexture {
  const [c, g] = lienzo(512, 512);
  g.fillStyle = '#b8bcc1';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(60,64,70,0.75)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lineas.forEach((l, i) => {
    g.font = `${i === 0 ? 700 : 500} ${i === 0 ? 52 : 40}px "Segoe UI", Arial, sans-serif`;
    g.fillText(l, 256, 220 + i * 64);
  });
  return textura(c);
}
