---
version: 1
slug: "src-screens-shopscreen-tsx"
primary_target: "src/screens/ShopScreen.tsx"
related_targets: []
---

# Modo Objetivo (pantalla Comprar)

Alcance: la pantalla de compra en vivo (`/comprar`) y sus estados. Modo de superficie: **Operate**.
Audiencia y tarea: quien compra en un súper español con una mano en el carro. Coge el objetivo, apunta el precio si ha cambiado, mete el producto en el carro y pasa al siguiente sin releer la lista.
Restricciones:
- nada de lo que el usuario rechazó: infantil, frío, recargado o lento;
- el precio va en la propia tarjeta, con el último precio precargado;
- al abrir la app, si hay una compra en curso, se entra aquí.

Momento memorable: las paletas giran del objetivo terminado al siguiente.

## Direction contract

THESIS: El objetivo es el próximo tren. Un panel de salidas de paletas negras deja UN solo producto en pantalla y «Al carro» hace girar las paletas hacia el siguiente. Rechaza la lista blanca con checkboxes y acento verde de la categoría, y también su contrario, el «modo foco» oscuro con neón.

OWN-WORLD:
- Vestíbulo claro de azulejo frío (#EEF0EC) con un único panel negro mate (#16181B).
- Paletas de aluminio (#24272B) con bisagra central y letras blanco hueso (#F5F3EC).
- Tinta de panel amarilla (#FFC21A) para el objetivo y la acción principal; verde (#2BB673) = en el carro, rojo (#E5483A) = no hay.
- Sofia Sans Extra Condensed 800 en las paletas y en las cifras tabulares; Sofia Sans para la UI.
- Todo en rejilla de celdas, sin sombras difusas ni degradados decorativos.
- Tema oscuro: vestíbulo grafito con el mismo panel. Alto contraste: blanco y negro puros.

STORY: Ve qué coger, cuánto cuesta y cuánto lleva, sin leer la lista. Confía en no perder nada (deshacer siempre, sincronización con el hogar). Pulsa «Al carro» (corrige el precio solo si ha cambiado), o bien «Saltar» o «No hay».

FIRST VIEWPORT (390×844), de arriba abajo:
1. Tienda, «7 de 18» y el total en cifras de panel.
2. Tira de 12 celdas de secciones (las hechas en negro, la actual en amarillo) con su etiqueta.
3. Panel negro: el nombre en paletas (máximo 2 filas) y una fila inferior con cantidad, chip de sección con su código, precio precargado y total de la línea. Ninguna etiqueta encima del nombre.
4. «Siguiente: X».
5. La cola en 3 filas: Producto · Sección · Estado.
6. Abajo, «Saltar» y «No hay» separados, y «Al carro» amarillo de 68 px a todo el ancho.

Movimiento característico: al cambiar de objetivo, las paletas giran en cascada en menos de 300 ms, el total rueda cifra a cifra y la fila del producto aparece sobre la zona del pulgar con su estado (EN EL CARRO, NO HAY o MÁS TARDE) y «Deshacer».

FORM: Panel de salidas, candidato 4 de mi lista ordenada; seed:4d3c7154ea47ff47

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
