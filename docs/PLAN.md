# CrossList: plan del producto

> Fuente de verdad de **qué** se construye y **por qué**. Funcionalidades aprobadas el 17/12/2026.
> Leyenda: **F1** primera versión usable en el súper · **F2** segunda versión.

## 1. Contexto

**Problema:** la lista de la compra va en un mensaje. Si es larga, hay que releerla entera cada vez que se coge algo.

**Solución:** una PWA gratuita para Android e iPhone que **fija un objetivo** ("Ve a por: Leche"). Lo metes en el carro, se tacha con una animación y aparece el siguiente, en el orden del recorrido del súper. La lista se comparte en tiempo real con el hogar y funciona sin cobertura.

**Principios:**

- **Reactiva**: todo responde al instante y sin esperar a la red.
- **Muy estética**: animaciones físicas, tipografía cuidada, diseño propio.
- **Para una mano**: se usa empujando el carro.
- **Divertida sin ser infantil.**

### Mercado (investigado en diciembre de 2026)

| App                                               | ¿Qué cubre?                                                    | ¿Le falta algo?                               |
| ------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------- |
| Bring!, Listonic, OurGroceries, AnyList           | Lista compartida, tachar, orden por pasillo (gratis o premium) | No tienen modo guiado de un producto cada vez |
| Easy Shopping List, Grocery – Smart Shopping List | Aprenden el orden en que tachas                                | Solo iOS y sin modo guiado                    |
| Olivius                                           | Modo compra que enseña el producto actual (lo más parecido)    | Solo iPhone, en inglés, freemium              |
| Speaking Lists                                    | Tachar o saltar por voz                                        | Solo iPad, de pago                            |

El **modo guiado con precio, progreso y gamificación, gratis, en español y para Android e iPhone** no existe. Es el hueco que cubre CrossList.

## 2. Funcionalidades

### 2.1 Modo Objetivo (el núcleo)

| Fase | Funcionalidad                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1   | **Panel del objetivo** (un panel de salidas): nombre en paletas, cantidad, nota, sección con su código y precio                                        |
| F1   | **"Al carro"**: botón gigante en la zona del pulgar o deslizar a la derecha. Las paletas giran hacia el siguiente objetivo y sale el aviso de deshacer |
| F1   | Debajo, **"Siguiente: X"** y una **cola** visible con los 3–5 próximos                                                                                 |
| F1   | **"Lo tengo delante"**: tocar cualquier producto de la cola (o buscarlo) para meterlo al carro aunque no sea el objetivo, sin romper el orden          |
| F1   | **Saltar** (lo pasa al final) · **No hay** (queda para la próxima compra) · **Deshacer** siempre disponible                                            |
| F1   | Aviso al cambiar de sección: "Ahora: Congelados · 3 productos"                                                                                         |
| F1   | **Vista Lista** alternativa: todo según el recorrido, tocar = tachado en su sitio (sin saltos bajo el dedo)                                            |
| F1   | Añadir sobre la marcha ("¡se me olvidaba!"): entra en su sitio de la cola                                                                              |
| F1   | **Voz** opcional ("Ve a por: leche, 2 unidades"), **vibración** en Android y **pantalla siempre encendida**                                            |
| F2   | **Cantidades parciales**: si necesitas 6 y solo hay 4, metes 4 al carro y quedan 2 pendientes                                                          |
| F2   | **Modo zurdo/diestro**: los botones se colocan del lado del pulgar                                                                                     |

### 2.2 Precio y total

| Fase | Funcionalidad                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------ |
| F1   | Al meter un producto al carro, **teclado numérico grande** para su precio (opcional; se puede saltar o desactivar) |
| F1   | **Total acumulado en vivo** en el carrito, con un contador animado, visible durante toda la compra                 |
| F1   | **Precio × cantidad** automático (2 × 1,15 € = 2,30 €) y **último precio sugerido** a un toque                     |
| F2   | Aviso de **subidas y bajadas**: "+0,10 € desde la última vez"                                                      |
| F2   | **Presupuesto** opcional: una barra que se llena, con aviso al 80 % y al 100 %                                     |
| F2   | **Estimaciones**: "Lista estimada: ~47 €" antes de ir y "Te faltan ~12 €" durante la compra                        |

### 2.3 Progreso

| Fase | Funcionalidad                                                                              |
| ---- | ------------------------------------------------------------------------------------------ |
| F1   | **Progreso** "7 de 18" en la cabecera y por sección ("Lácteos y huevos · 1 de 4")          |
| F1   | **Mapa de secciones**: una tira con las secciones del recorrido que se van completando (✓) |
| F2   | **Cronómetro** de la compra y **tiempo restante** estimado según tu ritmo                  |
| F2   | **Número de pendientes en el icono de la app** (Badging API)                               |
| F2   | **Resumen al terminar**: tiempo, productos, total y lo que no había                        |

### 2.4 Gamificación (elegante, nada infantil; se apaga con el **Modo zen**)

| Fase | Funcionalidad                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1   | **Micro-celebraciones**: un tachado que da gusto, sonido opcional, aviso de "¡Sección completada!" y confeti discreto al terminar la lista             |
| F2   | **Puntuación de cada compra** (0–100): sin olvidos · ruta limpia (sin volver a secciones ya pasadas) · tiempo frente a tu media · presupuesto cumplido |
| F2   | **Récords** (la compra más rápida, la mejor puntuación) y **rachas** de semanas seguidas con "compra perfecta"                                         |
| F2   | **Logros**: Primera compra, Sin olvidos ×5, Ruta perfecta, Presupuesto cumplido, Congelados al final, 100 tachados, Compra en equipo…                  |
| F2   | **Marcador amistoso** en las compras en equipo (opcional)                                                                                              |
| F2   | **Modo zen**: desactiva puntuación, logros, sonidos y confeti                                                                                          |

### 2.5 Planificar la lista

| Fase | Funcionalidad                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1   | **Añadir rápido** con autocompletado: tu historial + diccionario de ~690 productos (sin icono)                                                   |
| F1   | **Pegar desde WhatsApp o notas**: detecta productos y cantidades ("2 leches", "1kg patatas"), quita viñetas y junta duplicados, con vista previa |
| F1   | **Clasificación automática por secciones**; si corriges una, se recuerda para todo el hogar                                                      |
| F1   | **Cantidad y nota** por producto ("la marca verde")                                                                                              |
| F1   | **Compartir la lista como texto**                                                                                                                |
| F2   | **"Lo de siempre"**: tus productos frecuentes a un toque                                                                                         |
| F2   | **Plantillas** ("Barbacoa", "Desayuno semanal") que se añaden de golpe                                                                           |
| F2   | **Compartir desde WhatsApp directamente a CrossList** (Web Share Target, solo en Android)                                                        |

### 2.6 Tiendas y recorrido

| Fase | Funcionalidad                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------- |
| F1   | Una tienda con el **orden de secciones** editable arrastrando                                           |
| F2   | **Varias tiendas**, cada una con su orden, y **aprendizaje del recorrido** según el orden en que tachas |

### 2.7 Compartir en tiempo real (hogar)

| Fase | Funcionalidad                                                                                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------- |
| F1   | **Hogar compartido** con un enlace de invitación por WhatsApp, sin registro                                             |
| F1   | **Sincronización instantánea**: lo que tacha uno desaparece de la cola del otro                                         |
| F1   | **Quién añadió y quién tachó** cada producto (color o inicial de cada miembro)                                          |
| F2   | **Presencia en vivo**: "Ana está comprando · Lácteos · 5/12"                                                            |
| F2   | **Encargos en directo**: si alguien está comprando y le añades algo, le aparece destacado en su cola ("Nuevo · de Ana") |
| F2   | **Repartir la compra**: cada persona se queda con unas secciones y la cola se divide sola                               |
| F2   | **Vincular una cuenta de Google** para no perder el acceso                                                              |

### 2.8 Historial y estadísticas

| Fase | Funcionalidad                                                                                 |
| ---- | --------------------------------------------------------------------------------------------- |
| F2   | **Historial de compras** (fecha, tienda, total, duración, productos) y **repetir una compra** |
| F2   | **Estadísticas**: gasto por semana, mes y tienda; productos más comprados                     |

### 2.9 Estética y reactividad (en todas las fases)

| Fase | Funcionalidad                                                                                                                      |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| F1   | Diseño propio y cuidado, pensado para una mano: acción principal en la zona del pulgar y objetivos táctiles de 56 px o más         |
| F1   | **Animaciones físicas** (muelles, gestos que siguen al dedo, transiciones interrumpibles); se respeta "reducir movimiento"         |
| F1   | **Respuesta instantánea** (UI optimista): nada espera a la red                                                                     |
| F1   | **Tema claro y oscuro** automático y **modo alto contraste** para la luz del súper                                                 |
| F1   | **Instalable** en Android e iPhone (icono, pantalla de inicio, sin barra del navegador)                                            |
| F1   | **Accesible** (lector de pantalla, contraste AA) y **onboarding de 3 pasos** con una lista de ejemplo para probar el Modo Objetivo |

### 2.10 Privacidad y datos

| Fase | Funcionalidad                                                            |
| ---- | ------------------------------------------------------------------------ |
| F1   | Gratis, sin anuncios, sin cuenta obligatoria y código abierto (MIT)      |
| F2   | **Copia de seguridad** (exportar e importar JSON) y **borrar mis datos** |

### Fuera de alcance (decidido el 17/12/2026)

Escáner de código de barras, detección del súper por ubicación, dictado por voz, notificaciones push, comparador de precios entre tiendas, tarjeta para compartir el resumen, predicción de reposición, recetas y publicación en Play Store. No se proponen salvo que el usuario lo pida.

## 3. Decisiones técnicas

- **PWA** con Vite + React 19 + TypeScript. Un solo código para Android e iPhone, 0 € y actualizaciones instantáneas.
- **Firebase (plan gratuito Spark):**
  - **Firestore** con `persistentLocalCache`: funciona sin conexión y sincroniza en tiempo real.
  - **Auth anónima**, con opción de vincular Google en F2.
  - **Hosting**.
  - Se descartó Supabase porque su plan gratuito pausa el proyecto tras 7 días sin uso y no trae modo offline.
- **Estado y estilos:** Zustand para la sesión de compra (objetivo, cola, deshacer, precio), Tailwind CSS v4, React Router y Sonner para los toasts de deshacer.
- **Movimiento:** CSS, sin librería: giro de paletas en cascada (< 300 ms), cifras que ruedan y pulsación a 0,97, con las curvas de la skill `animate`. Los gestos (deslizar "Al carro") seguirán la skill `gestures`.
- **Dirección de diseño: "Panel de salidas"** (elegida por el usuario el 17/12/2026).
  - Vestíbulo claro y un único panel negro de paletas que fija el objetivo, con tinta amarilla para el objetivo y "Al carro".
  - Tipografía: Sofia Sans y Sofia Sans Extra Condensed, auto-alojadas.
  - Temas claro, oscuro y alto contraste.
  - El sistema está en `DESIGN.md`; el contrato de la pantalla, en `.impeccable/surfaces/`.
  - Por coherencia con el panel, el objetivo no lleva icono de producto y el progreso no usa anillo.
- **APIs del navegador**, siempre comprobando antes si el dispositivo las admite:
  - Screen Wake Lock (pantalla encendida);
  - `speechSynthesis` con voz es-ES;
  - `navigator.vibrate`, solo en Android;
  - Web Share y Clipboard;
  - Badging API (F2);
  - Web Share Target (F2).
- **Precios en céntimos** (enteros) para evitar errores de coma flotante. Se formatean con `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`.
- **Tests:**
  - Vitest para el dominio;
  - `@firebase/rules-unit-testing` con el emulador para las reglas;
  - Playwright en iPhone 13 y Pixel 7 para E2E.

## 4. Modelo de datos (Firestore)

| Ruta                                   | Campos                                                                                                                                                  | Fase |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `households/{hid}`                     | `name, members: uid[], createdAt`                                                                                                                       | F1   |
| `households/{hid}/members/{uid}`       | `displayName, color, joinedAt`                                                                                                                          | F1   |
| `households/{hid}/items/{id}`          | `name, normName, qty, unit, note, sectionId, status ('pending'\|'cart'\|'missing'), priceCents, qtyInCart (F2), addedBy, addedAt, checkedBy, checkedAt` | F1   |
| `households/{hid}/stores/{id}`         | `name, sectionOrder: string[]`                                                                                                                          | F1   |
| `households/{hid}/products/{normName}` | `displayName, sectionId, timesBought, lastBoughtAt, prices: { [storeId]: { lastCents, prevCents, at } }, rank: { [storeId]: number } (F2)`              | F1   |
| `households/{hid}/trips/{id}`          | `storeId, startedAt, endedAt, participants[], sequence: { normName, at, by }[], missing[], totalCents, budgetCents (F2), score (F2), backtracks (F2)`   | F1   |
| `households/{hid}/sessions/{uid}`      | Presencia en vivo: `storeId, currentSectionId, done, total, assignedSections[], updatedAt`                                                              | F2   |
| `households/{hid}/templates/{id}`      | `name, items[]`                                                                                                                                         | F2   |
| `households/{hid}/meta/gamification`   | `streak, records, unlocked: { [achievementId]: at }`                                                                                                    | F2   |
| `invites/{code}`                       | `householdId, householdName, createdBy, inviterName, createdAt`                                                                                         | F1   |

**Reglas:**

- Solo los miembros acceden al hogar y a sus subcolecciones.
- Para unirse, el usuario solo puede añadir su propio uid y debe traer un `joinCode` que exista y apunte a ese hogar.
- Ya está implementado en `firestore.rules`, con 48 tests. Las compras (`trips`) son historial: se crean una vez y no se actualizan ni se borran.
- Las colecciones de la F2 (`sessions`, `templates`, `meta/gamification`) y los campos nuevos (`qtyInCart`, `budgetCents`, `score`…) **no** están aún en las reglas: se añaden, con su test, en el paso de la F2 que los usa.

## 5. Lógica clave (`src/domain`, funciones puras con tests)

| Módulo            | Qué hace                                                                                                                                                                                                                     | Fase |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `normalize.ts`    | Minúsculas, sin tildes ni cantidades, singular básico ("tomates" → "tomate")                                                                                                                                                 | F1   |
| `parseList.ts`    | Texto pegado → `{ name, qty, unit }[]`: viñetas, números, emojis, "2x", "x2", "1kg", "media docena", duplicados                                                                                                              | F1   |
| `categorize.ts`   | Busca en la memoria del hogar, luego en `data/products.es.json` (la frase más larga desde el principio del nombre, que incluye el nombre exacto y la primera palabra; después frases posteriores) y, si no hay nada, "Otros" | F1   |
| `ordering.ts`     | Clave de orden 0..1: el `rank` aprendido (F2) o, si no hay, la posición de la sección en el orden de la tienda                                                                                                               | F1   |
| `queue.ts`        | Cola del Modo Objetivo: objetivo actual, siguientes, saltados al final, "lo tengo delante" y productos añadidos sobre la marcha                                                                                              | F1   |
| `pricing.ts`      | Leer "1,15" como 115 céntimos, total de línea × cantidad, total del carro, último precio sugerido; subida o bajada en F2                                                                                                     | F1   |
| `progress.ts`     | Hechos y total, por sección, secciones completadas                                                                                                                                                                           | F1   |
| `learning.ts`     | Media móvil exponencial (EMA, α = 0,4) de la posición en el recorrido por tienda. Descarta compras de menos de 3 productos o de tachado en ráfaga                                                                            | F2   |
| `scoring.ts`      | Puntuación 0–100: olvidos 40, ruta limpia 25, tiempo 20, presupuesto 15 (si no hay presupuesto, su peso se reparte)                                                                                                          | F2   |
| `achievements.ts` | Reglas de logros, rachas y récords a partir de las compras                                                                                                                                                                   | F2   |

**Orden por defecto de las secciones:** Frutas y verduras → Panadería → Carne/Pescado → Lácteos y huevos → Despensa → Desayuno y dulces → Bebidas → Limpieza → Higiene → Mascotas/Bebé → **Congelados** → Otros.

## 6. Orden de construcción de la F1

1. ✅ **Dirección de diseño** con `impeccable` y `ui-ux-pro-max`: "Panel de salidas", con tokens en `src/index.css`, el sistema en `DESIGN.md` y la pantalla del Modo Objetivo construida con la lista de ejemplo.
2. ✅ **Dominio**: `normalize`, `parseList`, `categorize` (con el diccionario), `ordering`, `queue`, `pricing` y `progress`, todos con tests. ✅ Terminado.
3. ✅ **Hogar**:
   - auth anónima;
   - crear hogar;
   - invitar y unirse;
   - miembros con color;
   - hooks de `src/api`.
4. ✅ **Lista**:
   - añadir con autocompletado;
   - pegar desde WhatsApp;
   - editar cantidad y nota;
   - agrupar por secciones;
   - compartir como texto.
5. ✅ **Modo Objetivo** (terminado y conectado al hogar):
   - tarjeta del objetivo y cola;
   - "Al carro" con botón y gesto de deslizar (a la izquierda, "Saltar");
   - precio con total en vivo;
   - progreso y mapa de secciones;
   - celebraciones (sección completada y confeti al terminar);
   - deshacer, saltar y no hay;
   - añadir sobre la marcha;
   - vista Lista;
   - pantalla encendida, voz, vibración y sonido (opcionales, en Ajustes).
6. ✅ **Tienda** con el orden de secciones editable arrastrando.
7. ✅ **Pulido**: onboarding, temas, accesibilidad, PWA y auditorías (`web-design-guidelines`, `fix-layout-shift`, revisión a 320 px). La pasada formal completa de `better-interface` queda para el cierre de la F2.
8. ✅ **Proyecto real de Firebase** y despliegue en Hosting (<https://croist-930bd.web.app>). Probada por el usuario en un móvil real el 18/12 sin fallos; falta repetirla en el otro sistema y sin cobertura.

## 7. Verificación

- `npm run test`: dominio, con casos reales de mensajes de WhatsApp, precios y colas.
- `npm run test:rules`: reglas de seguridad contra el emulador.
- `npm run e2e`: Playwright en iPhone 13 y Pixel 7, con tres flujos:
  - pegar lista → Modo Objetivo → al carro con precio, saltar, no hay, deshacer → terminar;
  - sincronización entre dos contextos del mismo hogar;
  - funcionamiento sin conexión.
- Revisión visual de cada pantalla con `playwright-cli` (capturas en tamaño móvil) y auditorías de diseño y accesibilidad.
- Prueba real: instalar en Android e iPhone y hacer una compra con un rato en modo avión.

## 8. Orden de construcción de la F2

La F2 se construye en bloques pequeños que se entregan y despliegan por separado. Cada bloque sigue siempre la misma secuencia:

1. **Dominio puro** con sus tests (`src/domain`, sin Firebase ni React).
2. **Datos y reglas**: campos o colecciones nuevas en `firestore.rules`, con su test en `tests/rules/` (crear y actualizar, esquema estricto, tamaños).
3. **API y estado** (`src/api`, `src/state`): escrituras sin `await`, UI optimista.
4. **UI** con las skills de `CLAUDE.md` (móvil primero, zona del pulgar, objetivos de 56 px o más, `prefers-reduced-motion`).
5. **E2E** del flujo nuevo (los de dos dispositivos, solo en Chromium).
6. **Auditoría**: layout shift, 320 px, accesibilidad.
7. **Documentación** (`ESTADO.md`, `PLAN.md`, `README.md`) y **despliegue** (`npx firebase deploy --only firestore --project prod` y `npm run deploy`).

**Condiciones previas:** la F1 ya se probó en un móvil real (sin fallos); conviene repetirla en el otro sistema y sin cobertura, y recoger lo que moleste. Todo lo que apague puntuación, logros, sonidos o confeti respeta el **Modo zen** desde el primer bloque que lo toque.

| Paso  | Bloque                | Qué incluye                                                                                                                                                                                     | Datos y reglas                                                                                                   | Módulos nuevos                                                  |
| ----- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| F2.0  | Preparación           | Tienda activa en el estado (hoy se usa una fija: `DEFAULT_STORE_ID`); ancho máximo de la Lista en escritorio                                                                                    | —                                                                                                                | `state/activeStore.ts`                                          |
| F2.1  | Varias tiendas        | Alta, renombrar, borrar y elegir tienda; cada una con su orden de secciones y sus precios                                                                                                       | `stores` ya admite varias; la tienda activa no se puede borrar si es la única                                    | —                                                               |
| F2.2  | Precio avanzado       | Aviso «+0,10 € desde la última vez» (usa `prevCents`); presupuesto con barra y avisos al 80 % y al 100 %; estimaciones («~47 €», «te faltan ~12 €»)                                             | `trips.budgetCents` opcional (entero ≥ 0)                                                                        | `domain/budget.ts`, `domain/estimate.ts`                        |
| F2.3  | Tiempo y resumen      | Cronómetro, tiempo restante según el ritmo, Badging API (pendientes en el icono, si el dispositivo lo admite) y pantalla de resumen al terminar                                                 | `trips.startedAt` ya existe                                                                                      | `domain/pace.ts`, `screens/TripSummary`                         |
| F2.4  | Aprender el recorrido | Media móvil exponencial (α = 0,4) de la posición de cada producto por tienda al terminar; se descartan compras de menos de 3 productos o con tachado en ráfaga; `ordering` usa `rank` si existe | `products.rank` ya permitido en las reglas                                                                       | `domain/learning.ts`                                            |
| F2.5  | Cantidades parciales  | «Metes 4 de 6, quedan 2»: `qtyInCart`; la cola, el total y el progreso son proporcionales                                                                                                       | `items.qtyInCart` (entero 0..99, ≤ `qty`) en crear, actualizar y la firma de tachado                             | cambios en `queue.ts`, `pricing.ts`, `trip.ts`                  |
| F2.6  | Planificar            | «Lo de siempre» (productos con más `timesBought`), plantillas y compartir desde WhatsApp a la app (Web Share Target, solo Android)                                                              | `templates/{id}` (`name`, `items[]` con límites); `share_target` en el manifiesto y ruta `/compartir`            | `domain/frequent.ts`, `domain/templates.ts`                     |
| F2.7  | Hogar en vivo         | Presencia («Ana está en Lácteos · 5/12»), encargos en directo («Nuevo · de Ana»), repartir secciones y vincular Google                                                                          | `sessions/{uid}` (escribe solo su dueño, leen los miembros); proveedor Google y dominio autorizado en la consola | `domain/assignment.ts`, `api/presence.ts`, `api/accountLink.ts` |
| F2.8  | Gamificación          | Puntuación 0-100 (olvidos 40, ruta limpia 25, tiempo 20, presupuesto 15), récords, rachas semanales, logros, marcador amistoso y **Modo zen**                                                   | `meta/gamification` (solo miembros; validador de mapas y tamaños); `trips.score` y `trips.backtracks`            | `domain/scoring.ts`, `domain/achievements.ts`                   |
| F2.9  | Historial             | Lista de compras (fecha, tienda, total, duración, productos), repetir una compra y estadísticas (gasto por semana, mes y tienda; más comprados)                                                 | Índices en `firestore.indexes.json`; `trips` sigue siendo inmutable                                              | `domain/stats.ts`, `screens/History`                            |
| F2.10 | Privacidad y datos    | Copia de seguridad (exportar e importar JSON) y **borrar mis datos** (salir del hogar ya está hecho en la F1)                                                                                   | Regla de borrado del hogar por el último miembro, desde el cliente (la de salir ya existe)                       | `domain/backup.ts`                                              |
| F2.11 | Zurdo y diestro       | Botones y zona del pulgar espejados; el gesto de deslizar se invierte                                                                                                                           | Preferencia local (`usePrefs.hand`)                                                                              | —                                                               |

**Dependencias:** F2.0 antes de F2.1 y F2.4; F2.2 y F2.3 antes de F2.8 (la puntuación usa presupuesto y tiempo); F2.4 antes de F2.9; F2.5 toca `queue`, `pricing` y `trip`, así que va antes de F2.8 para no recalcular. F2.10 va el último de los que tocan datos porque necesita conocer todas las colecciones.

**Riesgos y decisiones a vigilar:**

- **Cuota de Spark** (50 000 lecturas y 20 000 escrituras al día): la presencia solo escribe al cambiar de sección o de producto, **no** con latido; cada `isMember` de las reglas cuesta una lectura extra (`get()`), así que se mide antes de F2.7.
- **Invitaciones:** ya caducan a los 7 días. Si hiciera falta revocar una antes de tiempo, habría que añadir un botón en Ajustes que borre el código vigente (las reglas ya permiten a un miembro borrarlas).
- **Borrar datos sin Cloud Functions** (no están en Spark): el borrado de subcolecciones lo hace el cliente, así que debe poder reanudarse si se corta.
- **Dos miembros terminando la compra a la vez:** resuelto en la F1 con un id de compra derivado de los productos que cierra (`tripIdFor`): el segundo lote cae entero. Solo queda el caso de más de 400 operaciones (varios lotes), donde los lotes posteriores al primero no están protegidos.
- **Web Share Target** solo existe en Android; **Badging** en iPhone exige la PWA instalada y permiso.
- **WebKit de Playwright en Windows** pierde peticiones del emulador: los E2E de dos dispositivos se ejecutan solo en Chromium (en CI, en Linux, se puede probar a activarlos en WebKit).
- **Vincular Google** requiere habilitar el proveedor en la consola y añadir el dominio de Hosting a los autorizados; hay que gestionar `credential-already-in-use` (la cuenta de Google ya tenía otro hogar).

**Definición de hecho de cada bloque:** typecheck, lint, prettier, tests unitarios, de reglas y E2E en verde; sin desplazamientos de maquetación (CLS 0) ni desbordes a 320 px; desplegado y probado en producción; documentación al día.

## 9. Decisiones tomadas al implementar la F2 (18/12/2026)

La F2 se construyó entera siguiendo §8. Esto es lo que se decidió por el camino y no estaba escrito arriba:

- **Tienda activa:** por dispositivo (`localStorage crosslist.activeStore`). Si no existe o se borra, se usa `principal` y, si tampoco, la primera por nombre. Máximo 8 tiendas. Al borrar una tienda se limpian `prices.<id>` y `rank.<id>` de los productos.
- **Orden con recorrido aprendido:** las secciones siempre mandan; dentro de una sección, primero los productos con `rank` (por posición aprendida) y después el resto por `addedAt`. «Ajustar a tu recorrido real» (Tiendas) propone un orden de secciones a partir de los `rank`.
- **Aprendizaje:** EMA con α = 0,4. Se descartan compras con menos de 3 productos o en ráfaga (más de la mitad de los intervalos por debajo de 2 s). `finishTrip` escribe `rank.{tienda}` con `merge`.
- **Cantidades parciales:** el producto sigue `cart` con `qtyInCart < qty`; el total es proporcional. Al terminar, un producto parcial **no se borra**: vuelve a `pending` con `qty = lo que falta`, `qtyInCart = null` y sin precio. Cuenta igualmente en `timesBought` y en la compra.
- **Nota (0-100):** pesos 40/25/20/15 (olvidos, ruta, tiempo, presupuesto). Lo que no se puede medir (sin presupuesto o sin historial) reparte su peso entre el resto. «Olvidado» = productos aún pendientes al terminar dentro de mis secciones asignadas (todas si no hay reparto). Cada vuelta a una sección ya dejada resta 0,25. Compra perfecta: 0 olvidos, 0 vueltas y nota ≥ 80. En la pantalla de resumen los desgloses se muestran como puntos («50 pts»).
- **Gamificación:** `meta/gamification` (`streak`, `bestStreak`, `lastPerfectWeek` en semana ISO, `records`, `counters`, `unlocked`) se escribe en el **mismo lote** que la compra. **Modo zen** (preferencia del dispositivo): no se calcula nota ni se escribe `meta`, y se apagan confeti, sonido y «sección completada».
- **Presupuesto y hora de inicio** son locales del dispositivo (`state/tripPlan.ts`) y se reinician al terminar; caducan a las 6 h.
- **Presencia y reparto:** `sessions/{uid}` se escribe solo al cambiar de sección o de producto (sin latido) y se considera terminada a los 30 min. Cualquier miembro puede cambiar **solo** `assignedSections` (y `updatedAt`) de una sesión ajena existente. El reparto (`splitSections`) da tramos contiguos del recorrido equilibrados por productos pendientes, y caduca con la compra (6 h). Los productos que añade otro miembro mientras compras se marcan «Nuevo · de Ana».
- **Google:** `linkWithPopup` con redirección de reserva; si la cuenta ya existía (`credential-already-in-use`) se entra en ella y se recupera su hogar con `households where members array-contains uid`. Requiere activar el proveedor y autorizar el dominio en la consola.
- **Historial:** 5.ª pestaña con icono y etiqueta de 12 px; estadísticas calculadas en el cliente sobre las últimas 120 compras (sin índices nuevos). **Desviación del plan:** el gasto se agrupa por **mes y tienda**, no por semana (la semana no añadía información con tan pocas compras). Una compra de una tienda borrada sale como «Tienda eliminada».
- **Plantillas:** `templates/{id}` con `{name, items[{name,qty,unit}]}`; máximo 100 productos y 30 plantillas (la regla limita los productos; las 30 plantillas las aplica solo la interfaz). «Lo de siempre» = productos con 2 o más compras que no están ya pendientes.
- **Web Share Target:** `GET /compartir?title&text&url` → `ShareTargetScreen` reutiliza el panel de pegar con vista previa.
- **Copia de seguridad:** JSON (`domain/backup.ts`, versión 1) con tiendas, productos, plantillas y compras; **sin** lista viva, miembros ni uids. Al importar, tiendas y productos con el mismo id se sobrescriben, las plantillas se suman hasta el tope y las compras que ya existen se respetan (las reglas no dejan reescribirlas).
- **Borrar mis datos:** único miembro → se vacían las subcolecciones, se borran las invitaciones y el hogar, la cuenta de acceso y los datos locales (incluida la caché de Firestore) y se recarga. Con más miembros → sale del hogar y borra la cuenta. Si se corta a medias, el hogar sigue existiendo y basta repetirlo (no hay marca de reanudación automática). Si Firebase pide volver a iniciar sesión (cuenta de Google antigua), solo se cierra la sesión: los datos ya están borrados pero la cuenta de Google queda vacía.
- **Reglas nuevas:** `qtyInCart`, campos opcionales en `trips`, `sessions`, `templates`, `meta/gamification`, borrado del hogar por el último miembro, borrado de `trips` cuando queda un solo miembro y listado de invitaciones por los miembros.

## 10. Pulido visual de la F2 (18/12/2026)

Antes de desplegar, el usuario pidió una app más bonita y dinámica **dentro** de «Panel de salidas». Alcance elegido: pulido ambicioso, todas las pantallas, movimiento físico y breve (< 300 ms, interrumpible). No cambia estructura, comportamiento ni nombres accesibles.

- **Piezas:** `BoardPlate` (placa de cabecera de una línea; es el `h1` en Historial, Ajustes y Tiendas), `SectionCode`, `DateBlock`, `SegmentBar` (nota del resumen), `CountUp` (el total del resumen rueda desde ceros tras girar el panel), botón `TILE` (acciones de la Lista en rejilla 2×2 de 56 px).
- **Movimiento:** `.screen`, `.rise`, `.grow-x`, `.press` y `.slide` en `index.css` (con `--ease-out` y `--ease-in-out`; se retiró una curva de muelle propia tras la revisión de movimiento); indicador deslizante de 3 px (tinta, sin amarillo) en la barra inferior.
- **Desviación del plan:** las transiciones entre pantallas **no** usan `viewTransition`. Una transición de vista captura la página entera y bloquea los toques durante el cambio; en su lugar, `main` se remonta por ruta (`key={pathname}`) con un fundido de 160 ms y cada fila entra con `.rise`. Es más simple, no bloquea nada y la barra inferior no se mueve.
- **Tachado:** `text-decoration` no admite barrido; el tachado aparece con fundido de color (150 ms) y la marca del carro entra con `.pop`. La fila no cambia de sitio.
- **Pendiente:** movimiento en móvil real y las revisiones que solo lanza el usuario. El contraste de las piezas nuevas en oscuro y alto contraste se midió el 21/12 y cumple AA (ver `ESTADO.md`).
- **Auditoría de anchos (21/12):** sin desbordes de 320 a 1920 px en todas las pantallas. Las filas de datos dejan partirse al valor largo, la barra para mover secciones cabe a 320 px y las pestañas se topan a 560 px en escritorio. Queda decidir si el Modo Objetivo necesita otra composición en horizontal.
- **Revisión de movimiento (21/12):** la marca del carro solo salta al pasar al carro (no al montar la Lista); deslizar es asimétrico (cancelar 260 ms elástico, confirmar 180 ms seco); todas las pulsaciones usan `.press`, que no se hunde si el control está deshabilitado. Queda por ajustar en el móvil el umbral de velocidad del deslizamiento.
- **Revisión de movimiento (18/12):** aprobada con cambios, ya aplicados: sin curva inventada, cascada de la Lista en 270 ms, resumen escalonado solo en sus tres primeras secciones, `.rise` solo en las 6 primeras filas y la pulsación breve se mantiene con movimiento reducido.
