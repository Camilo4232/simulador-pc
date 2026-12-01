// Texturas hechas en código (canvas): PCB con pistas y serigrafía, pines del socket, tapete antiestático y cartón.
// No se carga ninguna imagen externa. Los textos de serigrafía son solo nombres que trae el documento.
import * as THREE from 'three';
import { PLACA_CM } from './medidas';

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D no disponible');
  return [c, g];
}

function textura(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Generador pseudoaleatorio con semilla (siempre el mismo dibujo). */
function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Serigrafía: texto, posición en cm de la placa (x a la derecha, z hacia el usuario). */
export interface Rotulo {
  texto: string;
  x: number;
  z: number;
  tam?: number;
  giro?: number;
}

/** PCB oscuro con pistas, vías y la serigrafía dada. */
export function texturaPcb(rotulos: Rotulo[]): THREE.CanvasTexture {
  const N = 2048;
  const [c, g] = lienzo(N, N);
  const px = (cm: number) => ((cm + PLACA_CM / 2) / PLACA_CM) * N;
  g.fillStyle = '#14181c';
  g.fillRect(0, 0, N, N);
  // Variación suave del laminado
  const grad = g.createRadialGradient(N * 0.4, N * 0.35, 50, N * 0.5, N * 0.5, N * 0.8);
  grad.addColorStop(0, 'rgba(40,48,56,0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, N, N);
  // Pistas: tramos rectos con quiebres a 45°
  const r = azar(7);
  g.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    let x = r() * N;
    let y = r() * N;
    g.strokeStyle = r() < 0.5 ? 'rgba(46,56,64,0.9)' : 'rgba(34,42,49,0.9)';
    g.lineWidth = 1.5 + r() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      const largo = 40 + r() * 220;
      const dir = Math.floor(r() * 8) * (Math.PI / 4);
      x += Math.cos(dir) * largo;
      y += Math.sin(dir) * largo;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // Vías
  for (let i = 0; i < 900; i++) {
    g.fillStyle = 'rgba(120,128,136,0.55)';
    g.beginPath();
    g.arc(r() * N, r() * N, 2 + r() * 2, 0, Math.PI * 2);
    g.fill();
  }
  // Serigrafía
  g.fillStyle = '#c9cfd6';
  g.textBaseline = 'middle';
  for (const t of rotulos) {
    g.save();
    g.translate(px(t.x), px(t.z));
    g.rotate(t.giro ?? 0);
    g.font = `600 ${Math.round((t.tam ?? 0.42) * (N / PLACA_CM))}px "Segoe UI", Arial, sans-serif`;
    g.fillText(t.texto, 0, 0);
    g.restore();
  }
  // Borde
  g.strokeStyle = 'rgba(160,168,176,0.5)';
  g.lineWidth = 6;
  g.strokeRect(3, 3, N - 6, N - 6);
  return textura(c);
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
