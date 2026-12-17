# CrossList: asistente de la compra en vivo

## Contexto

**Problema:** la lista de la compra va en un mensaje. Si es larga, hay que releerla entera cada vez que se coge algo.
**Objetivo:** una app 100 % gratuita, para Android e iPhone, que acompañe la compra en vivo:

- Tocas un producto y queda tachado.
- Un **modo guiado** te dice "ve a por X". Cuando lo metes en el carro pasa al siguiente, en el orden del recorrido del súper.
- La lista se comparte en tiempo real con otra persona del hogar.

### Investigación del mercado (diciembre de 2026)

| App                                                  | ¿Qué cubre?                                                     | Precio                    | ¿Le falta algo?                                  |
| ---------------------------------------------------- | --------------------------------------------------------------- | ------------------------- | ------------------------------------------------ |
| Bring!, Listonic, OurGroceries, AnyList, Google Keep | Lista, tachar, categorías u orden por pasillo, compartir        | Gratis (premium opcional) | No tienen un modo guiado de un producto cada vez |
| Easy Shopping List, Grocery – Smart Shopping List    | Aprenden el orden en que tachas                                 | Freemium                  | Solo iOS y sin modo guiado                       |
| Cart Companion                                       | Orden de recorrido óptimo por tienda                            | Gratis                    | Solo iPad, nicho                                 |
| **Olivius**                                          | Modo compra que **enseña el producto actual** (lo más parecido) | Freemium (6,99 $)         | Solo iPhone, en inglés                           |
| Speaking Lists                                       | Tacha o salta productos por voz                                 | 1,99 $                    | Solo iPad, de pago                               |

**Decisión (tomada por el usuario):** crear la app propia. Se toman como referencia:

- Bring!: lista por secciones y compartida.
- Olivius: el producto actual siempre visible y a prueba de toques accidentales.
- Easy Shopping List: aprende el recorrido de cada tienda.

## Decisiones técnicas

- **PWA** (web instalable) con **Vite + React + TypeScript**. Un solo código para Android e iPhone. Coste 0 € (no hay que pagar tienda de apps) y las actualizaciones son instantáneas.
- **Firebase (plan gratuito Spark)** para la sincronización en tiempo real:
  - **Firestore** con `persistentLocalCache` y `persistentMultipleTabManager`. Trae el modo sin conexión de serie: en el súper sin cobertura se sigue tachando y se sincroniza al volver la señal.
  - Se elige en vez de Supabase porque el plan gratuito de Supabase **pausa el proyecto tras 7 días sin uso** y no trae modo sin conexión.
  - **Auth anónima** automática: no hay pantalla de inicio de sesión. Opcionalmente se puede vincular una cuenta de Google para no perder el acceso.
  - **Firebase Hosting** (gratis y con HTTPS, que la PWA necesita). Además sirve en el mismo dominio que `authDomain`, lo que evita problemas de inicio de sesión en iOS.
- Otras piezas:
  - **Zustand** para el estado de la sesión de compra (modo, saltados, pila de deshacer).
  - **React Router** para la navegación.
  - **Tailwind CSS v4** para los estilos.
  - **@dnd-kit/sortable** para reordenar secciones.
  - **vite-plugin-pwa** (Workbox) para el manifest, el service worker y las actualizaciones automáticas.
- APIs del navegador, todas detectando antes si el dispositivo las admite:
  - Screen Wake Lock, para que no se apague la pantalla.
  - `speechSynthesis` con voz es-ES, para decir "Ve a por…".
  - `navigator.vibrate`, solo en Android.
  - Web Share y Clipboard, para compartir la lista y pegarla desde WhatsApp.
- Tests:
  - **Vitest** para la lógica.
  - **@firebase/rules-unit-testing** con el emulador para las reglas de seguridad. Java 25 ya está instalado.
  - **Playwright** para las pruebas E2E en tamaño móvil.
- Entorno comprobado: Node 24, npm 11, Java 25 y git ya están instalados. firebase-tools no lo está: se añade como devDependency y se usa con `npx`.

## Experiencia de usuario

**1. Primera apertura**

- Se inicia una sesión anónima y se crea "Mi hogar".
- "Invitar" genera el enlace `…/unirse/<código>` para enviarlo por WhatsApp.
- Quien lo abre entra en el mismo hogar.
- Si alguien pierde el acceso (borra datos o cambia de móvil), vuelve a abrir el enlace.

**2. Lista (planificar)**

- Barra para añadir con autocompletado a partir de los productos del hogar y del diccionario.
- Botón **"Pegar lista"**: convierte un mensaje de WhatsApp en productos.
  - Separa por líneas o comas.
  - Quita viñetas, números y checkboxes.
  - Detecta cantidades: "2 leches", "leche x2", "1kg patatas", "media docena de huevos".
  - Junta duplicados.
  - Enseña una vista previa antes de importar.
- Cada producto se asigna solo a su sección: Frutas y verduras, Panadería, Carne/Pescado, Lácteos, Despensa, Bebidas, Limpieza, Congelados…
- Si el usuario cambia la sección de un producto, se recuerda para todo el hogar.
- Se puede compartir la lista como texto.

**3. Modo compra** (con interruptor entre _Guiado_ y _Lista_)

- **Guiado:**
  - Tarjeta grande con el producto actual, la cantidad, una nota y la sección.
  - Botón enorme abajo, en la zona del pulgar: **"✓ En el carro"**. También se puede deslizar a la derecha.
  - Botones secundarios:
    - **Saltar**: lo pasa al final de la cola.
    - **No hay**: lo marca como `missing` y se queda en la lista para la próxima compra.
  - Debajo: "Después: Huevos" y la barra de progreso "7 de 18".
  - Al cambiar de sección aparece un aviso: "Pasa a Congelados (3)".
  - Voz opcional: "Ve a por: leche, 2 unidades".
- **Lista:**
  - Todo ordenado según el recorrido.
  - Al tocar, el producto queda tachado y atenuado **en su sitio**, sin saltos bajo el dedo.
  - En ajustes se puede elegir mover los tachados al final.
- **Comunes a los dos modos:**
  - Aviso para **deshacer** (5 s) tras cada acción.
  - Pantalla siempre encendida.
  - Indicador "Sin conexión · se sincronizará".
  - Se pueden añadir productos sobre la marcha.
  - **Comprar en equipo:** si tu pareja tacha algo, desaparece de tu cola guiada al momento.
- **Terminar compra:**
  - Los productos del carro se archivan. Los "No hay" y los pendientes siguen en la lista.
  - Se guarda el recorrido de la compra para que la app aprenda.

**4. Tiendas y ajustes**

- Varias tiendas, cada una con su orden de secciones (se reordena arrastrando).
- Ajustes: voz, vibración, tema claro/oscuro, vincular Google, exportar una copia en JSON.

## Modelo de datos (Firestore)

- `households/{hid}`: `{ name, members: uid[], createdAt }`
- `invites/{code}`: `{ householdId, createdBy, createdAt }`. El código es aleatorio y largo (no se puede adivinar).
- `households/{hid}/items/{id}`: `{ name, normName, qty, unit, note, sectionId, status: 'pending'|'cart'|'missing', addedBy, addedAt, checkedAt, checkedBy }`. Hay una única lista viva por hogar, como en Bring!.
- `households/{hid}/stores/{id}`: `{ name, sectionOrder: string[] }`
- `households/{hid}/products/{normName}`: memoria del hogar, `{ displayName, sectionId, timesBought, lastBoughtAt, rank: { [storeId]: number } }`
- `households/{hid}/trips/{id}`: `{ storeId, startedAt, endedAt, sequence: normName[], missing: string[] }`
- **Reglas** (`firestore.rules`):
  - Solo los miembros (`request.auth.uid in members`) pueden leer y escribir el hogar y sus subcolecciones.
  - Para unirse, el usuario actualiza `members` añadiendo **solo su uid**. La escritura incluye `joinCode`, y la regla comprueba con `get(invites/joinCode).data.householdId == hid`.

## Lógica clave (en `src/domain/`, funciones puras y testeadas)

- `normalize.ts`: pasa a minúsculas, quita tildes y cantidades y singulariza de forma básica ("tomates" → "tomate").
- `parseList.ts`: convierte el texto pegado en `{ name, qty, unit }[]` con las reglas descritas en "Pegar lista".
- `categorize.ts`: busca primero en la memoria del hogar, luego en el diccionario `data/products.es.json` (~400 productos con alias) por nombre exacto, después por la primera palabra que coincida y, si no encuentra nada, asigna "Otros".
- `ordering.ts`:
  - La clave de orden va de 0 a 1.
  - Si el producto tiene `rank[storeId]` aprendido, se usa ese valor.
  - Si no, se usa la media aprendida de su sección en esa tienda.
  - Si tampoco la hay, se usa la posición de la sección en `sectionOrder`.
  - Así el orden de las secciones también se adapta solo.
- `learning.ts`:
  - Al terminar la compra se calcula la posición normalizada de cada producto en `sequence` y se actualiza `rank = EMA(anterior, nueva, α = 0,4)`.
  - Se ignoran las compras con menos de 3 productos y las de tachado en ráfaga (mediana entre toques < 3 s, señal de que se tachó todo en casa).
- Orden por defecto de las secciones (súper típico en España): Frutas y verduras → Panadería → Carne/Charcutería/Pescado → Lácteos y huevos → Despensa → Desayuno y dulces → Bebidas → Limpieza → Higiene → Mascotas/Bebé → **Congelados al final** (para que no se descongelen) → Otros.

## Estructura del proyecto (`C:\Users\josed\Downloads\apps\crossList`)

```
package.json, vite.config.ts, tsconfig.json, index.html, .env.example
firebase.json, .firebaserc, firestore.rules, firestore.indexes.json
public/icons/
src/
  main.tsx, App.tsx, routes.tsx
  lib/        firebase.ts (init + caché offline), wakeLock.ts, speech.ts, haptics.ts
  domain/     types.ts, normalize.ts, parseList.ts, categorize.ts, ordering.ts, learning.ts (+ *.test.ts)
  data/       sections.ts, products.es.json
  api/        household.ts, items.ts, stores.ts, products.ts, trips.ts (CRUD + hooks onSnapshot)
  state/      shopSession.ts (Zustand)
  screens/    Onboarding, Join, List, Shop (GuidedView, ChecklistView), Stores, Settings
  components/ ItemRow, AddItemBar, PasteDialog, UndoToast, ProgressBar, SectionHeader, OfflineBadge
tests/rules/firestore.rules.test.ts
e2e/shopping.spec.ts, e2e/sync.spec.ts, e2e/offline.spec.ts
```

Para el diseño visual, al implementar las pantallas se cargará el skill `frontend-design` o `impeccable`. Pautas:

- Textos grandes y alto contraste.
- Objetivos táctiles de al menos 56 px.
- Acción principal en la zona del pulgar.
- Uso con una mano.

## Fases

1. **MVP (usable en el súper):**
   - Andamiaje Vite + PWA y Firebase con caché offline y auth anónima.
   - Hogar con enlace de invitación y reglas de seguridad.
   - Lista: añadir, autocompletar, pegar desde WhatsApp, editar y borrar.
   - Categorización automática.
   - Modo compra _Lista_ y _Guiado_ (con "Saltar", "No hay" y deshacer).
   - Pantalla encendida y voz opcional.
   - Una tienda por defecto con orden de secciones editable.
   - Sincronización en tiempo real y despliegue en Firebase Hosting.
2. **Inteligencia:**
   - Varias tiendas con aprendizaje del recorrido (`learning.ts`).
   - Resumen al terminar.
   - Historial y frecuentes ("¿Lo de siempre?").
   - Vibración y gestos de deslizar.
   - Vincular cuenta de Google.
3. **Extras:**
   - Dictado por voz para añadir productos (SpeechRecognition, limitado en iOS).
   - Repartirse la lista en equipo ("voy yo a por esto").
   - Precios y presupuesto.
   - Empaquetado con Capacitor si algún día se quiere en Play Store.

## Requisitos por parte del usuario (5 minutos, antes del despliegue)

1. Crear un proyecto en https://console.firebase.google.com (sin tarjeta, plan Spark).
2. Activar Authentication con los proveedores _Anónimo_ y _Google_.
3. Crear la base de datos Firestore en la región `europe-southwest1` (Madrid).
4. Registrar una app web y pegar su config en `.env.local`. Mientras tanto se desarrolla con el **emulador**, así que no bloquea el trabajo.
5. Ejecutar `! npx firebase login` para poder desplegar.

## Verificación

1. `npm run test` (Vitest):
   - `parseList` con mensajes reales de WhatsApp (viñetas, emojis, cantidades, duplicados).
   - `categorize`.
   - `ordering`: sin aprendizaje, con aprendizaje y con mezcla.
   - `learning`: EMA y descarte de ráfagas.
2. `npm run test:rules` (emulador):
   - Alguien que no es miembro no puede leer ni escribir.
   - Unirse con un código válido funciona; con uno inválido o añadiendo a otra persona falla.
3. `npm run e2e` (Playwright, viewports iPhone 13 y Pixel 7, contra el emulador):
   - Pegar lista → modo guiado → tachar 3, saltar 1, "No hay" 1, deshacer → terminar. Los "No hay" siguen en la lista.
   - **Sincronización:** dos contextos del mismo hogar. Se tacha en A y en B sale tachado en menos de 2 s.
   - **Sin conexión:** `context.setOffline(true)`, se tacha, se vuelve a conectar y se sincroniza.
4. Lighthouse: la PWA es instalable y la app carga sin red tras la primera visita.
5. **Prueba real:**
   - `firebase deploy`.
   - Instalar en Android (Chrome → Instalar app) y en iPhone (Safari → Compartir → Añadir a pantalla de inicio).
   - Compra real con un móvil en modo avión un rato: la pantalla no se apaga, la voz suena y los dos móviles se sincronizan.
