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

<!-- impeccable:design-map -->
Name: CrossList
Colors: primary: signal #ffc21a; secondary: board-error #ff8a7f; neutral: concourse #eef0ec; secondary: cart #2bb673; secondary: cart-ink #13703f; secondary: missing #e5483a (+15 more in the sidecar)
Fonts: Sofia Sans Extra Condensed (flap, figure, price); Sofia Sans (action, headline, title, button, body, caption, label, status)
Spacing: tile-gap 4px, flap-row-gap 6px, stack 10px, thumb-gap 12px, board-inner 14px, gutter 16px, undo-reserve 57px
Radius: strip 4px, flap 5.2px, chip 6px, control 12px, toast 16px, primary 18px, board 22px
North Star: "Panel de salidas"
Rules:
- The Una Tinta Rule. El amarillo de panel marca solo lo que pide atención ahora: el objetivo, su sección, la acción principal y lo aplazado (MÁS TARDE).
- The Color Nunca Solo Rule. Ningún estado depende del color.
- The Tinta Según Superficie Rule. Cada color de estado tiene dos versiones: la viva para el panel oscuro y la de tinta para el vestíbulo claro.
- The Cifra Arriba Rule. No hay antetítulos ni kickers.
- The Cifras Tabulares Rule. Todo número que cambia (total, precio, progreso, código de sección) usa cifras tabulares, para que nada baile al pasar de 9,99 € a 10,00 €.
- The Paleta Fija Rule. El panel siempre tiene 2 filas y paletas de 58 px de alto; las columnas van por escalones de 8, 10, 12 y 14 y el nombre se corta por el espacio que equilibra las dos filas («PLÁTANOS / DE CANARIAS»).
- The Placa Rule (pulido de la F2). Las pantallas que no son el Modo Objetivo abren con una `BoardPlate`: una sola línea sobre el fondo `board` (radio 22, 56 px, texto de panel en mayúsculas, cifra opcional que rueda). No lleva paletas ni dos filas, así que no sustituye al panel del objetivo. Los encabezados de sección llevan un `SectionCode` (código de recorrido «01», «02»…), las fechas un `DateBlock` y las notas una `SegmentBar` de tramos; todos decorativos: el texto equivalente siempre va escrito.
- The Entrada Corta Rule. Movimiento de las pantallas: `.screen` (fundido de 120 ms al cambiar de ruta), `.rise` (fila: sube 8 px en 180 ms, retraso `--i` × 30 ms con tope en 3, así que la cascada acaba a los 270 ms; solo las 6 primeras filas), `.grow-x` (barras), `.press` (escala 0,97 al pulsar, 90 ms; vuelve en 160 ms) y `.slide` (pasos del onboarding). Solo `transform`/`opacity`, interrumpibles; con `prefers-reduced-motion` todo pasa a fundido sin desplazamientos.
- (+3 more)
Don't:
- Don't poner antetítulos, kickers ni etiquetas encima del nombre del objetivo o de una cifra.
- Don't usar sombras difusas ni degradados decorativos; separa con bordes de 1,5 px y juntas.
- Don't usar el amarillo para nada que no sea el objetivo actual, su sección, la acción principal o el estado MÁS TARDE.
- Don't distinguir estados solo por color.
- Don't cambiar el tamaño de las paletas entre productos ni pasar de 2 filas.
- Don't alargar el movimiento: la cascada completa cabe en 300 ms y ninguna interacción muestra spinners.
- Don't usar la versión viva de verde o rojo como texto sobre el vestíbulo; para eso están `cart-ink` y `missing-ink`.
- Don't volver a la lista blanca con casillas y acento verde, ni al «modo foco» oscuro con neón.
Map: public/fonts
Full: .impeccable/design-full.md (read a section when you need its detail)
