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

## En línea

**<https://camilo4232.github.io/simulador-pc/>** — se abre en cualquier navegador, sin instalar nada ni iniciar sesión.
Es el mismo `dist/index.html`, publicado con GitHub Pages desde la rama `gh-pages` (solo tiene ese archivo y
`.nojekyll`; el código está en `main`). Los enlaces con `#` de abajo también sirven aquí, por ejemplo
`https://camilo4232.github.io/simulador-pc/#armado-guiado-12-p`.

Para publicar una versión nueva: `npm run build`, copiar `dist/index.html` a la rama `gh-pages` (por ejemplo con
`git worktree add ../simulador-pc-pages gh-pages`), hacer commit y `git push origin gh-pages`. GitHub la publica en uno
o dos minutos y el enlace no cambia.

## Cómo instalar y ejecutar

Requisito: **Node.js 20 o superior**.

```
npm install
npm run dev      # servidor de desarrollo (abre la dirección que muestra la consola)
npm run test     # pruebas unitarias (Vitest)
npm run build    # genera dist/index.html
```

## Cómo abrirlo sin internet (respaldo)

`npm run build` genera **un solo archivo**, `dist/index.html`, con todo el código y los estilos adentro. No necesita
servidor ni internet, así que sirve de respaldo si falla la conexión del salón:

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
- **Memoria**: los dos módulos son iguales y cualquiera de las cuatro ranuras (A1, A2, B1, B2) los acepta. Si no
  quedan en A2 y B2, el simulador advierte que con dos módulos el manual indica A2 y B2.
- **Corregir sin reiniciar**: mientras dura su paso, los módulos de memoria, el SSD (hasta fijarlo), la GPU (hasta
  atornillarla) y el cable del monitor se pueden arrastrar otra vez a otro lugar.

## PC armado

La pestaña **PC armado** muestra en 3D el puesto de trabajo completo, tal como queda al terminar los 15 pasos: la
torre con todas sus piezas, el monitor, el teclado y el mouse, la tableta y la UPS. Sirve para responder "¿dónde va
esta pieza?" sin rehacer el armado:

- Elige una pieza en la lista de la izquierda o haz **clic sobre ella en el 3D**. Queda resaltada con una caja ámbar
  (se ve aunque esté tapada), con su nombre encima, y la cámara se acerca a ella.
- El panel de la derecha dice **dónde está**, en qué paso del armado se instala y su ficha (precio y justificación).
- Si la pieza queda tapada, lo que la tapa se oculta mientras está señalada: el disipador al ver el procesador, y los
  disipadores de la M.2 y del procesador al ver el SSD.
- **← →** recorren las piezas una por una (sirve con el presentador inalámbrico) y **Esc** vuelve a la vista general.
- La dirección `index.html#ensamblado` abre directamente esta pestaña.

## Vista 3D

En la pestaña Armado, el botón **2D / 3D** cambia la escena. La vista 3D cubre los 15 pasos:

- **Mesa de trabajo (pasos 1 a 5):** la placa sobre su caja, el socket AM5 con su palanca y placa de carga, el
  procesador con el triángulo dorado, las cuatro ranuras de memoria, las tres M.2 y el Arctic Freezer 36.
- **Chasis (pasos 6 a 11):** el Corsair FRAME 4000D RS abierto, con el panel de vidrio, los separadores, los 3
  ventiladores frontales y las tapas de los slots. La misma placa ya armada se monta parada. También están la Corsair
  CX650 con el ventilador hacia abajo, la RTX 5060 (197 × 120 × 40 mm, del documento), los tornillos, el brazo
  antipandeo y los cables: sueltos, o por detrás de la bandeja después de "Organizar cables".

- **Escritorio (paso 12):** el monitor ProArt de 27", el teclado y el mouse MK540, la Wacom One M y la UPS. La misma
  torre, cerrada y girada para ver su parte trasera, con los puertos de la placa, las salidas de la GPU y el enchufe
  de la fuente. Se enciende con el botón de arriba de la torre.
- **Encendido (pasos 13 a 15):** giran los ventiladores, la memoria enciende su luz y la UPS prende su luz verde de
  línea (en la vista 2D dice "EN LÍNEA"). La BIOS
  real, con sus botones (EXPO, Guardar y salir), se ve dentro de la pantalla del monitor 3D.

- Funciona igual que el 2D: arrastrar la pieza del inventario a la zona verde, o clic en la pieza y clic en la zona.
  Los botones (palanca, rotar, pasta...) son los mismos.
- La cámara se mueve sola al lugar de cada paso. Se gira arrastrando y se acerca con la rueda del mouse.
- Luz de estudio sobre fondo oscuro: una luz principal con sombra suave, un contraluz y un rebote que giran con la
  cámara (la parte de atrás de la torre o de la UPS no queda a oscuras), y oclusión ambiental (GTAO de three.js) que
  oscurece rincones y ranuras. Cuesta menos de 1 ms por cuadro.
- Todo está hecho en código con three.js, sin modelos ni imágenes externas. Las medidas que vienen del documento
  (micro-ATX, 159 mm del Freezer 36, M.2 2280) se respetan; el resto es esquema.
- Si el computador no tiene WebGL, el simulador vuelve solo al 2D. La dirección `index.html#armado-guiado-2d` abre
  directo en 2D.

## Herramientas para agentes de IA (WebMCP)

El simulador ofrece sus acciones como herramientas WebMCP (`document.modelContext`), así un agente de IA puede
armar el PC con las mismas reglas que una persona: `ver_estado`, `ver_piezas`, `colocar`, `accion`,
`completar_tarea`, `siguiente_paso`, `paso_anterior`, `revisar_compatibilidad`, `reiniciar`, `ir_a_pestana` y
`enfocar_camara`. Están en `src/logic/herramientas.ts` y se registran en `src/agente.ts`.

WebMCP todavía es experimental: hoy funciona en Edge o Chrome abiertos con `--enable-features=WebMCP`. En los demás
navegadores el simulador funciona igual, sin las herramientas.

### Servidor MCP (para Claude Code u otro cliente MCP)

`mcp/servidor.mjs` es un servidor MCP propio, sin paquetes. Abre el simulador (`dist/index.html`) en Edge o Chrome
con WebMCP activado, y le ofrece al cliente las 11 herramientas de la página más `captura_pantalla`, que devuelve una
imagen de la escena.

- Con Claude Code, el archivo `.mcp.json` del proyecto lo registra solo; Claude Code pide permiso la primera vez.
  También se puede registrar a mano: `claude mcp add simulador-pc -- node mcp/servidor.mjs`.
- Antes hay que correr `npm run build`. Con `--sin-ventana` abre el navegador sin ventana.
- `node pruebas-navegador/mcp.mjs` lo prueba de punta a punta: `initialize`, lista de herramientas, armar los dos
  primeros pasos, captura y error ante una herramienta que no existe.

## Pruebas

- `npm run test`: pruebas unitarias de la lógica (Vitest). Cubren lo que exige la sección 11 y el armado: los errores,
  las advertencias, la memoria en cualquier ranura y que "Completar automáticamente" termine los 15 pasos.
- `node pruebas-navegador/recorrido.mjs`: arma los 15 pasos en un navegador real (Edge o Chrome sin ventana), con
  arrastres de mouse de verdad. Con `--clic` lo hace solo con clics y con `--teclado` solo con el teclado. Con `--3d`
  hace los 15 pasos sobre la vista 3D (se combina con `--clic`). Antes hay que correr `npm run build`. No instala
  nada: habla con el navegador por su protocolo de depuración. Guarda capturas en `pruebas-navegador/capturas/`.
- `src/tests/herramientas.test.ts` prueba las herramientas WebMCP: que respeten las reglas del armado y que con ellas
  se completen los 15 pasos.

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
  - `Defs` define los materiales que comparten todos los dibujos: degradados metálicos, el PCB con pistas, el plástico
    negro, los pines dorados, las rejillas y las sombras;
  - `Placa` dibuja la placa con todo lo que se le instala. Se dibuja una sola vez y se reutiliza: en la mesa, vista
    desde arriba; en el chasis, la misma a escala;
  - `MesaDeTrabajo` (tapete antiestático, caja y bolsa), `Chasis` (vista lateral), `Escritorio` (periféricos y torre
    por detrás) y `Bios` (POST, entrenamiento de memoria, BIOS con EXPO y "Sistema listo", dentro de un monitor);
  - `zonas.ts`, con las coordenadas de cada ranura y conector, y `Escena`, que pone encima del dibujo las zonas donde se
    sueltan las piezas. Las zonas del chasis se calculan desde las de la placa, así coinciden con el dibujo.
- `escena3d/` tiene la vista 3D: `medidas.ts` (distribución en cm), `texturas.ts` (PCB, pines y tapete dibujados
  en canvas), `modelos.ts` (cada pieza; las modeladas en detalle tienen su archivo: `placa.ts`, `cpu.ts`, `memoria.ts`, `ssd.ts`,
  `freezer.ts`, `gpu.ts`, `fuente.ts` (Corsair CX650), `chasis.ts` (FRAME 4000D RS), `ventilador.ts` (120 mm, para el disipador de prueba) y
  `escritorio.ts` (monitor, teclado y mouse, tableta y UPS)), `acabados.ts` (grano, metal cepillado, chapa perforada,
  funda trenzada y madera, dibujados en canvas), `mundo.ts` (cámara, luces, zonas y animaciones según el estado del armado) y
  `Escena3D.tsx`, que la monta en React.
- `IconoPieza` tiene el ícono de cada pieza (inventario y fichas).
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
- `three` 0.187.0 para la vista 3D (auditado antes de instalarlo: sin dependencias ni scripts de instalación).
- `vite-plugin-singlefile` para el archivo único.
- CSS plano con variables (`src/estilos.css`): negros, blancos y grises con volumen (sombras y degradados); el color
  solo marca estados (verde cumple, rojo incompatible, ámbar advertencia).

**`pruebas-navegador/`: el recorrido completo en un navegador real** (ver "Pruebas"), y la prueba del servidor MCP.

**`mcp/servidor.mjs`: el servidor MCP** que conecta un agente de IA con las herramientas del simulador.

## Nota sobre un dato del documento

En la sección 8, la cuenta de coherencia compara con "un semestre de matrícula de **Diseño Industrial** (Javeriana,
2026)", pero el perfil del proyecto es un estudiante de **diseño gráfico**. El simulador lo muestra tal como está en el
documento. Conviene revisarlo antes de la sustentación.
