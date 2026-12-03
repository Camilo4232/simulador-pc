# Avisos de terceros

El simulador usa código de otras personas en estos puntos. Cada uno se auditó antes de usarlo.

## PC Anatomy

- Origen: <https://github.com/Yoosseph/pc-anatomy> (commit `485a649`, 2026-11-25).
- Qué se tomó:
  - La idea y la forma de la función `bladeGeometry`, que arma un aspa de ventilador como una superficie barrida con
    comba, ángulo de ataque y grosor. Está adaptada en `geometriaAspa` de `src/components/escena3d/aspas.ts`, con
    parámetros para cada ventilador (las aspas de la tarjeta gráfica y las del disipador).
  - El esquema de luz de estudio de `lib/stage-runtime.ts`: colores y direcciones de la luz principal, el contraluz, el
    rebote y el cielo, el entorno de sala y el tono ACES. Está en `src/components/escena3d/iluminacion.ts`, con
    intensidades propias, la luz principal más alta y las luces girando con la cámara.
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

## three.js

- La oclusión ambiental (`src/components/escena3d/oclusion.ts`) usa `GTAOPass` y `OutputPass` de
  `three/examples/jsm/postprocessing`, sin cambios. Vienen en el mismo paquete `three` que ya usa el simulador (MIT,
  <https://github.com/mrdoob/three.js/blob/dev/LICENSE>), así que no se instaló nada nuevo.

## Fichas de las piezas

Las fotos y planos de los fabricantes se usaron solo como referencia para medir: no hay fotos ni logos de las marcas
dentro del simulador.

- MSI GeForce RTX 5060 8G Shadow 2X OC: ficha técnica pública
  (<https://storage-asset.msi.com/datasheet/vga/ca/GeForce-RTX-5060-8G-SHADOW-2X-OC.pdf>).
- ARCTIC Freezer 36: ficha técnica (<https://www.arctic.de/media/6b/50/57/1709195123/Spec_Sheet_Freezer_36_EN.pdf>) y
  plano a escala 1:2 (<https://support.arctic.de/products/freezer-36r4/techdocs/Freezer%2036%20-%202D%20Drawing.pdf>).
- ASUS PRIME B850M-A WIFI: plano de la placa del manual del fabricante, sección 1.2 "Motherboard layout"
  (<https://gzhls.at/blob/ldb/f/c/5/e/1c2b14c5f2818eeadefee9505aa38a0a548f.pdf>), la página del producto
  (<https://www.asus.com/motherboards-components/motherboards/prime/prime-b850m-a-wifi/>) y una foto de producto
  (<https://c1.neweggimages.com/ProductImageCompressAll1280/13-119-761-01.jpg>) para lo que el plano no dibuja: el
  disipador de los VRM, los condensadores y los adornos de la serigrafía. La placa del simulador no lleva logos.
- KLEVV URBANE V RGB DDR5: medidas del fabricante (138,95 × 42,5 × 8,2 mm) y fotos de la reseña de TechPowerUp
  (<https://www.techpowerup.com/review/klevv-urbane-v-ddr5-7600-32-gb-cl36/>) para la forma del disipador. El módulo del
  simulador no lleva el logo de la marca.
- AMD Ryzen 5 9600X: medidas del formato AM5 (40 × 40 mm) y la foto de la reseña de TechPowerUp
  (<https://www.techpowerup.com/review/amd-ryzen-5-9600x/>) para el contorno del IHS y dónde va lo impreso. La CPU del
  simulador no lleva los logos de AMD ni de Ryzen, y los números de lote son inventados.
- Kingston NV3: formato M.2 2280 (22 × 80 mm) y fotos de la reseña de TechPowerUp
  (<https://www.techpowerup.com/review/kingston-nv3/2.html>) para dónde van los chips, los puntos de prueba y la
  etiqueta. La etiqueta del simulador lleva solo texto: sin el logo de la marca ni los sellos de certificación, y con
  números de parte y de serie inventados.
- Corsair CX650: medidas del fabricante (150 × 86 × 125 mm) y las fotos de producto de Corsair
  (<https://www.corsair.com/ww/en/p/psu/cp-9020278-na/cx-series-cx650-650-watt-80-plus-bronze-atx-power-supply-cp-9020278-na>)
  para el panel de atrás, la rejilla del ventilador, los rebordes de la carcasa y la calcomanía. La fuente del simulador
  no lleva el logo de la marca ni los sellos de certificación: en la calcomanía, la marca va solo como texto en una letra
  común, y la etiqueta de datos lleva solo los valores de salida y un código inventado.
- Corsair FRAME 4000D RS: medidas del fabricante (487 × 239 × 486 mm) y las fotos de la reseña de TechPowerUp
  (<https://www.techpowerup.com/review/corsair-frame-4000d/>) para el marco frontal, el patrón de agujeros en Y, la
  barra de puertos, el panel trasero, la bandeja y los ventiladores RS120. Las fotos se usaron solo para medir; el
  chasis del simulador no lleva el logo de la marca y el patrón de agujeros está dibujado en código.
- ASUS ProArt PA278QGV: medidas de la ficha técnica de ASUS y las fotos de producto de su página
  (<https://www.asus.com/us/displays-desktops/monitors/proart/proart-display-pa278qv-gen2-pa278qgv/>) para el perfil,
  la espalda, los puertos, los botones y el soporte. Las fotos se usaron solo para medir; el monitor del simulador no
  lleva el logo de la marca ni el nombre de la línea.
- Logitech MK540 Advanced: medidas de la ficha de Logitech (teclado de 457,3 × 193,5 × 24 mm y mouse de 111,5 ×
  61,8 × 39,2 mm, <https://www.logitech.com/content/dam/logitech/en/business/pdf/mk540-advanced-wireless-combo-data-sheet.pdf>)
  y las fotos de producto de su página
  (<https://www.logitech.com/en-us/shop/p/mk540-advanced-wireless-keyboard-mouse>) para la posición de cada
  tecla, el perfil en cuña, la franja de botones y la silueta del mouse. Las fotos se usaron solo para medir. El teclado
  y el mouse del simulador no llevan el logo de la marca; las leyendas son de la distribución de Latinoamérica y los
  íconos están dibujados en código.
- Wacom One M (CTC6110WL): medidas de la hoja de datos de Wacom (252 × 181 × 8 mm, área activa de 216 × 135 mm,
  <https://estore.wacom.com/media/sebwite/productdownloads//6/6/661399_wacomone_factsheet_en_tablet.pdf>), el orden de
  las partes del canto según el manual (<https://101.wacom.com/userhelp/en/Features_WacomOneS-M.htm>) y la foto oficial
  de arriba publicada en la reseña de Chrome Unboxed
  (<https://chromeunboxed.com/wacom-one-m-2023-review-the-wireless-wonder-for-aspiring-chromebook-artists/>) para la
  grilla de cruces, la luz, el borde blanco, la presilla y el lápiz. Las fotos se usaron solo para medir; la tableta del
  simulador no lleva el logo de la marca.
- UPS Wattana ST-U-1200 Ultra: medidas de la ficha de Castor Data (15,5 × 33,5 × 21,5 cm,
  <https://www.castordata.com.co/shop/st-u-1200-ultra-ups-interactiva-wattana-1200va-110vac-7046>) y las fotos de
  producto de Clones y Periféricos (frente, atrás y costado,
  <https://clonesyperifericos.com/comprar/ups-wattana-interactiva-st-u-1200-ultra/>) para la forma, las luces, el
  botón, los hoyuelos, las ranuras, el ventilador, los puertos y las tomas. Las fotos se usaron solo para medir; la UPS
  del simulador no lleva el logo de la marca, que va solo como texto.
