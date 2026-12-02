# Avisos de terceros

El simulador usa código de otras personas en estos puntos. Cada uno se auditó antes de usarlo.

## PC Anatomy

- Origen: <https://github.com/Yoosseph/pc-anatomy> (commit `485a649`, 2026-11-25).
- Qué se tomó: la idea y la forma de la función `bladeGeometry`, que arma un aspa de ventilador como una superficie
  barrida con comba, ángulo de ataque y grosor. Está adaptada en `geometriaAspa` de
  `src/components/escena3d/aspas.ts`, con parámetros para cada ventilador (las aspas de la tarjeta gráfica y las del
  disipador).
- No se copió nada más: ni modelos, ni texturas, ni imágenes. El repositorio se leyó sin ejecutarlo.
- Licencia:

```
MIT License

Copyright (c) 2026 Yoseph

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fichas de las piezas

Las fotos y planos de los fabricantes se usaron solo como referencia para medir: no hay fotos ni logos de las marcas
dentro del simulador.

- MSI GeForce RTX 5060 8G Shadow 2X OC: ficha técnica pública
  (<https://storage-asset.msi.com/datasheet/vga/ca/GeForce-RTX-5060-8G-SHADOW-2X-OC.pdf>).
- ARCTIC Freezer 36: ficha técnica (<https://www.arctic.de/media/6b/50/57/1709195123/Spec_Sheet_Freezer_36_EN.pdf>) y
  plano a escala 1:2 (<https://support.arctic.de/products/freezer-36r4/techdocs/Freezer%2036%20-%202D%20Drawing.pdf>).
