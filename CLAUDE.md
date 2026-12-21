# CrossList: guía para Claude

PWA de lista de la compra que **guía la compra en vivo**. Fija un objetivo ("Ve a por: Leche"); al meterlo en el carro se tacha y aparece el siguiente, en el orden del recorrido del súper. Incluye precio con total en vivo, progreso, gamificación y un hogar compartido en tiempo real.

**Al empezar una sesión, lee `docs/ESTADO.md`**: dónde se quedó el trabajo, los siguientes pasos y las decisiones del usuario. Actualízalo al cerrar cada bloque de trabajo. En un ordenador nuevo, la preparación está en `docs/PUESTA-EN-MARCHA.md`.

**`docs/PLAN.md` es la fuente de verdad**: funcionalidades aprobadas (F1 y F2), modelo de datos y orden de construcción. Léelo antes de diseñar o implementar algo.

La F1 está terminada y desplegada (<https://croist-930bd.web.app>, alias `prod`). El orden de construcción de la F2 está en `docs/PLAN.md` §8: sigue ese orden y su secuencia por bloque.

- No añadas nada de "Fuera de alcance" salvo que el usuario lo pida.
- Si algo cambia, actualiza `docs/PLAN.md` y `README.md`.

## Comandos

- `npm run dev:emu`: emuladores de Firebase + app (no necesita proyecto real).
- `npm run typecheck` · `npm run lint` · `npm run test` · `npm run test:rules` · `npm run e2e` · `npm run build`.
- `npm run deploy`: build y Hosting en el proyecto real (`--project prod`); las reglas se publican aparte con `npx firebase deploy --only firestore --project prod`.
- Antes de dar algo por terminado: typecheck, lint y los tests afectados deben pasar.
- El CLI de Firebase está fijado como devDependency: usa `npx firebase …`, **nunca** `npx -y firebase-tools@latest`.

## Git

- **Nunca** añadas `Co-Authored-By: Claude`, "Generated with Claude Code" ni ninguna atribución a la IA en commits, PRs o releases. El único autor es el usuario.
- Los commits usan el email `josedanielgarcialeon4@gmail.com`; ya está en la config local del repo.
- Mensajes de commit en español, en imperativo y concisos ("Añadir Modo Objetivo").
- Haz commit o push solo cuando el usuario lo pida.

## Convenciones

- **Idioma**: UI, textos, comentarios y documentación de `docs/` en español de España. Identificadores de código en inglés. **`README.md` va en inglés** (decisión del usuario del 21/12/2026, como en su repo JfooD).
- **Vocabulario de la UI**:
  - "Modo Objetivo": el modo guiado.
  - "objetivo": el producto actual.
  - "Al carro": acción principal.
  - "Saltar", "No hay", "Deshacer".
  - "hogar": el grupo que comparte la lista.
- **Reactiva y muy estética**: animaciones físicas e interrumpibles, UI optimista y nada de spinners en interacciones. Respeta `prefers-reduced-motion`.
- **Móvil primero**: se usa con una mano empujando el carro. Acción principal en la zona del pulgar, objetivos táctiles de 56 px o más, texto grande y alto contraste.
- **Offline-first**: todo funciona sin red gracias a `persistentLocalCache`. Las escrituras se lanzan sin `await` en la interacción.
- **Tachado en su sitio**: un producto tachado no salta de posición bajo el dedo. Toda acción de la compra se puede deshacer.
- **Dinero en céntimos** (enteros), con formato `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`.
- **Capas**:
  - `src/domain`: funciones puras, sin Firebase ni React, con su `*.test.ts` al lado.
  - `src/api`: el único sitio que habla con Firestore; convierte `Timestamp` en epoch ms.
  - `src/state`: sesión de compra (Zustand).
  - `src/screens` y `src/components`: solo consumen `api` y `state`.
- **Seguridad**: cualquier colección o campo nuevo se refleja en `firestore.rules`, con su test en `tests/rules/`.

## Skills: úsalas SIEMPRE

Antes de escribir o cambiar UI, carga la skill que corresponda. Al cerrar una pantalla, pasa las auditorías. No improvises diseño sin ellas.

| Momento                                                                                   | Skills                                                                                          |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Dirección de diseño, crear, criticar o pulir pantallas (flujo principal)                  | `impeccable`                                                                                    |
| Paletas, tipografías y guías UX                                                           | `ui-ux-pro-max`: en este equipo ejecuta `py -3 scripts/search.py …` (Python no está en el PATH) |
| Que la PWA se sienta nativa (viewport, safe areas, 100dvh, tap highlight, zoom en inputs) | `mobile-native`                                                                                 |
| Deslizar "Al carro" o "Saltar", arrastrar secciones, hojas inferiores                     | `gestures`                                                                                      |
| Animaciones: tachado, tarjeta del objetivo, contador del total, confeti                   | `animate`, `apple-design`, `emil-design-eng`                                                    |
| Toasts de deshacer                                                                        | `ask-sonner`                                                                                    |
| Color, tipografía y layout                                                                | `better-colors`, `better-typography`, `better-layout`                                           |
| Auditoría antes de cerrar una pantalla                                                    | `better-interface`, `better-accessibility`, `web-design-guidelines`, `fix-layout-shift`         |
| Componentes React y rendimiento                                                           | `vercel-composition-patterns`, `vercel-react-best-practices`                                    |
| Firestore: modelo de datos, consultas, SDK                                                | `firebase-firestore`                                                                            |
| Auth anónima y vincular Google                                                            | `firebase-auth-basics`                                                                          |
| Reglas de seguridad: escribirlas y auditarlas                                             | `firestore-rules-creation`, `firebase-security-rules-auditor`                                   |
| Despliegue en Hosting                                                                     | `firebase-hosting-basics`                                                                       |
| Ver la app en el navegador: capturas móviles, verificación visual                         | `playwright-cli` (`npx playwright cli …`)                                                       |

Solo las lanza el usuario: `/review-animations` (revisar el movimiento) y `/viewport-audit` (barrido de anchos).

No uses `design-taste-frontend` aquí: es para webs corporativas y landings, no para la UI de la app.
