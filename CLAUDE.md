# CrossList: guía para Claude

PWA de lista de la compra que **guía la compra en vivo**: lista compartida en tiempo real, tocar para tachar y un modo guiado que dice qué coger en el orden del recorrido del súper. El plan y las decisiones están en `docs/PLAN.md`: léelo antes de diseñar una funcionalidad.

## Comandos

- `npm run dev:emu`: emuladores de Firebase + app (no necesita proyecto real).
- `npm run typecheck` · `npm run lint` · `npm run test` · `npm run test:rules` · `npm run e2e`.
- Antes de dar algo por terminado: typecheck, lint y los tests que toquen deben pasar.

## Convenciones

- **Idioma**: la UI, los textos y los comentarios en español de España. Identificadores de código en inglés.
- **Móvil primero**: se usa con una mano empujando el carro. Acción principal en la zona del pulgar, objetivos táctiles de 56 px como mínimo y texto grande con alto contraste.
- **Offline-first**: todo debe funcionar sin red. Firestore con `persistentLocalCache` ya cubre lecturas y escrituras. No bloquees la UI esperando a la red: las escrituras se lanzan sin `await` en la interacción.
- **Capas**:
  - `src/domain` tiene funciones puras sin Firebase ni React, con su `*.test.ts` al lado.
  - `src/api` es el único sitio que habla con Firestore y convierte `Timestamp` en epoch ms.
  - `src/screens` y `src/components` solo consumen hooks de `api` y `state`.
- **Seguridad**: cualquier colección o campo nuevo se refleja en `firestore.rules` con su test en `tests/rules/`.
- **Tachado en su sitio**: un producto tachado no salta de posición bajo el dedo. Toda acción en la compra se puede deshacer.

## Diseño: skills instaladas y cuándo usarlas

- `impeccable`: dirección de diseño, crítica, auditoría y pulido de pantallas. Es el flujo principal de diseño.
- `ui-ux-pro-max`: buscar paletas, tipografías y guías UX (`python scripts/search.py …`).
- `mobile-native`: que la PWA se sienta nativa (viewport, safe areas, tap highlight, 100dvh, zoom en inputs).
- `gestures`: deslizar para "al carro" o "saltar", arrastrar para reordenar secciones, hojas inferiores.
- `apple-design` · `emil-design-eng` · `animate` · `review-animations`: movimiento y pulido de interacciones.
- `ask-sonner`: toasts de deshacer.
- `better-accessibility` · `better-interface` · `better-colors` · `better-typography` · `better-layout` · `web-design-guidelines`: revisión de accesibilidad y calidad de UI antes de cerrar una pantalla.
- `vercel-react-best-practices` · `vercel-composition-patterns`: rendimiento y arquitectura de componentes React.
- `fix-layout-shift`: auditar saltos de layout.
- `/viewport-audit`: solo la lanza el usuario.
