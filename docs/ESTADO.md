# Estado del desarrollo y traspaso

> **Para Claude:** lee este archivo al empezar una sesión nueva, sobre todo en otro ordenador, donde no está la memoria de sesiones anteriores. Mantenlo al día al cerrar cada bloque de trabajo.

Última actualización: **21/12/2026**. **Las fases F1 y F2 están terminadas, commiteadas en `main`, subidas a GitHub y desplegadas** en <https://croist-930bd.web.app>. El usuario las probó en un móvil real y van bien. El plan está completo: la F3 se eliminó y no queda ningún bloque por construir. Lo pendiente son pruebas sueltas y decisiones opcionales (ver «Qué falta de la F2»).

Si el ordenador es nuevo, sigue antes [`PUESTA-EN-MARCHA.md`](PUESTA-EN-MARCHA.md): programas, identidad de git, skills y comprobaciones.

## 1. Dónde estamos

Fase **F1**, según [`PLAN.md`](PLAN.md) §6:

| Paso                          | Estado                                                                                                                                                                                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Dirección de diseño        | ✅ Terminado: "Panel de salidas", [`DESIGN.md`](../DESIGN.md)                                                                                                                                                                                                            |
| 2. Dominio                    | ✅ Terminado: `ordering`, `queue`, `pricing`, `progress`, `normalize`, `parseList` y `categorize` (con diccionario), con tests                                                                                                                                           |
| 3. Hogar                      | ✅ Terminado: auth anónima, onboarding de 3 pasos, crear hogar, invitar y unirse por enlace, miembros con color, ajustes, reglas y API                                                                                                                                   |
| 4. Lista                      | ✅ Terminado: añadir con sugerencias, pegar de WhatsApp con vista previa, editar, cambiar sección (el hogar lo aprende), quitar con deshacer, compartir como texto                                                                                                       |
| 5. Modo Objetivo              | ✅ Terminado: conectado al hogar, deslizar (derecha = Al carro, izquierda = Saltar), añadir sobre la marcha, Vista Lista, aviso de sección completada, confeti al terminar, voz, vibración, sonido y pantalla encendida                                                  |
| 6. Tienda                     | ✅ Terminado: nombre de la tienda y orden de secciones editable (arrastrar, flechas, Subir/Bajar) con «Orden habitual»                                                                                                                                                   |
| 7. Pulido                     | ✅ Terminado: tema y alto contraste, accesibilidad (validar al enviar, títulos y foco por ruta, alternativa a arrastrar), `fix-layout-shift`, `web-design-guidelines` y revisión a 320 px                                                                                |
| 8. Firebase real y despliegue | ✅ **Desplegado el 18/12**: <https://croist-930bd.web.app> (proyecto `croist-930bd`, plan Spark, Firestore `eur3`). Reglas, índices y Hosting publicados; crear hogar y añadir un producto probados en el proyecto real. Probada por el usuario en un móvil real (18/12) |
| 9. Revisión y CI              | ✅ **18/12**: revisión del código (ver §2.8), cabeceras de seguridad en Hosting, compras inmutables, invitaciones con caducidad, salir del hogar y CI en GitHub Actions (`.github/workflows/ci.yml`; el primer push necesita el permiso `workflow` de `gh`)              |

**Estado de las comprobaciones:** typecheck, lint y prettier limpios; 228 tests unitarios, 48 de reglas (emulador) y 66 E2E + 10 omitidos (iPhone 13 WebKit y Pixel 7 Chromium) en verde; el build genera el service worker. `npm run e2e` levanta solo los emuladores de Auth y Firestore. El E2E «dos dispositivos» solo corre en Chromium: el WebKit de Playwright en Windows pierde peticiones del emulador.

### F2 (18/12): estado

| Bloque | Estado                                                                                                                                   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| F2.0   | ✅ Tienda activa por dispositivo (`state/activeStore.ts`), ancho máximo 560 px en escritorio                                             |
| F2.1   | ✅ Varias tiendas (alta, renombrar, borrar con confirmación, máximo 8); cada una con su orden y sus precios                              |
| F2.2   | ✅ Avisos de precio, presupuesto con barra (80 % y 100 %), estimaciones                                                                  |
| F2.3   | ✅ Cronómetro, tiempo restante, número en el icono (si el dispositivo lo admite) y resumen (`/resumen`)                                  |
| F2.4   | ✅ Recorrido aprendido (EMA α 0,4) y botón «Ajustar a tu recorrido real» en Tiendas                                                      |
| F2.5   | ✅ Cantidades parciales (selector «2 de 3 en el carro»); lo que falta vuelve a la lista al terminar                                      |
| F2.6   | ✅ «Lo de siempre», plantillas y Web Share Target (`/compartir`, solo Android)                                                           |
| F2.7   | ✅ Presencia, encargos en directo, repartir secciones y vincular/entrar con Google (**necesita configuración en la consola**, ver abajo) |
| F2.8   | ✅ Nota 0-100, récords, rachas, logros, marcador amistoso y Modo zen                                                                     |
| F2.9   | ✅ Historial (5.ª pestaña), detalle, repetir compra y estadísticas (**mes y tienda; no por semana**, ver PLAN §9)                        |
| F2.10  | ✅ Copia de seguridad (exportar/importar JSON) y «Borrar mis datos»                                                                      |
| F2.11  | ✅ Modo zurdo                                                                                                                            |

**Comprobaciones al cerrar la F2:** typecheck, lint y prettier limpios; 366 tests unitarios, 71 de reglas y 81 E2E (+24 omitidos en WebKit) en verde; build correcto con el manifiesto `share_target`; CLS 0 en Lista, Modo Objetivo, resumen, historial, ajustes y tiendas; sin desbordes a 320 px en Lista, Historial, Tiendas y Ajustes. Un E2E (`fase2.spec.ts`, «terminar enseña el resumen…») fallaba de forma intermitente: el ayudante `shopAll` empezaba a contar antes de que cargara la lista, así que daba por hecho un toque que no había ocurrido. Corregido el 18/12 (espera a que el contador sea «0 de N» y exige «i de N» tras cada toque); 3 pasadas seguidas con 84 en verde.

**Pulido visual de la F2 (18/12, antes de desplegar; ver PLAN §10):** el lenguaje del panel llega a todas las pantallas (`BoardPlate`, `SectionCode`, `DateBlock`, `SegmentBar`), con entradas escalonadas, indicador deslizante en la barra inferior, cifras que ruedan en el resumen y barras que crecen en el historial. Comprobado: typecheck, lint y prettier limpios, 369 tests, build y 84 E2E en verde (3 nuevos en `e2e/diseno.spec.ts`: pestaña activa, movimiento reducido y CLS < 0,01). Capturas revisadas a 390 y 320 px en tema claro. **Pendiente:** revisar el movimiento en un móvil real y `/review-animations` y `/viewport-audit` (solo los lanza el usuario). El contraste y `web-design-guidelines` se cerraron el 21/12 (ver «Qué falta de la F2»).

**Qué falta de la F2:**

- **Desplegado y commiteado el 21/12/2026.** La F2 se publicó el 18/12. El 21/12 se commiteó en `main` en bloques (dominio, reglas, API y estado, pantallas, E2E y documentación), se subió a GitHub y se volvió a desplegar con las correcciones de las auditorías: primero `npx firebase deploy --only firestore --project prod` (las reglas ya estaban al día) y después `npm run deploy`. Se comprobó que el sitio sirve el mismo build.
- **Google: activado el 21/12** en la consola de Firebase (Authentication → Método de acceso), con «CrossList» como nombre público y la cuenta del propietario como correo de asistencia. `croist-930bd.web.app` ya estaba en los dominios autorizados. Falta probar «Vincular con Google» desde el móvil.
- **Repo de GitHub al estilo de JfooD (21/12):** README en inglés, descripción del repo en inglés, web enlazada en «About» (<https://croist-930bd.web.app>), más temas y la release `v1.0.0` (versión 1.0.0 en `package.json`). El resto de la documentación sigue en español.
- **Pendiente de probar en móvil real:** el número en el icono (Badging), compartir a la app (Web Share Target), el umbral de velocidad del deslizamiento, la presencia y el reparto entre dos móviles reales, el otro sistema (Android o iPhone) y la compra sin cobertura. El usuario probó la app el 21/12 y dice que va perfecta.
- **Auditoría del 18/12 (después de cerrar la F2):** revisión de código y de las pantallas nuevas con las reglas de `better-accessibility` y `better-layout` (corregido: «Borrar mis datos» podía vaciar la lista de otros miembros si los miembros no estaban cargados, ahora se pregunta al servidor; lo que añades sobre la marcha en una sección ajena pasa a tu tramo; foco en las confirmaciones de Ajustes; nombres largos sin truncar en «Lo de siempre» y plantillas; aviso accesible al añadir una plantilla; `/compartir` espera a la lista). **No se revisaron** con sus skills tipografía, escritura, UI ni movimiento: quedan pendientes.
- **Auditoría del 21/12 (sin desplegar todavía):**
  - **Contraste (`better-colors`), medido en el navegador:** un E2E temporal recorrió Lista, plan de la compra, Modo Objetivo con presupuesto, resumen, Historial, detalle, Tiendas y Ajustes en claro, oscuro y alto contraste. Midió 412 textos y bordes por modo contra su fondo real (opacidades compuestas): **todo cumple AA**. Solo queda por debajo «Compartir» deshabilitado con la lista vacía, que WCAG exime. Indicador de la barra inferior, barras del historial y tramos de la nota: entre 13:1 y 15,5:1. La pista gris de las barras del historial casi no se distingue del fondo (1,1:1), pero es decorativa y la cifra va escrita al lado. No se dejó el test en el repo.
  - **`web-design-guidelines`** sobre los componentes y pantallas nuevos. Corregido: **plurales** («1 productos», «Listo · 1 añadidos», «faltan 1», «1 compras nuevas», «Se guardan los 1 productos»…) con el ayudante nuevo `domain/plural.ts` (`countLabel`); los botones de «Lo de siempre» y del selector «2 de 3» **ya no pierden el foco** al deshabilitarse (`aria-disabled`); `/compartir` no ignora el título si Android manda `text` vacío; los nombres del resumen se parten en vez de cortarse con «…». Dos E2E daban por bueno el plural mal escrito y se actualizaron.
  - **`/review-animations` (lanzada por el usuario):** veredicto «bloquear, por poco», con todo corregido después:
    - La marca del carro de la Lista ya no salta al volver a la pestaña: solo cuando el producto pasa al carro con la pantalla abierta. Lo fija un E2E nuevo en `e2e/diseno.spec.ts`.
    - Al deslizar, cancelar vuelve elástico (260 ms, curva de cajón) y confirmar vuelve seco (180 ms, `--ease-out`). La capa que se descubre usa el token de curva en vez de la palabra clave débil de CSS.
    - Todas las pulsaciones usan `.press` (90 ms al pulsar y 160 ms al soltar): `PRIMARY`, `MINOR`, el selector «2 de 3», el editor y el botón de la zona del pulgar. `ItemEditor` se hundía a 0,95 y ahora lo hace a 0,97 como el resto.
    - Fallo previo corregido: lo deshabilitado (losetas `TILE`) se hundía igual, porque `disabled:active:scale-100` escribe `scale` y `.press` usa `transform`. Ahora `.press` excluye `:disabled` y `aria-disabled`.
    - **Pendiente de probar en el móvil:** el umbral de velocidad del deslizamiento (`VELOCITY = 0.55` px/ms en `useSwipe.ts`; la referencia es 0,11). Si un golpe de muñeca no basta, bajarlo a unos 0,3. También hay que confirmar con el pulgar que ningún toque en «Al carro» se pierde mientras gira el panel: el código no lo bloquea, pero los E2E lo repiten por si acaso.
  - **`/viewport-audit` (lanzada por el usuario):** 13 pantallas y 9 estados detrás de un toque, barridos cada 40 px de 320 a 1920 px con datos largos. Las evidencias (antes y después) y el informe están en el escritorio del usuario, en `viewport-audit/crossList-2026-12-21/`. Corregido:
    - `StatRow` (resumen y detalle de compra): un valor largo, como el nombre de una tienda, aplastaba la etiqueta letra a letra y a 320 px se salía 29 px. Ahora la etiqueta crece en el hueco y es el valor el que se parte, hasta el 65 % del ancho.
    - La barra Subir · Bajar · Listo de Tiendas se salía entre 320 y 400 px (hasta 92 px). **Aviso de Tailwind v4:** `min-w-0` no gana al `min-w-[124px]` de `MINOR`, porque decide el orden del CSS generado y no el de las clases. Hay que escribir `min-w-0!`; corregido también en los pares de confirmación de Ajustes y Tiendas.
    - En escritorio las pestañas se repartían por todo el ancho. Ahora se topan a 560 px bajo la columna (`App.tsx`).
    - **Queda para el usuario:** en el móvil en horizontal (844 × 390), la zona del pulgar del Modo Objetivo ocupa casi el 40 % del alto. Arreglarlo es rediseñar la composición en horizontal.
    - Tests de regresión en `e2e/viewport-overflow.spec.ts` (bloque «auditoría de anchos»). Se comprobó que fallan con el código anterior.
  - Comprobado: typecheck, lint y prettier limpios, 371 tests unitarios, 99 E2E (+43 omitidos en WebKit) y build en verde.
- E2E nuevos: importar una copia en un hogar vacío y añadir sobre la marcha con reparto activo (81 E2E en verde).
- `domain/report` y la nota usan «olvidado = pendiente dentro de mi tramo»; si el usuario quiere otra regla, ver PLAN §9.

## 2. Siguientes pasos de la F1 (histórico)

1. ✅ **Dominio terminado** (`src/domain`, funciones puras con su `*.test.ts`):
   - ✅ `normalize.ts`: `normalizeName` (minúsculas, sin tildes ni cantidades, singular básico, conserva la «ñ»), `foldText` y `singularize`. `demoList.ts` ya lo importa de aquí.
   - ✅ `parseList.ts`: texto pegado → `{ name, qty, unit }[]`. Convención: `qty` = unidades ("2 leches" → 2; `null` es uno); `unit` = texto para mostrar ("1 kg", "1,5 L", "docena", "media docena"), porque un peso no multiplica el precio. Quita cabeceras de WhatsApp, viñetas, numeración, casillas y emojis; separa por comas y une repetidos (misma unidad suma cantidades). **No** extrae envases ("2 bolsas de basura" se queda tal cual).
   - ✅ `categorize.ts` y `src/data/products.es.json` (~690 entradas, **sin icono**: el usuario lo decidió el 18/12). El diccionario es `{ sección: [productos] }` y los sinónimos son entradas más; se normalizan con `normalizeName`, así que se escriben con tildes y en cualquier número. `categorize(nombre, memoria?)` devuelve `{ sectionId, source }` y busca: memoria del hogar (`Map` normName → sección, la construirá `src/api`), frase más larga desde el principio del nombre (incluye el nombre exacto y la primera palabra), frases posteriores ("botellas de agua" → "agua") y "Otros". Un test impide repetir un producto en dos secciones y comprueba que la lista de ejemplo coincide con el diccionario. Para ampliar: añade la entrada al JSON; si un producto va mal, añade la frase completa en su sección (gana la más larga).
2. ✅ **Hogar** (paso 3). `src/api` (única capa con Firestore: `households`, `items`, `catalog`, `auth`, `errors`, `convert`), `src/state/app.ts` + `sync.ts` (arranque, conexión al hogar, `localStorage crosslist.householdId`) y las pantallas `Gate`, `WelcomeScreen`, `JoinScreen` y `SettingsScreen`. Detalles que conviene recordar:
   - Crear un hogar **espera** la confirmación del servidor (gesto de primera vez, exige red); los oyentes de subcolecciones esperan a que el hogar deje de ser escritura local pendiente, para no recibir `permission-denied`.
   - La memoria de precios y secciones se actualiza al **terminar la compra** (`finishTrip`, un lote), no al meter al carro; así Deshacer es simple.
   - Las reglas se combinan con OR: no hay comodín `/{collection}/{docId}`. Validadores en crear y actualizar, esquema estricto y firma de tachado.
   - `/probar` es la lista de ejemplo (`useDemoSession`, en memoria); la compra real usa `useShopSession`.
3. ✅ **Lista** (paso 4): `ListScreen` con `AddItemField` (las sugerencias sustituyen a la lista mientras se escribe, sin empujarla), `PastePanel`, `ItemEditor` y deshacer al quitar. Dominio nuevo: `suggest`, `addItems` (`planAdd`, recorta a los límites de las reglas), `shareText` y `groupBySection`. La barra inferior mide 56 px y `THUMB_ZONE_ABOVE_NAV` depende de ese valor.
4. ✅ **Modo Objetivo con el hogar** (paso 5):
   - **Deslizar** (`src/lib/useSwipe.ts`): sigue al dedo 1:1 escribiendo `transform` directo; al soltar vuelve con transición CSS y confirma por distancia (34 % del ancho) o por velocidad con al menos 64 px. `touch-action: pan-y`; no empieza sobre botones ni campos.
   - **Vista Lista** (`ShopList`): tocar tacha en su sitio y volver a tocar reabre (`reopen` en el almacén, con su deshacer). «No hay» va aparte.
   - **Añadir sobre la marcha** con el hook `useAddItems` (compartido con la Lista); un producto de una sección anterior pasa a ser el objetivo.
   - **Celebraciones**: «X completada» en la línea de la sección y `ConfettiBurst` solo al pasar a «Todo listo» durante la compra (sin movimiento reducido no se pinta).
   - **Preferencias del dispositivo** (`state/prefs.ts`, en Ajustes → Compra): voz, vibración, sonido y pantalla encendida; solo se ofrecen las que el dispositivo admite (`lib/device.ts`).
   - `JoinScreen` distingue «invitación inválida» de «sin conexión» (antes lo confundía).
5. ✅ **Tienda** (paso 6): `StoresScreen` + `SectionOrderList`. La fila arrastrada sigue al dedo 1:1 (`transform` directo, autoscroll en los bordes); las demás se apartan con transición corta y al soltar se asienta (200 ms) y se guarda. Alternativas sin arrastrar (WCAG 2.5.7): flechas ↑↓ en el asa y, al tocar el asa, barra Subir/Bajar/Listo. `moveItem` y `dragTargetIndex` son puros (`ordering.ts`). Sin tienda cargada (primer viaje al servidor pendiente) se muestra un aviso. Los E2E de Tienda se omiten en WebKit (pérdida de peticiones del emulador en Windows).
6. 🔧 **Pulido** (paso 7):
   - ✅ Tema (Automático/Claro/Oscuro) y alto contraste en Ajustes → Aspecto (`lib/theme.ts`, `usePrefs`); un script en `index.html` lo aplica antes del primer pintado y la barra del navegador sigue al fondo.
   - ✅ Accesibilidad: los formularios se validan al enviar (`aria-invalid` + mensaje + foco, ya no se deshabilita el botón), `RouteEffects` pone el título de la pestaña y mueve el foco al `<main>` al navegar, el panel de bienvenida deja de girar tras 5 s, región `role="status"` fija en las sugerencias y `scroll-padding-bottom` para que la barra no tape el campo enfocado.
   - ✅ `fix-layout-shift` (medido con Chrome, Slow 4G, sin caché, 390 y 1440 px, contra el build): Modo Objetivo pasaba de CLS 0,069 a 0 (el párrafo «Siguiente» sin contenido no reservaba su línea, el botón «Añadir» subía y bajaba al llegar la cola, y los contenedores de pantalla no tenían `w-full`); Lista: «Compartir» ya no aparece al llegar los productos (se deshabilita). Quedan 0 desplazamientos en todas las pantallas. No se grabó vídeo (sin ffmpeg).
   - ✅ PWA revisada (manifiesto y service worker correctos).
   - ✅ `web-design-guidelines`: sin `transition: all`, sin `div onClick`, sin `outline-none` sin sustituto; `autocomplete="off"` por defecto en `TextField` y en el pegado; `translate="no"` en la marca.
   - ✅ Revisión a 320 px con Chrome sobre el build (claro, oscuro y alto contraste): sin desbordes horizontales ni errores de consola. Encontró un fallo real: la fila Saltar · Deshacer · No hay se salía 24 px en el Modo Objetivo (ahora los dos botones de texto se reparten el ancho). El alto contraste es un esquema único (blanco/negro) que sustituye al tema; Ajustes lo dice.
   - ⏳ Sin hacer del todo: pasada completa de `better-interface` con las siete skills de dominio (se cubrieron accesibilidad, maquetación y pautas web; contraste medido por pares, tipografía y copy quedan sin barrido formal). «Orden habitual» en Tienda no tiene deshacer.
7. 🔧 **Firebase real y despliegue** (paso 8). Hecho en la consola (desde Chrome): proyecto `croist-930bd`, app web «CrossList web», Auth anónima habilitada **sin** «limpieza automática» (borraría a miembros inactivos del hogar), Firestore `eur3` en modo producción, sin Analytics ni Gemini. `.env.local` (ignorado por git) lleva la config web; `.firebaserc` tiene el alias `prod`, y `npm run deploy` despliega con `--project prod`. Desplegado con `npx firebase deploy --only firestore --project prod` y `npm run deploy`. Para republicar: `npm run deploy`. En la base real quedó un hogar de prueba («Mi hogar», miembro «Prueba», producto «Leche»); se puede borrar desde la consola de Firestore.

8. ✅ **Revisión y depuración** (18/12). Se revisó el código buscando fallos y se corrigió:
   - **Compra perdida si otro miembro borraba un producto:** `finishTrip` metía la compra, los borrados y las reaperturas de «No hay» en un único lote atómico; si otro miembro había borrado un producto que se reabría, caía **todo** el lote. Ahora las reaperturas (y `setItemStates`) van en lotes propios (`commitEach`, `src/api/items.ts`) y el rechazo por producto inexistente (`not-found` o `permission-denied`, porque sin documento las reglas no validan la firma) no se avisa. Test: `e2e/offline.spec.ts` (falla con el lote único antiguo). Un `finishTrip` sin nada que cerrar ya no escribe una compra vacía.
   - **Compras reescribibles:** las reglas permitían `update` en `trips`; ahora son inmutables (test en `tests/rules`).
   - **Cabeceras de seguridad** en Hosting (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`).
   - `engines.node` alineado con `.nvmrc` (24); borrado `Placeholder.tsx` (sin uso); `npm audit` sin vulnerabilidades.
   - **Revisado y descartado:** el service worker no recarga la página al actualizarse (`registerSW.js` solo registra, no hay `virtual:pwa-register`), así que no interrumpe una compra; `Timestamp` pendiente se lee con `serverTimestamps: 'estimate'`.
   - **Pendientes resueltos después (18/12):**
     - **Invitaciones con caducidad de 7 días** (`inviteIsFresh` en las reglas: ni se leen ni sirven para unirse pasado ese plazo; el cliente renueva el código a los 6 días, `domain/invites.ts`). `JoinScreen` explica que puede haber caducado.
     - **Salir del hogar** (Ajustes → Hogar): un lote borra la propia ficha y te quita de `members` (`leaveHousehold`). Las reglas solo permiten quitarse a uno mismo y no dejar el hogar vacío, así que **quien está solo no puede salir** (la UI lo explica). Lo que añadió se queda en la lista.
     - **Compra duplicada:** el id de la compra sale de los productos que cierra (`tripIdFor`); si dos miembros terminan a la vez, el segundo lote choca con la compra ya guardada, cae entero y no cuenta `timesBought` dos veces (se ignora ese rechazo solo si la compra ya existe).
     - **«Orden habitual»** ya se puede deshacer (aviso «ORDEN DEL RECORRIDO»).
     - **Pasada de `better-interface`:** contraste medido por pares (36 combinaciones en claro y oscuro, todas cumplen AA; alto contraste es blanco y negro puro), textos de 11-13 px subidos a 12-14 px, vocabulario de la UI revisado y 320 px sin desbordes.
   - **Sigue pendiente:** repetir la prueba en el otro sistema (Android o iPhone) y sin cobertura; borrar el hogar completo y «borrar mis datos» (F2.10).

## 3. Decisiones del usuario (no las cambies sin preguntar)

- **App propia, gratuita, PWA** para Android e iPhone, con hogar compartido en tiempo real desde el principio.
- **Alcance:** F1 y F2 aprobadas.
  - **F3 eliminada.**
  - Se aprobó todo lo marcado como opcional, **salvo el escáner de código de barras y la detección del supermercado**, que se quitaron.
- **Público** desde el inicio. Tono **cercano con chispa**. Supermercados de referencia: Mercadona, Lidl/Aldi, Carrefour/Alcampo/Eroski.
- **Estilos a evitar:** infantil o de juguete, frío o corporativo, recargado y **lento** (el usuario odia lo lento: animaciones de menos de 300 ms).
- **Precio:** se escribe en la tarjeta del objetivo. **Pantalla de inicio:** "inteligente".
- **Dirección visual:** "Panel de salidas", elegida en la página de decisión de impeccable.
  - Boceto aprobado: [`docs/design/boceto-modo-objetivo.html`](design/boceto-modo-objetivo.html). Es una referencia, no una especificación al píxel.
  - Contrato de la pantalla: `.impeccable/surfaces/src-screens-shopscreen-tsx.md`.
  - Consecuencias: el objetivo no lleva icono de producto, el progreso es "7 de 18" sin anillo, no hay etiquetas encima de los títulos ni sombras difusas, y ningún estado se comunica solo con color.

## 4. Reglas de trabajo

- **Git:**
  - **Nunca** añadas `Co-Authored-By: Claude`, "Generated with Claude Code" ni ninguna atribución a la IA. El único autor es el usuario.
  - Email de los commits: `josedanielgarcialeon4@gmail.com`; nombre: `JosedanielDAW`. En cada clon nuevo hay que configurarlos (ver puesta en marcha).
  - Commits en español, imperativo y concisos. Commit y push **solo cuando el usuario lo pide**.
- **Idioma:** UI, textos, documentación y respuestas en español de España; identificadores en inglés.
- **Skills:** úsalas siempre según la tabla de `CLAUDE.md`. No uses `design-taste-frontend`. No instales `firebase-basics`.
- **Firebase CLI:** `npx firebase …` (fijado en devDependencies). Nunca `npx -y firebase-tools@latest`.
- Antes de dar algo por terminado: `npm run typecheck`, `npm run lint`, los tests afectados y, si se toca UI, `npm run e2e`.

## 5. Trucos y avisos técnicos

- **Tailwind v4:** el CSS fuera de capas gana a las utilidades. Las reglas base van en `@layer base` y las clases propias en `@layer components`. Los tokens son variables CSS mapeadas con `@theme inline` y cambian por tema (`data-theme`, `prefers-color-scheme`, `data-contrast="high"`).
- **Prettier** ignora `DESIGN.md`, `PRODUCT.md` y `.impeccable/`, porque los genera y los lee impeccable.
- **Capturas en Chromium headless:** las animaciones CSS solo avanzan cuando se hace una captura. Haz 2 o 3 capturas de calentamiento antes de juzgar el estado final.
- **E2E:** mientras se ve el aviso de deshacer, el botón "Deshacer" fijo se oculta con `visibility`. En los tests, deshaz desde `region "Avisos"`.
- **Python** en Windows: `py -3` (no está en el PATH). Lo usa `ui-ux-pro-max`.
- **Patrón React del proyecto:** el estado derivado de props se calcula durante el render (con `useState` y una comparación), sin efectos. Lo usan `FlapTile`, `RollingText` y `PriceField`.
- Las capturas de revisión (`.impeccable/review/`) y los bocetos de impeccable (`.impeccable/mocks/`) no se suben. Se regeneran si hacen falta.

## 6. Mapa rápido del Modo Objetivo

| Archivo                                             | Qué es                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `src/screens/ShopScreen.tsx`                        | La pantalla (`/comprar`, fuera del marco con pestañas)                                |
| `src/components/flap/`                              | Panel de paletas: `FlapBoard.tsx` y el cálculo de filas y columnas en `flapLayout.ts` |
| `src/components/RollingText.tsx`                    | Total con cifras que ruedan                                                           |
| `src/components/SectionStrip.tsx`                   | Tira de secciones del recorrido                                                       |
| `src/components/PriceField.tsx`                     | Precio en la tarjeta                                                                  |
| `src/components/QueueList.tsx`                      | Cola ("Lo tengo delante") y lista de "No había"                                       |
| `src/components/UndoToastRow.tsx` y `undoToast.tsx` | Aviso de deshacer (Sonner sin estilos, un único aviso)                                |
| `src/state/shopSession.ts`                          | Estado de la compra (Zustand) con pila de deshacer                                    |
| `src/data/demoList.ts`                              | Lista de ejemplo sintética (solo para `/probar`)                                      |
| `src/index.css`                                     | Sistema de diseño: tokens, temas, paletas y animaciones                               |
