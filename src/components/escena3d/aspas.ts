// Aspas de ventilador hechas en código, para todas las piezas (tarjeta gráfica, disipador, chasis).
import * as THREE from 'three';

/*! geometriaAspa adapta bladeGeometry de PC Anatomy (https://github.com/Yoosseph/pc-anatomy).
 * MIT License. Copyright (c) 2026 Yoseph. Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following
 * conditions: The above copyright notice and this permission notice shall be included in all copies or substantial
 * portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */

export interface OpcionesAspa {
  /** Radio donde nace el aspa (el cubo) y radio de la punta, en cm. */
  r0: number;
  r1: number;
  /** Profundidad que ocupa el aspa a lo largo del eje (ángulo de ataque). */
  axial: number;
  /** Medio grosor del aspa en la raíz. */
  grosor: number;
  /** Ángulo que abarca el aspa (cuerda) en la raíz y en la punta, en radianes. */
  cuerda: [number, number];
  /** Ángulo que recorre el aspa desde el cubo hasta la punta. */
  barrido: number;
  /** Curvatura de la sección del aspa, en cm. */
  comba: number;
  /** 1 o −1: hacia dónde se curva el aspa. */
  sentido: 1 | -1;
}

/**
 * Un aspa: superficie barrida, con comba, ángulo de ataque y grosor real, cerrada en sus bordes. La forma está
 * adaptada de `bladeGeometry` de PC Anatomy (Yoseph, licencia MIT, ver AVISOS_DE_TERCEROS.md). El ventilador gira
 * sobre y; el aspa queda en el plano xz.
 */
export function geometriaAspa(o: OpcionesAspa): THREE.BufferGeometry {
  const filas = 16;
  const cols = 8;
  const v: number[] = [];
  const idx: number[] = [];
  for (let lado = 0; lado < 2; lado++) {
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const t = f / (filas - 1);
        const u = c / (cols - 1) - 0.5;
        const cuerda = o.cuerda[0] + (o.cuerda[1] - o.cuerda[0]) * t;
        const radio = o.r0 + t * (o.r1 - o.r0);
        const ang = o.sentido * (o.barrido * Math.pow(t, 1.2) + u * cuerda);
        const comba = Math.cos(u * Math.PI) * o.comba;
        const paso = u * o.axial * (1 - 0.3 * t);
        const piel = o.grosor * (1 - 0.45 * t) * (1 - Math.abs(u) * 0.6);
        v.push(Math.cos(ang) * radio, comba + paso + (lado ? piel : -piel), Math.sin(ang) * radio);
      }
    }
  }
  for (let lado = 0; lado < 2; lado++) {
    for (let f = 0; f < filas - 1; f++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = lado * filas * cols + f * cols + c;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        idx.push(...(lado ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
      }
    }
  }
  const capa = filas * cols;
  for (let f = 0; f < filas - 1; f++) {
    for (const c of [0, cols - 1]) {
      const a = f * cols + c;
      const b = (f + 1) * cols + c;
      idx.push(a, a + capa, b, b, a + capa, b + capa);
    }
  }
  for (let c = 0; c < cols - 1; c++) {
    for (const f of [0, filas - 1]) {
      const a = f * cols + c;
      const b = a + 1;
      idx.push(a, b, a + capa, b, b + capa, a + capa);
    }
  }
  // Con sentido −1 la superficie queda reflejada: se invierte el orden de cada triángulo para que las normales miren
  // hacia afuera
  if (o.sentido < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Las aspas de un rotor, repetidas alrededor del eje y (una malla instanciada). */
export function aspasEnCirculo(geo: THREE.BufferGeometry, mat: THREE.Material, n: number): THREE.InstancedMesh {
  const inst = new THREE.InstancedMesh(geo, mat, n);
  const ayuda = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    ayuda.rotation.set(0, (i * Math.PI * 2) / n, 0);
    ayuda.updateMatrix();
    inst.setMatrixAt(i, ayuda.matrix);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}
