# Estado del desarrollo y traspaso

> **Para Claude:** lee este archivo al empezar una sesión nueva, sobre todo en otro ordenador, donde no está la memoria de sesiones anteriores. Mantenlo al día al cerrar cada bloque de trabajo.

Última actualización: **17/12/2026**. Todo está en `main` en GitHub y no queda nada sin subir.

Si el ordenador es nuevo, sigue antes [`PUESTA-EN-MARCHA.md`](PUESTA-EN-MARCHA.md): programas, identidad de git, skills y comprobaciones.

## 1. Dónde estamos

Fase **F1**, según [`PLAN.md`](PLAN.md) §6:

| Paso                          | Estado                                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Dirección de diseño        | ✅ Terminado: "Panel de salidas", [`DESIGN.md`](../DESIGN.md)                                                                               |
| 2. Dominio                    | 🟡 Hechos `ordering`, `queue`, `pricing` y `progress` con tests. **Faltan** `normalize`, `parseList` y `categorize`                         |
| 3. Hogar                      | ⏳ **Siguiente**                                                                                                                            |
| 4. Lista                      | ⏳                                                                                                                                          |
| 5. Modo Objetivo              | 🟡 Pantalla hecha con la lista de ejemplo en memoria. Falta conectarla al hogar, deslizar "Al carro", voz, pantalla encendida y vista Lista |
| 6. Tienda                     | ⏳                                                                                                                                          |
| 7. Pulido                     | ⏳ (incluye el selector de tema y alto contraste en Ajustes)                                                                                |
| 8. Firebase real y despliegue | ⏳ Necesita que el usuario cree el proyecto (ver README)                                                                                    |

**Estado de las comprobaciones:** typecheck y lint limpios; 36 tests unitarios, 11 tests de reglas y 14 E2E (iPhone 13 WebKit y Pixel 7 Chromium) en verde; el build genera el service worker con las fuentes.

## 2. Siguientes pasos, en orden

1. **Terminar el dominio** (`src/domain`, funciones puras con su `*.test.ts`):
   - `normalize.ts`: minúsculas, sin tildes ni cantidades, singular básico ("tomates" → "tomate"). Ahora hay una versión mínima, `normalizeName`, en `src/data/demoList.ts`; muévela al dominio.
   - `parseList.ts`: texto pegado de WhatsApp → `{ name, qty, unit }[]`. Debe manejar viñetas, números, emojis, "2x", "x2", "1kg", "media docena" y duplicados. Prueba con mensajes reales.
   - `categorize.ts` y `src/data/products.es.json`: unos 400 productos con alias, sección e icono. El orden de búsqueda es la memoria del hogar, luego el nombre exacto, luego la primera palabra y, si nada encaja, "Otros".
2. **Hogar** (paso 3). Carga antes las skills `firebase-auth-basics`, `firebase-firestore`, `firestore-rules-creation` y `firebase-security-rules-auditor`.
   - Auth anónima automática al abrir.
   - Crear "Mi hogar".
   - Invitar con `/unirse/:code`: la ruta y `JoinScreen` ya existen como esqueleto.
   - Miembros con color.
   - Hooks de `src/api`: es la única capa que habla con Firestore y convierte `Timestamp` a epoch ms.
   - Las reglas y sus 11 tests ya cubren hogar, miembros e invitaciones. Cualquier campo nuevo se refleja en `firestore.rules` y en `tests/rules/`.
3. **Conectar el Modo Objetivo**: `src/state/shopSession.ts` toma ahora `createDemoItems()`. Pasará a leer los productos del hogar y a escribir sin `await` (offline-first). La cola, el deshacer y el precio ya están resueltos en el estado y el dominio.
4. **Lista** (paso 4): añadir con autocompletado, pegar desde WhatsApp, editar cantidad y nota, agrupar por secciones y compartir como texto. Antes de diseñarla, carga `impeccable` (el contexto se lee de `PRODUCT.md` y `DESIGN.md`) y sigue el mundo del panel de salidas.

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
| `src/data/demoList.ts`                              | Lista de ejemplo sintética (se sustituirá por el hogar)                               |
| `src/index.css`                                     | Sistema de diseño: tokens, temas, paletas y animaciones                               |
