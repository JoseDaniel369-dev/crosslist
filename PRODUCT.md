# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pensada **para el público general desde el primer día**: cualquier persona en España que hace la compra en un supermercado y lleva la lista en el móvil. A menudo comparte la compra con alguien de su hogar (pareja, familia, compañeros de piso).

Situación de uso:
- **En la tienda**, con una mano empujando el carro y la otra con el móvil.
- Con luz fuerte de fluorescentes, ruido, gente alrededor, interrupciones y a veces sin cobertura.
- **En casa o en cualquier sitio**: apunta o pega la lista (muchas veces desde un mensaje de WhatsApp) antes de salir.

Su trabajo:
- coger todo lo de la lista sin releerla entera cada vez;
- seguir un orden lógico por el súper;
- saber cuánto lleva gastado;
- coordinarse con quien comparte la compra.

## Product Purpose

CrossList asiste la compra **en vivo**. Fija un objetivo ("Ve a por: Leche"); al meterlo en el carro se tacha y aparece el siguiente, en el orden del recorrido del supermercado.

Durante la compra lleva:
- el total gastado (precio opcional por producto);
- el progreso;
- una gamificación ligera.

La lista se comparte en tiempo real con el hogar. Éxito = terminar la compra sin olvidos, sin releer la lista, sin volver atrás por los pasillos y sabiendo lo que se ha gastado.

## Positioning

Las apps de lista gratuitas (Bring!, Listonic, OurGroceries, AnyList) tachan y ordenan por pasillo, pero **ninguna guía producto a producto** con un objetivo único en pantalla. CrossList une en un mismo gesto ("Al carro"):
- el **Modo Objetivo**;
- el precio con total en vivo;
- el progreso;
- la gamificación.

Es gratis, sin anuncios, sin cuenta, en español y para Android e iPhone. La alternativa más cercana (Olivius) es solo para iPhone, en inglés y freemium.

## Operating Context

- **Supermercados de referencia**: Mercadona, Lidl/Aldi y Carrefour/Alcampo/Eroski. El orden de secciones por defecto y el diccionario de productos parten de su recorrido típico.
- **Flujo**:
  1. Planificar: añadir, autocompletar o pegar desde WhatsApp.
  2. Elegir tienda.
  3. Modo Objetivo en la tienda: al carro con precio, saltar, no hay, deshacer.
  4. Terminar: resumen; lo que no había pasa a la próxima compra.
- **Compra en equipo**: dos personas del mismo hogar pueden comprar a la vez. Lo que tacha una desaparece de la cola de la otra.
- **Sin cobertura**: dentro del súper falla la red a menudo. Todo debe funcionar sin conexión.

## Capabilities and Constraints

- Funcionalidades aprobadas (F1 y F2) y lo que queda fuera de alcance: `docs/PLAN.md` §2.
- **PWA** instalable (React + Vite + Firebase en el plan gratuito). En iOS no hay vibración ni Web Share Target.
- **Gratis para siempre**: sin anuncios, sin cuenta obligatoria (auth anónima y enlace de invitación al hogar), código abierto MIT.
- **Idioma y moneda**: español de España y euros (precios en céntimos).
- **Terminología fija**:
  - **Modo Objetivo**: el modo guiado.
  - **objetivo**: el producto actual.
  - **Al carro**: acción principal.
  - **Saltar**, **No hay**, **Deshacer**.
  - **hogar**: el grupo que comparte la lista.
  - **Modo zen**: desactiva la gamificación.

## Brand Commitments

- **Nombre**: CrossList.
- **Voz: cercana y con chispa.**
  - Tuteo, frases cortas y un toque de humor en los momentos buenos (al completar una sección, al terminar o al batir un récord).
  - Directa y sin adornos cuando hay prisa: en botones, errores y avisos durante la compra.
  - Nunca condescendiente ni infantil.
- El logo actual (`public/logo.svg`) es **provisional** y no es vinculante.

## Evidence on Hand

- Investigación de mercado en `docs/PLAN.md` §1.
- **Aún no hay usuarios, valoraciones, testimonios, capturas reales ni cifras de uso.** No se inventan.

## Product Principles

1. **El objetivo manda.** En la tienda solo importa una cosa a la vez y la siguiente acción siempre es obvia.
2. **Nunca hacer esperar.** Todo responde al instante y funciona sin red; la sincronización ocurre por detrás.
3. **Una mano, cero miedo.** Objetivos grandes, nada salta bajo el dedo y todo se puede deshacer.
4. **Diversión que no estorba.** La gamificación premia sin interrumpir y se apaga con el Modo zen.
5. **Gratis y sin fricción.** Sin cuentas, sin anuncios y sin pasos de más entre abrir la app y empezar a comprar.

## Accessibility & Inclusion

- Público general de cualquier edad. Objetivo **WCAG 2.2 AA**.
- **Modo alto contraste** para la luz fuerte del súper.
- Texto grande y escalable.
- Objetivos táctiles de 56 px o más.
- Soporte de lector de pantalla y `prefers-reduced-motion`.
- El color nunca es la única señal de estado (tachado = línea + atenuado + icono).
