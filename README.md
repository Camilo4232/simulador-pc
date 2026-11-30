# Simulador de armado de PC — Estación de trabajo para diseño gráfico

Simulador propio para la sustentación del proyecto de **Arquitectura de Computadores** (Ingeniería de Sistemas,
Universidad de Boyacá, Tunja). Docente: Jairzinio Barón Rodríguez. Integrantes: Camilo Andrés Ortiz González,
Esteban Cuervo y Juan David López.

El simulador hace cinco cosas:

1. Muestra el **armado paso a paso** (15 pasos) con nuestras piezas exactas.
2. **Valida la compatibilidad** (10 reglas) y explica por qué cada pieza encaja o no.
3. Calcula el **consumo eléctrico** y el **presupuesto** en pesos colombianos.
4. Simula el **primer encendido y la BIOS**, incluido activar el perfil EXPO de la RAM.
5. Sirve para **responder preguntas** de los jurados: la ficha de cada pieza trae la justificación.

Todos los datos técnicos y los precios salen de `SIMULADOR_SPEC.md`. El simulador no inventa ningún valor: lo que el
documento no dice aparece como "No especificado".

## Cómo instalar y ejecutar

Requisito: **Node.js 20 o superior**.

```
npm install
npm run dev      # servidor de desarrollo (abre la dirección que muestra la consola)
npm run test     # pruebas unitarias (Vitest)
npm run build    # genera dist/index.html
```

## Cómo abrirlo sin internet

`npm run build` genera **un solo archivo**, `dist/index.html`, con todo el código y los estilos adentro. No necesita
servidor ni internet:

1. Copia `dist/index.html` a una memoria USB o al computador del salón.
2. Ábrelo con **doble clic** (Edge, Chrome o Firefox).

Atajos útiles en la sustentación:

- **P**: modo presentación (letra más grande, se ocultan los paneles secundarios).
- **← →**: paso anterior o siguiente en el armado guiado, o pestaña anterior o siguiente en el resto. Funciona con un
  presentador inalámbrico.
- **Esc**: cancela la pieza elegida.
- **"Completar automáticamente"**: anima todos los pasos, por si falta tiempo.
- La dirección también puede abrir el simulador ya avanzado. Por ejemplo, `index.html#armado-guiado-12` abre el armado
  hecho hasta el paso 12, y `index.html#compatibilidad-libre` abre la compatibilidad en el modo libre. Si se agrega
  `-p` al final, abre en modo presentación.

## Cómo se usa

- **Modo guiado**: los 15 pasos en orden, solo con las piezas del diseño. Cada paso dice qué hacer, por qué y el error
  común. Solo se resaltan las zonas del paso actual.
- **Modo libre**: cualquier orden, con las cuatro **piezas de prueba** de la sección 4.4 para mostrar los errores de
  compatibilidad:
  - la CPU Intel (socket LGA 1851);
  - la RAM DDR4;
  - el disipador de 175 mm;
  - la fuente de 450 W.
- **Arrastrar y soltar** funciona con mouse y pantalla táctil.
- **Alternativa sin arrastre**: clic en la pieza y luego clic en la zona. Con el teclado: Tab hasta la pieza, Enter,
  Tab hasta la zona y Enter. El armado completo se puede hacer solo con el teclado o solo con el mouse.

## Arquitectura del proyecto

**`src/data/`: los datos del documento, sin lógica.**
- `componentes.ts` es el catálogo de la sección 4. Trae las 14 piezas con referencia, especificaciones, precio, tienda,
  otra cotización y justificación, y las 4 piezas de prueba.
- `pasos.ts` tiene los 15 pasos de la sección 6 y los checklists de los pasos 14 y 15.
- `presupuesto.ts` tiene los bloques A–D y los valores fijos de la sección 8 (matrícula, Adobe).
- `consumo.ts` tiene la reserva de 60 W y la mejora a RTX 5060 Ti de la sección 7.

Si un precio cambia, se corrige solo aquí y todo lo demás se recalcula.

**`src/logic/`: los cálculos y las reglas, en TypeScript puro (sin interfaz).** Por eso se pueden probar con pruebas
automáticas.
- `formato.ts` da el formato colombiano: `$1.079.000`, `0,45`, `54,5 %`.
- `presupuesto.ts` **calcula** los subtotales y totales sumando el catálogo; no los escribe a mano.
- `consumo.ts` calcula los 293 W y la carga de la fuente (0,45).
- `compatibilidad.ts` implementa las 10 reglas de la sección 5 con sus advertencias. Cada regla devuelve requisito,
  valor, estado (cumple, advertencia, incompatible o pendiente) y explicación.
- `armado.ts` es el "motor" del simulador:
  - guarda qué pieza está en qué lugar, qué cables están conectados y qué acciones se hicieron;
  - define las tareas de cada paso;
  - valida cada movimiento: por ejemplo, no deja soltar la CPU sin levantar la palanca ni sin alinear el triángulo;
  - produce la secuencia de "Completar automáticamente".

**`src/components/`: piezas de interfaz reutilizables.**
- `escenas/` tiene los dibujos SVG hechos en código:
  - `MesaDeTrabajo` (la placa vista desde arriba), `Chasis` (vista lateral), `Escritorio` (periféricos) y `Bios`
    (POST, entrenamiento de memoria, BIOS con EXPO y "Sistema listo");
  - `zonas.ts`, con las coordenadas de cada ranura y conector, y `Escena`, que pone encima del dibujo las zonas donde se
    sueltan las piezas.
- El resto son el inventario arrastrable, las fichas de componentes, las etiquetas de estado y los checklists.

Son esquemas, no a escala, y no usan imágenes externas ni logos: las marcas van solo como texto.

**`src/views/`: una vista por pestaña.** Inicio, Armado, Componentes, Compatibilidad, Consumo, Presupuesto y Encendido.
Cada vista toma los datos y la lógica y los muestra. `App.tsx` tiene:
- las pestañas;
- el estado del armado, compartido, así que la pestaña Compatibilidad muestra en vivo lo que está instalado;
- el teclado: P, flechas y Esc.

**`src/tests/`: pruebas automáticas (Vitest).** Comprueban lo que exige la sección 11:
- los totales exactos del presupuesto;
- los 293 W, la carga de 0,45 y los 328 W con la RTX 5060 Ti;
- que cada pieza de prueba quede incompatible en su regla;
- las advertencias;
- que el diseño completo cumpla las 10 reglas;
- el formato colombiano;
- además, que "Completar automáticamente" termine los 15 pasos y que cada error del armado se detecte.

**Herramientas.**
- Vite + React + TypeScript en modo estricto.
- `@dnd-kit/core` para arrastrar y soltar.
- `vite-plugin-singlefile` para el archivo único.
- CSS plano con variables (`src/estilos.css`): blanco, negro y grises; el color solo marca estados (verde cumple, rojo
  incompatible, ámbar advertencia).

## Nota sobre un dato del documento

En la sección 8, la cuenta de coherencia compara con "un semestre de matrícula de **Diseño Industrial** (Javeriana,
2026)", pero el perfil del proyecto es un estudiante de **diseño gráfico**. El simulador lo muestra tal como está en el
documento. Conviene revisarlo antes de la sustentación.
