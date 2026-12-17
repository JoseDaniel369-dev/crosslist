---
name: CrossList
description: Lista de la compra que guía la compra en vivo, presentada como un panel de salidas de paletas.
colors:
  concourse: "#eef0ec"
  concourse-2: "#e3e6e1"
  rule: "#d4d7d1"
  outline: "#7f848b"
  ink: "#16181b"
  ink-2: "#50555c"
  board: "#16181b"
  flap: "#212428"
  flap-top: "#31363c"
  flap-seam: "#0a0b0d"
  flap-ink: "#f5f3ec"
  board-ink-2: "#9a9fa7"
  board-rule: "#33373d"
  board-outline: "#6e737b"
  board-error: "#ff8a7f"
  signal: "#ffc21a"
  on-signal: "#16181b"
  cart: "#2bb673"
  cart-ink: "#13703f"
  missing: "#e5483a"
  missing-ink: "#b3271a"
typography:
  flap:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "47.5px"
    fontWeight: 800
    lineHeight: "58px"
  figure:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
    fontFeature: "'tnum'"
  price:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "'tnum'"
  action:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
  headline:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.25
    fontFeature: "'tnum'"
  title:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
  button:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
  body:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.375
  caption:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  label:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    letterSpacing: "0.08em"
  status:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    letterSpacing: "0.08em"
rounded:
  strip: "4px"
  flap: "5.2px"
  chip: "6px"
  control: "12px"
  toast: "16px"
  primary: "18px"
  board: "22px"
spacing:
  tile-gap: "4px"
  flap-row-gap: "6px"
  stack: "10px"
  thumb-gap: "12px"
  board-inner: "14px"
  gutter: "16px"
  undo-reserve: "57px"
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.action}"
    rounded: "{rounded.primary}"
    height: "68px"
    width: "100%"
  button-minor:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "56px"
  button-undo:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "56px"
  board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.flap-ink}"
    rounded: "{rounded.board}"
    padding: "16px 16px 18px"
  flap-tile:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.flap-ink}"
    typography: "{typography.flap}"
    rounded: "{rounded.flap}"
    height: "58px"
  price-field:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.flap-ink}"
    typography: "{typography.price}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "56px"
  section-chip:
    backgroundColor: "{colors.flap-ink}"
    textColor: "{colors.board}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 8px 4px 6px"
  strip-cell-current:
    backgroundColor: "{colors.signal}"
    rounded: "{rounded.strip}"
    height: "22px"
  strip-cell-done:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.concourse}"
    rounded: "{rounded.strip}"
    height: "22px"
  strip-cell-upcoming:
    backgroundColor: "{colors.concourse}"
    rounded: "{rounded.strip}"
    height: "22px"
  queue-row:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    height: "56px"
  undo-row:
    backgroundColor: "{colors.board}"
    textColor: "{colors.flap-ink}"
    rounded: "{rounded.toast}"
    height: "59px"
  status-later:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.status}"
    rounded: "5px"
    padding: "3px 6px"
---

# Design System: CrossList

## Overview

**Creative North Star: "Panel de salidas"**

El objetivo es el próximo tren. Un vestíbulo claro de azulejo frío rodea un único panel negro mate donde un solo producto se escribe con paletas de aluminio; al pulsar «Al carro», las paletas giran en cascada hacia el siguiente. Todo lo demás (progreso, total, cola, acciones) se lee como la señalética de una estación: cifras condensadas, rejilla de celdas, juntas finas y una tinta amarilla reservada para lo que importa ahora.

La densidad es de pantalla de operación: una columna móvil de 16 px de margen, cada fila con su altura fija y nada que cambie de sitio bajo el dedo. La profundidad no viene de sombras sino del contraste entre el vestíbulo claro y la masa oscura del panel. El tema claro es el de referencia porque la app se usa bajo los fluorescentes del súper; el oscuro conserva el mismo panel sobre un vestíbulo grafito y el alto contraste lo reduce todo a blanco y negro puros.

Rechazos confirmados en la dirección: la lista blanca con casillas y acento verde típica de la categoría, y su contrario, el «modo foco» oscuro con neón. También lo infantil, lo frío, lo recargado y lo lento.

**Key Characteristics:**
- Un único panel oscuro por pantalla; el resto es vestíbulo claro.
- Paletas de dos filas a alto fijo: la letra no cambia de tamaño entre productos.
- Amarillo de panel solo para el objetivo actual y la acción principal.
- Cifras condensadas y tabulares para dinero y progreso.
- Estados siempre con texto e icono, nunca solo color.
- Sin sombras difusas ni degradados decorativos: bordes de 1,5 px y juntas.
- Movimiento corto y mecánico: la cascada entera se asienta en menos de 300 ms.

## Colors

Una paleta de estación: neutros fríos casi sin croma, un negro de panel y una sola tinta saturada, con verde y rojo reservados para estados.

### Primary
- **Amarillo de panel** (`signal`): la acción principal «Al carro», la celda de la sección actual en la tira, el distintivo «Ahora» del aviso de sección, la etiqueta MÁS TARDE y el color de selección de texto. Sobre el panel, la misma tinta (`--c-board-signal`) marca el total de línea, el cursor del precio y el anillo de foco del campo. El texto sobre amarillo es siempre `on-signal`.

### Secondary
- **Verde carro** (`cart`): el estado EN EL CARRO sobre el panel (fila de deshacer). Como texto sobre el vestíbulo se usa su versión oscura, **Verde carro tinta** (`cart-ink`).
- **Rojo no hay** (`missing`): el estado NO HAY. Sobre el vestíbulo se usa **Rojo no hay tinta** (`missing-ink`), por ejemplo en el icono del botón «No hay» y en la lista de lo que no había; sobre el panel, **Coral de panel** (`board-error`), que también marca el precio no válido.

### Neutral
- **Vestíbulo** (`concourse`): fondo de página y de la zona del pulgar, que tapa lo que se desplaza por debajo.
- **Vestíbulo hundido** (`concourse-2`): fondo de pulsación en filas y en el botón de volver.
- **Junta de azulejo** (`rule`): separadores de 1,5 px entre filas de la cola; decorativa, no delimita controles.
- **Contorno** (`outline`): borde de 1,5 px de los controles y de las celdas pendientes de la tira (3,4:1 sobre el vestíbulo).
- **Tinta** (`ink`) y **Tinta secundaria** (`ink-2`): texto principal y texto subordinado sobre el vestíbulo (≈6,9:1).
- **Panel** (`board`): la superficie del objetivo y de la fila de deshacer.
- **Paleta** (`flap`) y **Paleta superior** (`flap-top`): la mitad inferior y la superior, más clara, de cada paleta, como un pliegue de aluminio. El campo de precio y el segmento «Deshacer» usan `flap`.
- **Bisagra** (`flap-seam`): la línea de 1 px que parte cada paleta por la mitad.
- **Hueso de panel** (`flap-ink`): letras del panel y fondo del chip de sección.
- **Secundario de panel** (`board-ink-2`), **Junta de panel** (`board-rule`) y **Contorno de panel** (`board-outline`, 3,6:1): texto auxiliar, separadores y bordes de controles dentro del panel.

### Temas
Los valores del frontmatter son los del tema claro. El tema oscuro (`prefers-color-scheme: dark` o `data-theme="dark"`) cambia el vestíbulo a grafito (`concourse` #1c1f23, `concourse-2` #24282d, `rule` #31363c, `outline` #6b7178), invierte la tinta (`ink` #f2f1ec, `ink-2` #a8adb4), hunde el panel (`board` #0b0c0e, `flap` #17191d, `flap-top` #262a30, `flap-seam` #000000), aclara las tintas de estado (`cart-ink` #5fd39a, `missing-ink` #ff7a6e) y pasa el foco a amarillo. El alto contraste (`data-contrast="high"`) es blanco y negro puros: vestíbulo blanco, panel y paletas negros, amarillo y verde sustituidos por negro o blanco, y dos tokens que solo existen ahí: `--c-flap-edge` (borde blanco de 1,5 px en cada paleta) y `--c-strip-ring` (anillo interior blanco en la celda actual).

Divergencia con el contrato de dirección: el contrato nombraba una sola paleta #24272B; la versión construida usa dos mitades (#212428 abajo, #31363c arriba) para leer el pliegue, y es la que manda.

### Named Rules
**The Una Tinta Rule.** El amarillo de panel marca solo lo que pide atención ahora: el objetivo, su sección, la acción principal y lo aplazado (MÁS TARDE). Fuera de eso, el amarillo sobra.

**The Color Nunca Solo Rule.** Ningún estado depende del color. EN EL CARRO lleva ✓, NO HAY lleva el icono de prohibido, MÁS TARDE lleva texto; en la tira, hecha = tinta con ✓, actual = amarillo, pendiente = solo contorno. El alto contraste lo prueba: sin color, todo se sigue distinguiendo.

**The Tinta Según Superficie Rule.** Cada color de estado tiene dos versiones: la viva para el panel oscuro y la de tinta para el vestíbulo claro. No se cruzan.

## Typography

**Display Font:** Sofia Sans Extra Condensed 800 (con Sofia Sans y la sans del sistema)
**Body Font:** Sofia Sans, variable 100 a 900 (con ui-sans-serif y system-ui)

Ambas van auto-alojadas en `public/fonts` (latín y latín extendido) para funcionar sin red.

**Character:** La condensada extra gruesa es la letra de las paletas y de las cifras de panel; la Sofia Sans de la misma familia lleva la interfaz con pesos altos (600 y 800) para leerse con prisa y con luz fuerte.

### Hierarchy
- **Flap** (800, ≈47,5 px en una paleta de 58 px, interlineado igual al alto de paleta): solo el nombre del objetivo, en mayúsculas. El cuerpo es el 82 % del alto de paleta y solo baja en nombres larguísimos, donde la paleta es estrecha (como mucho 1,85 veces su ancho).
- **Figure** (condensada 800, 34 px, interlineado 1, tracking 0,01em, tabular): el total en el carro, con cifras que ruedan.
- **Price** (condensada 800, 32 px, tabular): el precio del objetivo y el total en el estado final; el € a 26 px y el total de línea a 30 px.
- **Action** (800, 24 px): la etiqueta de «Al carro».
- **Headline** (800, 22 px, tabular): el progreso «0 de 18».
- **Title** (800, 20 px): la línea de cantidad dentro del panel.
- **Button** (800, 17 px): «Saltar», «No hay», «Deshacer».
- **Body** (600, 16 px): filas de la cola, «Siguiente:» (con el producto en 800) y el nombre en la fila de deshacer.
- **Caption** (600, 12 a 13 px, `ink-2`): texto subordinado bajo su cifra («Lista de ejemplo», «en el carro») y la línea de sección bajo la tira.
- **Label** (800, 12 px, mayúsculas, tracking 0,08em; 0,1em en el chip): la columna de sección de la cola y el chip de sección del panel.
- **Status** (800, 11 px, mayúsculas, tracking 0,08em): EN EL CARRO, NO HAY, MÁS TARDE, siempre con icono o en pastilla.

### Named Rules
**The Cifra Arriba Rule.** No hay antetítulos ni kickers. El texto subordinado va debajo de su cifra o figura: «0 de 18» sobre «Lista de ejemplo», «0,00 €» sobre «en el carro». Encima del nombre del objetivo no hay ninguna etiqueta.

**The Cifras Tabulares Rule.** Todo número que cambia (total, precio, progreso, código de sección) usa cifras tabulares, para que nada baile al pasar de 9,99 € a 10,00 €. El dinero se guarda en céntimos enteros y se formatea con `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`.

**The Paleta Fija Rule.** El panel siempre tiene 2 filas y paletas de 58 px de alto; las columnas van por escalones de 8, 10, 12 y 14 y el nombre se corta por el espacio que equilibra las dos filas («PLÁTANOS / DE CANARIAS»). Un producto nuevo cambia letras, no el tamaño de la rejilla.

## Layout

Una sola columna móvil centrada, de 480 px como máximo y 16 px de margen lateral; en escritorio la misma columna queda centrada sin cambiar de estructura. El margen superior respeta la zona segura (12 px como mínimo) y el inferior también (16 px como mínimo).

Orden fijo de arriba abajo en el Modo Objetivo: cabecera (progreso a la izquierda, total a la derecha), tira de secciones con su línea de texto de 18 px de alto, panel del objetivo, «Siguiente: X», cola y zona del pulgar. El ritmo vertical entre bloques es de 10 px; dentro del panel, 14 px entre el nombre, la línea de cantidad (32 px de alto) y el precio.

- **Tira de secciones:** una celda por sección con productos, todas del mismo ancho en una rejilla de 22 px de alto con 4 px de separación.
- **Cola:** reserva siempre 3 filas de 57,5 px (56 táctiles más 1,5 de junta), en columnas de producto flexible, sección de 88 px y estado de 92 px.
- **Hueco de deshacer:** 57 px libres sobre la zona del pulgar, donde aparece la fila de deshacer sin empujar nada.
- **Zona del pulgar:** pegada abajo (`sticky`) con fondo de vestíbulo; en pantallas bajas la página se desplaza por debajo y «Al carro» nunca sale de la pantalla. Arriba, la fila de acciones secundarias; 12 px debajo, la principal.

### Named Rules
**The Nada Salta Rule.** Cada zona tiene su altura reservada: la cola guarda sus 3 filas aunque esté vacía, el hueco de deshacer existe aunque no haya aviso, el botón fijo de deshacer se oculta solo con `visibility` y la línea de sección tiene alto fijo. Ningún cambio de estado mueve un control bajo el dedo.

**The Pulgar Abajo Rule.** La acción principal vive en el borde inferior, a todo el ancho, y siempre a la vista.

## Elevation & Depth

Sistema plano. No hay sombras difusas en ningún sitio. La profundidad sale de una sola masa oscura (el panel) sobre el vestíbulo claro y de bordes de 1,5 px. Las únicas `box-shadow` del sistema son anillos sólidos que sustituyen a un borde sin ocupar espacio: el borde blanco de 1,5 px de cada paleta en alto contraste y el anillo interior de 3 px de la celda actual en alto contraste. El relieve de la paleta (mitad superior más clara y bisagra oscura) es color plano, no sombra.

### Named Rules
**The Sin Sombra Rule.** Si algo necesita separarse, lleva borde o junta; si necesita destacar, va en el panel o en amarillo. Nunca una sombra difusa, nunca un degradado decorativo. Ni siquiera el aviso flotante de deshacer: lo separa su borde.

## Shapes

Rejilla de celdas con esquinas suaves y proporcionales a su tamaño: celdas de la tira de 4 px, paletas al 9 % de su alto (≈5,2 px), chip de sección de 6 px con el código en una caja interior de 3 px, pastilla MÁS TARDE de 5 px, controles de 12 px, fila de deshacer de 16 px, «Al carro» de 18 px y el panel de 22 px. Cuanto más grande la pieza, más radio; nunca píldoras completas.

Los bordes son siempre de 1,5 px: `outline` en controles del vestíbulo, `board-outline` en controles del panel, `rule` como junta entre filas. La bisagra de cada paleta es una línea de 1 px exactamente a media altura.

## Components

### Buttons
Táctiles y francos: peso 800, borde de 1,5 px o tinta sólida, y una presión física.
- **Shape:** esquinas suaves (12 px en secundarios, 18 px en el principal).
- **Primary «Al carro»:** amarillo de panel con texto `on-signal`, 68 px de alto, a todo el ancho, etiqueta de 24 px seguida de un ✓. Con la compra terminada pasa a ser «Terminar compra» con el mismo estilo. En alto contraste es negro con texto blanco.
- **Secundarios «Saltar» y «No hay»:** 56 px de alto, al menos 124 px de ancho, borde `outline` sobre el vestíbulo, icono de 20 px a la izquierda; el icono de «No hay» va en `missing-ink`. Van separados, uno a cada extremo.
- **«Deshacer» fijo:** cuadrado de 56 px con borde `outline` entre los dos secundarios, siempre presente; deshabilitado al 40 % de opacidad si no hay nada que deshacer y oculto solo con `visibility` mientras se ve la fila de deshacer, para que nunca haya dos «Deshacer» a la vez.
- **Press:** escala 0,97 en 120 ms con `--ease-out`. Las filas y el botón de volver no escalan: cambian a `concourse-2` en 150 ms.
- **Focus:** contorno de 3 px en `--c-focus` con 3 px de separación (tinta en claro, amarillo en oscuro); en filas el contorno va hacia dentro.

### Chips
- **Chip de sección (en el panel):** fondo hueso, texto de panel en mayúsculas con tracking 0,1em, y el código de sección de dos cifras en una caja interior negra con cifras tabulares («01 FRUTAS»).
- **MÁS TARDE (en la cola):** pastilla amarilla de 5 px con texto `on-signal` de 11 px. Una fila sin estado muestra una raya en `ink-2`.
- **«Ahora» (aviso de sección):** distintivo amarillo de 4 px dentro de la línea de sección, durante 2,6 s al entrar en una sección nueva.

### Cards / Containers
- **Panel del objetivo:** fondo `board`, esquinas de 22 px, relleno de 16 px (18 px abajo), sin borde ni sombra. Contiene el tablero de paletas (124 px de alto), la línea de cantidad con nota y chip de sección, y el campo de precio. Es el único contenedor oscuro de la pantalla.

### Inputs / Fields
- **Campo de precio:** 56 px de alto, fondo `flap`, borde `board-outline` de 1,5 px y esquinas de 12 px. Cifras condensadas de 32 px, € a 26 px y una ayuda de 12 px a la derecha («último precio» u «opcional»). Precargado con el último precio; al enfocarlo se selecciona todo. Teclado decimal y 16 px como mínimo para que iOS no haga zoom.
- **Focus:** contorno de 3 px en amarillo de panel a 2 px del campo; el cursor también es amarillo.
- **Error:** la ayuda pasa a coral de panel con el texto «Escríbelo así: 1,15». No se colorea el borde.
- **Total de línea:** con cantidad mayor que 1, «= 2,30 €» en amarillo de panel a 30 px junto al campo.

### Navigation
- **Volver:** chevron de 28 px en un objetivo de 56 px, pegado al borde izquierdo; pulsación con `concourse-2`.
- **Tira de secciones:** mapa del recorrido. Hecha = celda de tinta con ✓ de 14 px; actual = celda amarilla; pendiente = solo contorno de 1,5 px. En alto contraste la actual es negra con un anillo interior blanco de 3 px. Debajo, la sección actual y la posición («Frutas y verduras · 1 de 3»).

### Tablero de paletas (signature)
El nombre del objetivo en mayúsculas sobre paletas de aluminio: cada una tiene una mitad superior más clara, una inferior más oscura y una bisagra de 1 px. Siempre 2 filas, 58 px de alto, 4 px entre columnas y 6 px entre filas; las celdas sobrantes quedan como paletas en blanco. Al cambiar de letra, la hoja superior cae (`rotateX` a −90°, 80 ms lineal) y la inferior aterriza (de 90° a 0°, 100 ms con `--ease-out`), con 12 ms de desfase por paleta y un máximo de 110 ms, de modo que el tablero entero se asienta en menos de 300 ms. Si llega otra letra a mitad de giro, el giro vuelve a empezar desde la que se veía. Con movimiento reducido, la letra aparece con un fundido de 140 ms. En alto contraste cada paleta lleva el borde blanco de 1,5 px, la bisagra se queda negra (una blanca parecería un tachado) y la letra se reduce lo justo para dejar 3 px libres a cada lado.

### Cifras rodantes (signature)
El total en el carro cambia cifra a cifra: cada carácter cambiado entra desde arriba en 180 ms con `--ease-out`. Las posiciones se cuentan desde la derecha para que las cifras no se desplacen al ganar un dígito; nada se anima en el primer montaje. Con movimiento reducido, las cifras se funden.

### Cola
Filas tocables de 56 px separadas por juntas de 1,5 px: producto (16 px, 600), sección (etiqueta de 12 px en mayúsculas) y estado. Tocar una fila la convierte en el objetivo sin reordenar la cola. Con la compra terminada, la misma rejilla lista lo que no había, en filas de solo lectura con NO HAY en `missing-ink` y su icono.

### Fila de deshacer
Un aviso de sonner sin estilos propios de la librería, con un solo aviso a la vez (id `undo`) durante 5 s, colocado en el hueco reservado sobre la zona del pulgar (16 px o la zona segura más 144 px desde abajo, 16 px a cada lado). Es una fila del panel: fondo `board`, borde `board-outline` de 1,5 px, esquinas de 16 px y 59 px de alto. A la izquierda, el estado con su icono (EN EL CARRO en verde, NO HAY en coral, MÁS TARDE en amarillo) y el nombre completo del producto; a la derecha, un segmento «Deshacer» sobre `flap` separado por un borde vertical.

## Do's and Don'ts

### Do:
- **Do** mantener un único panel oscuro por pantalla y dejar el resto en vestíbulo claro.
- **Do** escribir el texto subordinado debajo de su cifra o figura («0 de 18» sobre «Lista de ejemplo»).
- **Do** dar a cada estado texto e icono (EN EL CARRO, NO HAY, MÁS TARDE) y comprobarlo en alto contraste.
- **Do** usar objetivos táctiles de 56 px o más; la acción principal mide 68 px, a todo el ancho y en amarillo de panel.
- **Do** mantener «Saltar» y «No hay» separados, con «Deshacer» entre ellos, y ocultarlo solo con `visibility` mientras se ve la fila de deshacer.
- **Do** reservar la altura de cada zona (3 filas de cola de 57,5 px, 57 px de hueco de deshacer) para que nada salte.
- **Do** usar `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` y `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`; presión a escala 0,97 en 120 ms.
- **Do** sustituir rotaciones y desplazamientos por fundidos con `prefers-reduced-motion`.
- **Do** usar cifras tabulares y céntimos enteros formateados con `Intl` es-ES para todo importe.
- **Do** etiquetar los datos de demostración como «Lista de ejemplo»; son sintéticos.
- **Do** tratar el logo y los iconos PWA actuales como provisionales.

### Don't:
- **Don't** poner antetítulos, kickers ni etiquetas encima del nombre del objetivo o de una cifra.
- **Don't** usar sombras difusas ni degradados decorativos; separa con bordes de 1,5 px y juntas.
- **Don't** usar el amarillo para nada que no sea el objetivo actual, su sección, la acción principal o el estado MÁS TARDE.
- **Don't** distinguir estados solo por color.
- **Don't** cambiar el tamaño de las paletas entre productos ni pasar de 2 filas.
- **Don't** alargar el movimiento: la cascada completa cabe en 300 ms y ninguna interacción muestra spinners.
- **Don't** usar la versión viva de verde o rojo como texto sobre el vestíbulo; para eso están `cart-ink` y `missing-ink`.
- **Don't** volver a la lista blanca con casillas y acento verde, ni al «modo foco» oscuro con neón.
