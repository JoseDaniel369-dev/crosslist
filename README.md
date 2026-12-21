# CrossList 🛒

[![CI](https://github.com/JoseDaniel369-dev/crosslist/actions/workflows/ci.yml/badge.svg)](https://github.com/JoseDaniel369-dev/crosslist/actions/workflows/ci.yml)

**Tu lista de la compra que te guía por el súper.**

CrossList fija un **objetivo** ("Ve a por: Leche"). Lo metes en el carro, se tacha con una animación y aparece el siguiente, en el orden del recorrido de tu supermercado. Por el camino:

- apuntas lo que cuesta cada producto y ves el total en vivo;
- sigues tu progreso;
- y, si compras en pareja, os sincronizáis al instante.

Gratis, sin anuncios, sin registro, funciona sin cobertura y se instala en Android e iPhone.

> **Estado:** las **fases 1 y 2 están terminadas y publicadas** en <https://croist-930bd.web.app>, y se han probado en un móvil real.
> El plan completo (funcionalidades, modelo de datos, decisiones y el orden de construcción de la F1 y la F2) está en [docs/PLAN.md](docs/PLAN.md).

## ¿Por qué?

Apuntar la lista en un mensaje obliga a releerla entera cada vez que coges algo. Las apps gratuitas (Bring!, Listonic…) tachan bien, pero **ninguna te guía producto a producto** en español, en Android e iPhone y gratis. CrossList nace para eso.

## Funcionalidades

**F1** = primera versión · **F2** = segunda versión

### 🎯 Modo Objetivo (el núcleo)

- **F1** Un **panel de salidas** fija el objetivo actual: nombre en paletas, cantidad, nota, sección y precio.
- **F1** **"Al carro"** con un botón gigante o deslizando: las paletas giran hacia el siguiente y puedes deshacer al momento.
- **F1** Debajo se ven "Siguiente: X" y la cola de próximos productos.
- **F1** **"Lo tengo delante"**: coge cualquier producto de la cola sin romper el orden.
- **F1** Saltar, No hay y **Deshacer siempre**.
- **F1** Aviso al cambiar de sección, vista Lista alternativa (el producto se tacha en su sitio) y productos añadidos sobre la marcha.
- **F1** Voz opcional ("Ve a por: leche, 2 unidades"), vibración y pantalla siempre encendida.
- **F2** Cantidades parciales (hay 4 de 6) y modo zurdo/diestro.

### 💶 Precio y total

- **F1** Teclado grande para apuntar el precio al meter cada producto en el carro (opcional).
- **F1** **Total acumulado en vivo**, precio × cantidad automático y último precio sugerido a un toque.
- **F2** Avisos de subidas y bajadas de precio, **presupuesto** con barra y estimaciones ("te faltan ~12 €").

### 📊 Progreso

- **F1** Progreso ("7 de 18"), progreso por sección y **mapa de secciones** del recorrido.
- **F2** Cronómetro, tiempo restante estimado, pendientes en el icono de la app y resumen al terminar.

### 🏆 Gamificación (elegante y desactivable con el Modo zen)

- **F1** Micro-celebraciones: un tachado que da gusto, "¡Sección completada!" y confeti discreto al terminar.
- **F2** **Puntuación de cada compra** (sin olvidos, ruta limpia, tiempo y presupuesto), récords, rachas, logros y marcador amistoso en equipo.

### 📝 Planificar

- **F1** Añadir con autocompletado: tu historial más ~690 productos de un diccionario propio (sin iconos).
- **F1** **Pegar la lista desde WhatsApp**: detecta cantidades, quita viñetas y junta duplicados.
- **F1** Clasificación automática por secciones (y recuerda tus correcciones), cantidad y nota, y compartir como texto.
- **F2** "Lo de siempre", plantillas y compartir desde WhatsApp directamente a la app (Android).

### 🏪 Tiendas y recorrido

- **F1** Orden de secciones editable arrastrando; los congelados van al final.
- **F2** Varias tiendas, y la app **aprende el recorrido** de cada una según el orden en que tachas.

### 👥 Compartir en tiempo real

- **F1** Hogar compartido con un enlace de invitación y sincronización instantánea; se ve quién añadió y quién tachó cada producto.
- **F2** Presencia en vivo ("Ana está en Lácteos · 5/12"), encargos en directo, repartir la compra por secciones y vincular Google.

### 📈 Historial

- **F2** Historial de compras, repetir una compra y estadísticas de gasto.

### ✨ Experiencia

- Diseño propio pensado para una mano y animaciones físicas.
- Respuesta instantánea y funcionamiento **sin cobertura**.
- Tema claro, oscuro y alto contraste.
- Accesible, instalable e incluye onboarding.

## Stack

| Capa    | Tecnología                                                                          |
| ------- | ----------------------------------------------------------------------------------- |
| App     | PWA · React 19 · TypeScript · Vite · React Router                                   |
| Estilos | Tailwind CSS v4                                                                     |
| Estado  | Zustand (sesión de compra) · Firestore en tiempo real (datos)                       |
| Backend | Firebase (plan gratuito): Auth anónima, Firestore con caché offline, Hosting        |
| PWA     | vite-plugin-pwa (Workbox) · @vite-pwa/assets-generator                              |
| Tests   | Vitest · @firebase/rules-unit-testing (emulador) · Playwright (iPhone 13 y Pixel 7) |

## Empezar

Requisitos: **Node 24** (`.nvmrc`) y **Java 25+** (para los emuladores de Firebase). Para preparar un ordenador de desarrollo desde cero (git, skills de Claude Code, navegadores de los tests), sigue [docs/PUESTA-EN-MARCHA.md](docs/PUESTA-EN-MARCHA.md).

```bash
git clone https://github.com/JoseDaniel369-dev/crosslist.git
cd crosslist
npm ci
npm run dev:emu
```

`dev:emu` arranca los emuladores de Firebase y la app; no necesita un proyecto real.

- App: <http://localhost:5173>. Desde el móvil, en la misma Wi-Fi, usa la IP que muestra Vite.
- Panel de los emuladores: <http://localhost:4000>

### Conectar con un proyecto real de Firebase

1. Crea un proyecto en <https://console.firebase.google.com> (plan Spark, sin tarjeta; sin Analytics).
2. En **Authentication**, activa el proveedor _Anónimo_ y **desactiva** la «limpieza automática» de cuentas anónimas: borraría a los miembros del hogar que llevan tiempo sin entrar. _Google_ es opcional: solo hace falta para vincular una cuenta y recuperar el hogar en otro móvil (Ajustes → Cuenta); recuerda autorizar también el dominio de Hosting.
3. Crea la **Firestore Database** en modo producción y en una región de la UE (el proyecto actual usa `eur3`).
4. Registra una **app web**, ejecuta `cp .env.example .env.local` y rellénalo con su configuración (`.env.local` no se sube a git; las claves web de Firebase no son secretas: la seguridad la ponen las reglas).
5. Añade el id de tu proyecto a `.firebaserc` con el alias `prod` (el alias `default` es `demo-crosslist`, para los emuladores).
6. Ejecuta `npx firebase login`, publica las reglas y los índices con `npx firebase deploy --only firestore --project prod` y la web con `npm run deploy`.

## Scripts

| Script                                                  | Qué hace                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                                           | App contra el proyecto real (necesita `.env.local`)                  |
| `npm run dev:emu`                                       | Emuladores + app en modo emulador                                    |
| `npm run build`                                         | Typecheck + build de producción con service worker                   |
| `npm run test`                                          | Tests unitarios (Vitest)                                             |
| `npm run test:rules`                                    | Tests de las reglas de seguridad de Firestore (con el emulador)      |
| `npm run e2e`                                           | Tests E2E en iPhone 13 (WebKit) y Pixel 7 (Chromium), con emuladores |
| `npm run lint` · `npm run typecheck` · `npm run format` | Calidad de código                                                    |
| `npm run pwa:assets`                                    | Regenera iconos y favicon a partir de `public/logo.svg`              |
| `npm run deploy`                                        | Build y despliegue en Hosting **del proyecto real** (alias `prod`)   |

## Estructura

```
src/
  main.tsx, App.tsx, routes.tsx   arranque, marco y rutas
  lib/         firebase.ts (init + caché offline + emuladores) y APIs del navegador
  domain/      tipos y lógica pura con tests (parseList, categorize, queue, pricing, progress…)
  data/        secciones del súper y diccionario de productos
  api/         acceso a Firestore (hogares, lista, catálogo; escrituras sin esperar)
  state/       sesión de compra, hogar y preferencias (Zustand)
  screens/     Lista, Comprar (Modo Objetivo), Resumen, Historial, Tiendas, Ajustes, Unirse, Compartir
  components/  piezas de UI reutilizables
tests/rules/   tests de firestore.rules
e2e/           tests Playwright en tamaño móvil
docs/          PLAN.md (plan y decisiones), ESTADO.md (dónde va el desarrollo), PUESTA-EN-MARCHA.md, design/ (boceto aprobado)
scripts/       instalar-skills.sh (skills de Claude Code del proyecto)
.github/       ci.yml: formato, tipos, lint, tests, reglas, E2E y build en cada push
DESIGN.md      sistema de diseño "Panel de salidas"
```

## Hoja de ruta

- [x] Investigación de mercado y plan
- [x] Andamiaje: PWA, Firebase con emuladores, reglas de seguridad y tests
- [x] Dirección de diseño "Panel de salidas" ([DESIGN.md](DESIGN.md)) y Modo Objetivo con la lista de ejemplo
- [x] **F1**: dominio, hogar compartido, lista, Modo Objetivo, tienda con orden de secciones editable, pulido (temas, accesibilidad, layout) y despliegue en Firebase
- [x] Probar la F1 en un móvil real con una compra de verdad (repetir en el otro sistema y sin cobertura)
- [x] **F2** implementada (plan en [docs/PLAN.md §8](docs/PLAN.md), decisiones en §9): varias tiendas, precio avanzado y presupuesto, tiempo y resumen, aprendizaje del recorrido, cantidades parciales, plantillas, presencia en vivo, gamificación, historial, copia de seguridad y modo zurdo
- [x] Auditorías de la F2: contraste (AA en claro, oscuro y alto contraste), pautas de interfaz, movimiento y anchos de 320 a 1920 px
- [x] Desplegar la F2 (reglas y Hosting), activar Google en la consola de Firebase y probarla en un móvil real
- [ ] Probar en el otro sistema (Android o iPhone), sin cobertura y con dos móviles comprando a la vez

## Licencia

[MIT](LICENSE) © 2026 JoseDaniel369-dev
