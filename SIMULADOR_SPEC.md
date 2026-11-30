# Especificación: Simulador de armado de PC — Estación de trabajo para diseño gráfico

> Documento para Claude Code. Contiene TODO lo necesario para construir el simulador.
> Regla principal: **no inventes datos técnicos ni precios**. Usa solo los valores de este documento.
> Si un dato no está aquí, muéstralo como "No especificado" y avísame.

---

## 1. Contexto

Somos estudiantes de Ingeniería de Sistemas (Universidad de Boyacá, Tunja), asignatura **Arquitectura de Computadores**, docente **Jairzinio Barón Rodríguez**. Integrantes: **Camilo Andrés Ortiz González, Esteban Cuervo y Juan David López**.

Nuestro producto final es el diseño de una **estación de trabajo de escritorio para un estudiante de diseño gráfico de la Pontificia Universidad Javeriana (Bogotá)**. Ya tenemos el documento escrito. Ahora necesitamos un **simulador propio** para la sustentación ante jurados que:

1. Muestre el **armado paso a paso** del PC con nuestras piezas exactas.
2. **Valide la compatibilidad** entre componentes y explique por qué cada pieza encaja o no.
3. Calcule el **consumo eléctrico** y el **presupuesto** en pesos colombianos.
4. Simule el **primer encendido y la BIOS** (incluido activar el perfil EXPO de la RAM).
5. Sirva para **responder preguntas técnicas** de los jurados (por qué se eligió cada componente).

Se proyectará en un salón, posiblemente **sin internet**.

---

## 2. Stack técnico (obligatorio)

- **Vite + React + TypeScript** (modo estricto).
- **CSS plano con variables CSS** (sin Tailwind ni librerías de UI).
- **@dnd-kit/core** para arrastrar y soltar (funciona con mouse y pantalla táctil).
- **Vitest** para pruebas unitarias de la lógica.
- **vite-plugin-singlefile** para que `npm run build` genere **un solo `dist/index.html`** que se abra con doble clic, sin servidor y sin internet.
- Gráficos: **SVG dibujado en código** (componentes React). Nada de imágenes externas, CDNs ni logos de marcas; las marcas van solo como texto.
- Sin backend, sin llamadas de red, sin `localStorage` obligatorio (opcional solo para recordar el modo).
- Prerrequisito: Node.js 20 o superior.

### Estructura sugerida

```
src/
  data/
    componentes.ts        # catálogo con todos los datos de la sección 4
    pasos.ts              # los 15 pasos de armado (sección 6)
    presupuesto.ts        # bloques A–D (sección 8)
  logic/
    compatibilidad.ts     # reglas de la sección 5
    consumo.ts            # cálculo de la sección 7
    presupuesto.ts        # sumas y formato COP
    formato.ts            # formato numérico colombiano
  components/
    escenas/              # SVG: MesaDeTrabajo, Chasis, Escritorio, Bios
    ...
  views/                  # Inicio, Armado, Componentes, Compatibilidad, Consumo, Presupuesto, Encendido
  tests/                  # pruebas Vitest de logic/
```

---

## 3. Estilo visual

- Sobrio y legible en proyector: **blanco, negro y grises**, igual que el documento escrito.
- Colores solo para estados: **verde** = cumple, **rojo** = incompatible, **ámbar** = advertencia.
- Tipografía sans-serif del sistema (`system-ui`). Texto base mínimo de 16 px.
- **Modo presentación** (botón o tecla `P`): letra más grande, se ocultan paneles secundarios, navegación con flechas ← → entre pasos (sirve con un presentador inalámbrico).
- Todo el texto de la interfaz en **español**.

### Formato de números (obligatorio)

Usa el formato colombiano: punto para miles y coma para decimales.

- Pesos: `$1.079.000` (signo `$` pegado, sin decimales). No uses el formato de moneda por defecto de `Intl`, porque agrega un espacio; usa `Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })` y antepón `$`.
- Decimales: `0,45`, `54,5 %`.
- Los cálculos se muestran como texto plano, igual que en el documento: `88 W + 145 W + 60 W = 293 W`.

---

## 4. Catálogo de componentes (datos exactos)

Precios consultados el 21 y 22 de noviembre de 2026 (lista de Speed Logic, salvo que se indique otra tienda).

### 4.1 Torre (bloque A)

| id | Componente | Referencia | Especificaciones | Precio | Otra cotización |
|---|---|---|---|---|---|
| cpu | Procesador | AMD Ryzen 5 9600X | 6 núcleos / 12 hilos, Zen 5, 3,9–5,4 GHz, 32 MB de L3 (+ 6 MB de L2), TDP 65 W, PPT 88 W, socket AM5, soporte oficial DDR5-5600, 28 líneas PCIe 5.0 (4 reservadas al chipset), gráficos integrados Radeon, **no incluye disipador** | $1.079.000 | $1.235.000 en Falabella (vendedor Tauret) |
| cooler | Disipador | Arctic Freezer 36 | Torre, 4 heatpipes de 6 mm de contacto directo, 2 ventiladores P12 de 120 mm en push-pull (200–1.800 rpm), **159 mm de alto**, compatible AM5, incluye pasta MX-6 | $142.000 | Freezer 36-S (un ventilador): $109.000 |
| board | Placa base | ASUS Prime B850M-A WiFi | Socket AM5, chipset B850, **micro-ATX**, 4 ranuras DDR5, ranura PCIe 5.0 ×16 reforzada, 3 ranuras M.2 (M.2_1 PCIe 5.0 ×4; M.2_2 y M.2_3 PCIe 4.0 ×4), Wi-Fi 6E, Bluetooth, LAN 2,5 Gb, USB-C frontal 5 Gbps, BIOS FlashBack, protector de puertos preinstalado | $729.000 | MSI B850M Gaming Plus WiFi 6E: $765.000 |
| ram | Memoria RAM | KLEVV Urbane V RGB 32 GB (2 × 16 GB) | DDR5-6000, perfiles EXPO/XMP, CL30 (30-36-36-76 a 1,35 V), doble canal | $2.075.000 | Corsair Vengeance 2 × 16 GB: $2.159.000 |
| ssd | Almacenamiento | Kingston NV3 1 TB | M.2 2280, PCIe 4.0 ×4 NVMe, lectura 6.000 MB/s, escritura 4.000 MB/s, 320 TBW | $619.000 | Samsung 990 1 TB: $949.000 |
| gpu | Tarjeta gráfica | MSI GeForce RTX 5060 8G Shadow 2X OC | 3.840 núcleos CUDA, 8 GB GDDR7, bus de 128 bits, 28 Gbps, 448 GB/s, interfaz PCIe 5.0 ×16 (usa ×8), boost 2.527 MHz, NVENC 9.ª gen., NVDEC 6.ª gen., AV1, **145 W**, fuente recomendada **550 W**, **1 conector de 8 pines**, salidas 3 × DisplayPort 2.1b + 1 × HDMI 2.1b, **197 × 120 × 40 mm** | $2.199.000 | Gigabyte RTX 5060 Windforce MAX OC: $2.229.000 |
| psu | Fuente de poder | Corsair CX650 | 650 W, 80 PLUS Bronze (hasta 88 % de eficiencia), **125 mm de largo**, garantía de 5 años | $219.000 | Antec G750W 80+ Gold: $335.000 |
| case | Chasis | Corsair FRAME 4000D RS | Media torre, admite ATX y micro-ATX, 3 ventiladores RS120 preinstalados, filtros de polvo frontal/lateral/inferior, **disipador máx. 170 mm**, **GPU máx. 430 mm**, **fuente máx. 220 mm**, 37 mm para cables, brazo antipandeo de GPU, USB-C frontal 20 Gbps (con esta placa funciona a 5 Gbps) | $425.000 | — |

Subtotal A = **$7.487.000**

### 4.2 Periféricos (bloque B), protección y respaldo (bloque C), licencia (bloque D)

| id | Bloque | Componente | Referencia | Especificaciones | Precio | Tienda / otra cotización |
|---|---|---|---|---|---|---|
| monitor | B | Monitor | ASUS ProArt PA278QGV | 27", 2560 × 1440, IPS, 120 Hz, 100 % sRGB, 95 % DCI-P3, ΔE < 2, 10 bits, calibrado de fábrica (Calman Verified), altura ajustable 130 mm, pivote ±90°, entradas DisplayPort 1.4 y HDMI 2.1 | $1.199.000 | Speed Logic · PA278QV (1.ª gen., 75 Hz): $1.189.000 en Falabella |
| tablet | B | Tableta digitalizadora | Wacom One M (CTC6110WL) | Tamaño mediano, Bluetooth o USB, lápiz sin batería | $579.500 | Capital Colombia · XP-Pen Deco Pro MW (Gen 2): $741.500 |
| combo | B | Teclado y mouse | Logitech MK540 | Combo inalámbrico de tamaño completo con teclado numérico | $140.000 | Speed Logic |
| ups | C | UPS | Wattana ST-U-1200 Ultra | Interactiva, 1.200 VA / 600 W | $285.000 | Speed Logic |
| backup | C | Disco de respaldo | Toshiba Canvio Ready 4 TB | Disco externo de 2,5", USB 3.2 Gen 1 (5 Gbit/s) | $729.000 | Speed Logic |
| windows | D | Sistema operativo | Windows 11 Pro 64 bits (DSP) | Licencia OEM permanente | $599.000 | Speed Logic |

Subtotales: B = **$1.918.500** · C = **$1.014.000** · D = **$599.000**

### 4.3 Justificación de cada componente (texto para el panel de información)

Muestra este texto al seleccionar cada pieza. Es lo que respondemos a los jurados.

- **cpu** — Photoshop e Illustrator dependen más de la velocidad por núcleo que de la cantidad de núcleos; a 5,4 GHz el 9600X está en la gama alta de rendimiento por núcleo y cumple el requisito de AVX2/SSE 4.2 de Photoshop 28.x. El Ryzen 7 9700X costaba $370.000 más y su ventaja se nota sobre todo en video y render por CPU. AMD anunció soporte del socket AM5 hasta 2029, y la generación Zen 6 será compatible: se puede cambiar solo el procesador en el futuro. El TDP (65 W) es la referencia térmica; el PPT (88 W) es el límite real de potencia y es el que se usa para calcular la fuente.
- **cooler** — El 9600X no trae disipador. Para un procesador de 88 W máximo, el Freezer 36 está sobredimensionado a propósito: gira lento y es silencioso en jornadas largas.
- **board** — Trae Wi-Fi 6E y Bluetooth (sirve para la tableta y los periféricos), PCIe 5.0 para la GPU y para un SSD, y dos ranuras M.2 libres para crecer. Una placa X870 no aportaría nada útil a este perfil y costaría más.
- **ram** — Illustrator recomienda 16 GB por sí solo, Premiere pide 32 GB para 4K, y el diseñador trabaja con varias aplicaciones abiertas. Dos módulos = doble canal. Velocidad: la oficial del 9600X es DDR5-5600; los 6.000 MT/s se activan con EXPO. Hasta DDR5-6000 el controlador de memoria (UCLK) y la RAM (MCLK) trabajan 1:1; por encima, Zen 5 pasa por defecto a 1:2 y aumenta la latencia. Por eso DDR5-6000 es el punto de equilibrio. Ancho de banda: `6.000 MT/s × 8 bytes × 2 canales = 96.000 MB/s`. Latencia CAS: `30 × 2.000 ÷ 6.000 = 10 ns`. Para ampliar, conviene un kit de 2 × 32 GB y no llenar las cuatro ranuras.
- **ssd** — Un SSD SATA queda limitado a unos 600 MB/s (`6.000 Mb/s × 0,8 ÷ 8 = 600 MB/s` por la codificación 8b/10b); el NV3 lee hasta 6.000 MB/s, unas 10 veces más (`6.000 ÷ 600 = 10`). Se eligió 1 TB porque los 2 TB costaban $540.000 más; los semestres terminados se archivan en el disco externo.
- **gpu** — Photoshop, Illustrator y Premiere usan la GPU para aceleración y exportación. Adobe recomienda 4 GB de memoria de GPU para Illustrator y 8 GB para Premiere. NVIDIA por CUDA, controladores Studio, render de Blender y el codificador NVENC. Ancho de banda: `28 Gbps × 128 bits ÷ 8 = 448 GB/s`. Usa 8 líneas PCIe 5.0, que equivalen en ancho de banda a PCIe 4.0 ×16, así que no pierde rendimiento en la ranura ×16. La RTX 5060 Ti de 16 GB costaba $1.510.000 más (13,7 % del total): queda como mejora futura.
- **psu** — El sistema consume como máximo unos 293 W; con 650 W la fuente trabaja al 45 %, cerca de su mejor eficiencia, y queda margen para una GPU más exigente. Es la pieza que protege a todas las demás: marca reconocida y 5 años de garantía.
- **case** — Buen flujo de aire con 3 ventiladores incluidos, filtros de polvo y espacio de sobra para todas las piezas.
- **monitor** — En diseño gráfico el monitor importa tanto como el procesador: ΔE < 2 y 95 % de DCI-P3 garantizan colores fieles. El pivote permite diagramar páginas en vertical.
- **tablet** — La ilustración y el retoque se hacen con lápiz, no con mouse. Wacom es la referencia de la industria.
- **combo** — El teclado numérico sirve para introducir medidas. Como la tableta hace el trabajo de precisión, no se justifica un mouse premium.
- **ups** — Da los minutos necesarios para guardar el trabajo y apagar ordenadamente ante un corte, y filtra variaciones de voltaje.
- **backup** — Cuatro veces la capacidad interna: copias automáticas y archivo de semestres. Con la nube institucional se cumple la regla 3-2-1.
- **windows** — Photoshop 28.x recomienda Windows 11 24H2 o posterior.

### 4.4 Piezas de prueba (solo en "Modo libre", para demostrar la validación)

Márcalas en la interfaz como **"Pieza de prueba — no forma parte del diseño"**. No tienen precio.

| id | Pieza | Dato que la hace incompatible |
|---|---|---|
| test-cpu-intel | Intel Core Ultra 5 245K | Socket LGA 1851 (la placa es AM5) |
| test-ram-ddr4 | Kit DDR4 2 × 16 GB 3.200 MT/s (genérico) | Tipo DDR4 (la placa solo admite DDR5) |
| test-cooler-alto | Disipador de torre genérico de 175 mm | Altura 175 mm > 170 mm del chasis |
| test-psu-450 | Fuente genérica de 450 W | 450 W < 550 W recomendados para la RTX 5060 |

---

## 5. Reglas de compatibilidad (implementar en `logic/compatibilidad.ts`)

Cada regla devuelve `{ id, nombre, requisito, valor, estado: 'cumple' | 'advertencia' | 'incompatible' | 'pendiente', explicacion }`. Estado `pendiente` = aún no están instaladas las piezas necesarias.

| # | Regla | Requisito | Valor del diseño |
|---|---|---|---|
| 1 | Socket CPU – placa | socket CPU = socket placa | AM5 = AM5 |
| 2 | Memoria – placa | tipo RAM = tipo admitido por la placa | DDR5 = DDR5 |
| 3 | SSD – ranura M.2 | formato M.2 2280 NVMe | NV3 PCIe 4.0 en M.2_1 PCIe 5.0 (compatible hacia atrás) |
| 4 | GPU – ranura | PCIe ×16 | RTX 5060 (PCIe 5.0, usa ×8) en ranura PCIe 5.0 ×16 |
| 5 | Altura del disipador | ≤ 170 mm | 159 mm |
| 6 | Largo de la GPU | ≤ 430 mm | 197 mm |
| 7 | Formato de la placa | el chasis admite micro-ATX | micro-ATX |
| 8 | Largo de la fuente | ≤ 220 mm | 125 mm |
| 9 | Potencia de la fuente | ≥ 550 W (recomendado por el fabricante de la GPU) | 650 W |
| 10 | Monitor – GPU | conectado a una salida de la GPU (DisplayPort o HDMI) | DisplayPort de la GPU → DisplayPort 1.4 del monitor |

Advertencias (no bloquean, pero se explican):

- RAM en A1/B1 en lugar de A2/B2 → "Con dos módulos, el manual indica las ranuras A2 y B2."
- SSD en M.2_2 o M.2_3 → "Funciona, pero el diseño usa la M.2_1 (PCIe 5.0, conectada al procesador)."
- GPU en la ranura PCIe inferior → "Usa la ranura superior PCIe 5.0 ×16."
- Monitor conectado a la salida de video de la placa → "Se usarían los gráficos integrados del procesador; la RTX 5060 no trabajaría."
- Cuatro módulos de RAM → "Con cuatro módulos DDR5 la memoria suele bajar de velocidad."

---

## 6. Pasos de armado (modo guiado)

Escenas:
- **Mesa de trabajo** (pasos 1–5): la placa vista desde arriba, fuera del chasis.
- **Chasis** (pasos 6–11): vista lateral del chasis abierto.
- **Escritorio** (paso 12, conexión de periféricos) y **Encendido** (pasos 12–15).

Dibuja la placa como **representación esquemática** (indícalo en pantalla: "esquema, no a escala"). Zonas: socket AM5, ranuras DIMM A1/A2/B1/B2, M.2_1 (bajo disipador), M.2_2, M.2_3, ranura PCIe ×16 superior, ranura PCIe inferior, conector ATX de 24 pines, conector EPS de 8 pines (esquina superior izquierda), CPU_FAN, CHA_FAN, panel frontal, USB 3, USB-C frontal, audio HD y salidas de video de la placa.

Cada paso tiene: título, instrucción, explicación técnica, error común y condición para completarlo. Solo se resalta la zona activa del paso actual.

| Paso | Título | Acción del usuario en el simulador | Explicación / error común |
|---|---|---|---|
| 1 | Preparar la placa fuera del chasis | Colocar la placa sobre su caja | Nunca sobre la bolsa antiestática: por fuera es conductora. Usar pulsera antiestática o tocar metal sin pintura del chasis. |
| 2 | Instalar el procesador | Levantar la palanca (clic), arrastrar la CPU al socket, alinear el triángulo dorado (rotar si hace falta), bajar la palanca | En AM5 los pines están en el socket; no tocarlos. Si no se alinea el triángulo, el simulador no deja soltarlo. |
| 3 | Instalar la memoria | Arrastrar los dos módulos a A2 y B2 | Doble canal. Advertencia si van en A1/B1. |
| 4 | Instalar el SSD | Retirar el disipador de M.2_1, quitar el plástico de la almohadilla, insertar el SSD en ángulo y fijarlo | Ranura PCIe 5.0 conectada al procesador. |
| 5 | Montar el disipador | Retirar los soportes de plástico de AM5 (conservar la placa trasera metálica), instalar los soportes del Freezer 36, aplicar pasta (gota del tamaño de un grano de arroz), asentar el disipador y conectar a CPU_FAN | Si no se conecta a CPU_FAN, el paso no se completa ("la placa avisaría error de ventilador"). |
| 6 | Preparar el chasis | Retirar los paneles y verificar los separadores para micro-ATX | Pasar desde ahora los cables del panel frontal por detrás de la bandeja. |
| 7 | Montar la placa | Arrastrar la placa (con CPU, RAM, SSD y disipador) al chasis | Los puertos traseros calzan con el protector preinstalado. |
| 8 | Instalar la fuente | Arrastrar la fuente a la parte inferior (ventilador hacia abajo) y conectar: 24 pines → placa, 8 pines EPS → CPU | Mini-tarea de cables: hacer clic en el conector de la fuente y luego en el de la placa. |
| 9 | Conectar el panel frontal | Conectar botón de encendido/LED, USB 3, USB-C, audio HD y los 3 ventiladores a CHA_FAN | Explicar que el USB-C frontal funciona a 5 Gbps con esta placa. |
| 10 | Instalar la tarjeta gráfica | Retirar las tapas de los slots, insertar la GPU en la ranura PCIe ×16 superior, atornillar, conectar el cable PCIe de 8 pines y ajustar el brazo antipandeo | Si se elige la ranura inferior → advertencia. Si falta el cable de 8 pines, no se completa. |
| 11 | Organizar cables y cerrar | Botón "organizar cables" y "cerrar paneles" | Revisar que ningún cable toque las aspas de los ventiladores. |
| 12 | Conectar periféricos y primer encendido | En la escena Escritorio: monitor → DisplayPort **de la GPU**, tableta, combo y torre a la UPS. Luego el botón de encendido | El primer arranque con DDR5 puede tardar unos minutos por el entrenamiento de memoria: no se debe apagar. |
| 13 | BIOS | Ver la pantalla de BIOS simulada, activar EXPO y guardar | Ver sección 9. |
| 14 | Instalar Windows y controladores | Pantalla informativa con checklist: memoria USB con la herramienta oficial de Microsoft, chipset AMD, NVIDIA Studio Driver, Wi-Fi/Bluetooth/LAN de ASUS, Wacom | — |
| 15 | Configurar el monitor y probar | Checklist: DisplayPort a 120 Hz, modo sRGB para web y pantalla, prueba de color en pantalla para impresos, HDR desactivado; HWiNFO + Cinebench u OCCT; CrystalDiskMark; Historial de archivos al disco externo | No mostrar temperaturas ni puntajes inventados. |

**Interacción alternativa al arrastre** (obligatoria, para proyector y teclado): clic en la pieza → clic en la zona destino. Tecla `Esc` cancela.

Botones globales: "Paso anterior", "Paso siguiente", "Reiniciar armado", "Completar automáticamente" (anima todos los pasos; útil si en la sustentación falta tiempo).

---

## 7. Consumo eléctrico (`logic/consumo.ts`)

- Procesador (PPT): 88 W
- Tarjeta gráfica: 145 W
- Placa, memoria, SSD, 5 ventiladores y USB (reserva): 60 W

Mostrar:

```
88 W + 145 W + 60 W = 293 W de consumo máximo estimado
293 W ÷ 650 W = 0,45 → la fuente trabaja al 45 % de su capacidad
```

Interruptor "Simular mejora a RTX 5060 Ti (180 W)": `88 + 180 + 60 = 328 W`, dentro de los 650 W y por encima de los 600 W recomendados para esa tarjeta.

Con la pieza de prueba `test-psu-450`: mostrar en rojo que 450 W < 550 W recomendados.

Barra visual de carga de la fuente y nota: "las fuentes 80 PLUS alcanzan su mejor eficiencia cerca del 50 % de carga".

---

## 8. Presupuesto (`logic/presupuesto.ts`)

| Bloque | Concepto | Valor |
|---|---|---|
| A | Torre | $7.487.000 |
| B | Periféricos (monitor, tableta, teclado y mouse) | $1.918.500 |
| C | Protección y respaldo (UPS y disco externo) | $1.014.000 |
| D | Licencia de Windows 11 Pro | $599.000 |
| A + B + D | **Estación lista para trabajar** | **$10.004.500** |
| A + B + C + D | **Inversión total recomendada** | **$11.018.500** |

Las sumas se **calculan** a partir del catálogo (no se escriben fijas), y una prueba unitaria verifica que den exactamente estos valores.

Mostrar también:

```
A: 1.079.000 + 142.000 + 729.000 + 2.075.000 + 619.000 + 2.199.000 + 219.000 + 425.000 = 7.487.000
B: 1.199.000 + 579.500 + 140.000 = 1.918.500
C: 285.000 + 729.000 = 1.014.000
Total: 7.487.000 + 1.918.500 + 1.014.000 + 599.000 = 11.018.500
```

Coherencia con el perfil (texto fijo, con los cálculos):

```
11.018.500 ÷ 20.220.000 = 0,545 → 54,5 % de un semestre de matrícula de Diseño Industrial (Javeriana, 2026)
11.018.500 ÷ 10 = 1.101.850 pesos por semestre de carrera
```

Costo recurrente aparte: Adobe Creative Cloud Pro para estudiantes, primer año: $793.895 (`19,99 × 12 × 3.309,55`), solo si la universidad no da licencia institucional.

Columna "Otra cotización" para comparar tiendas.

---

## 9. Simulación de encendido y BIOS

Solo se habilita cuando el armado está completo y las reglas 1–10 cumplen.

1. **POST**: líneas que aparecen una por una (CPU detectada, memoria, almacenamiento, GPU).
2. **Entrenamiento de memoria**: mensaje "Entrenando memoria DDR5… (en un equipo real puede tardar unos minutos; no apagar)". En el simulador dura unos 4 segundos.
3. **Pantalla de BIOS** (estilo texto sobre fondo oscuro, inspirada en una BIOS genérica, **sin logos ni copiar la interfaz de ASUS**):
   - Procesador: AMD Ryzen 5 9600X 6-Core
   - Memoria: 32 GB (2 × 16 GB) DDR5 — Velocidad: **perfil JEDEC por defecto** (no muestres un número)
   - Almacenamiento: Kingston NV3 1 TB (M.2_1)
   - Gráficos: NVIDIA GeForce RTX 5060 (PCIe 5.0 ×8)
   - Ventilador CPU_FAN: detectado
   - Opción **EXPO**: Desactivado → el usuario la activa → Velocidad: **DDR5-6000 (EXPO)**, relación UCLK:MCLK **1:1**.
   - Panel lateral con la explicación de la sección 4.3 sobre la velocidad de la RAM y por qué no subir de 6.000 MT/s.
4. "Guardar y salir" → pantalla final "Sistema listo" con el resumen del equipo.

Si el monitor quedó conectado a la placa, el encendido muestra la advertencia de la regla 10 antes de continuar.

No inventes temperaturas, voltajes, puntajes de benchmark ni tiempos reales de arranque.

---

## 10. Vistas (pestañas)

1. **Inicio**: título del proyecto, integrantes, asignatura, docente, universidad, botones "Empezar armado guiado" y "Modo libre".
2. **Armado**: la escena SVG en el centro, el inventario a la izquierda y el panel de información a la derecha (especificaciones, justificación, precio). Arriba, la barra de progreso de los 15 pasos.
3. **Componentes**: tarjetas con todos los datos de la sección 4 (sirve para responder preguntas de los jurados).
4. **Compatibilidad**: la matriz de la sección 5 con estado en vivo según lo instalado.
5. **Consumo**: la sección 7.
6. **Presupuesto**: la sección 8.
7. **Encendido**: la sección 9.

**Modo guiado** = pasos en orden, solo las piezas del diseño. **Modo libre** = cualquier orden, con las piezas de prueba de la sección 4.4 para demostrar errores de compatibilidad.

---

## 11. Pruebas unitarias obligatorias (Vitest)

- Subtotales y totales del presupuesto = exactamente los valores de la sección 8.
- Consumo = 293 W y carga = 0,45; con RTX 5060 Ti = 328 W.
- Cada pieza de prueba produce `incompatible` en la regla correcta (socket, DDR4, altura, potencia).
- RAM en A1/B1, SSD en M.2_2, GPU en ranura inferior y monitor en la placa producen `advertencia`.
- La configuración del diseño completa produce `cumple` en las 10 reglas.
- `formatoCOP(1079000) === '$1.079.000'` y `formatoDecimal(0.45) === '0,45'`.

---

## 12. Cómo trabajar (fases)

Trabaja por fases. Al terminar cada una: ejecuta `npm run test` y `npm run build`, corrige los errores y muéstrame un resumen corto antes de seguir.

1. **Fase 1 — Base y lógica**: proyecto Vite + React + TS, `vite-plugin-singlefile`, Vitest, datos de las secciones 4–8 y lógica con sus pruebas.
2. **Fase 2 — Vistas de datos**: Inicio, Componentes, Compatibilidad, Consumo y Presupuesto, con navegación por pestañas y modo presentación.
3. **Fase 3 — Simulador de armado**: escenas SVG Mesa de trabajo y Chasis, inventario, arrastrar y soltar con @dnd-kit, alternativa de clic, pasos 1–11 y validaciones.
4. **Fase 4 — Periféricos y encendido**: escena Escritorio, paso 12, POST, BIOS con EXPO, pasos 13–15, "Completar automáticamente".
5. **Fase 5 — Pulido**: revisión en una pantalla de 1366 × 768 y en proyector (texto grande), accesibilidad con teclado y un `README.md` en español con:
   - cómo instalar y ejecutar (`npm install`, `npm run dev`, `npm run build`);
   - cómo abrir `dist/index.html` sin internet;
   - la arquitectura del proyecto explicada en un párrafo por carpeta (lo vamos a explicar a los jurados).

Criterios de aceptación finales:

- `npm run build` genera un único `dist/index.html` que funciona con doble clic y sin internet.
- Todas las pruebas pasan.
- Se puede completar el armado guiado de principio a fin solo con el teclado o solo con el mouse.
- Todos los números en formato colombiano y todos los datos idénticos a este documento.
