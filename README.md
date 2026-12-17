# CrossList 🛒

**Tu lista de la compra que te guía por el súper.**

CrossList fija un **objetivo** ("Ve a por: Leche"). Lo metes en el carro, se tacha con una animación y aparece el siguiente, en el orden del recorrido de tu supermercado. Por el camino:

- apuntas lo que cuesta cada producto y ves el total en vivo;
- sigues tu progreso;
- y, si compras en pareja, os sincronizáis al instante.

Gratis, sin anuncios, sin registro, funciona sin cobertura y se instala en Android e iPhone.

> **Estado:** en desarrollo, fase 1. El andamiaje está listo y el diseño y las funcionalidades vienen ahora.
> El plan completo (funcionalidades, modelo de datos y decisiones) está en [docs/PLAN.md](docs/PLAN.md).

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

- **F1** Añadir con autocompletado: tu historial más ~400 productos con icono.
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

Requisitos: **Node 24** (`.nvmrc`) y **Java 21+** (para los emuladores de Firebase). Para preparar un ordenador de desarrollo desde cero (git, skills de Claude Code, navegadores de los tests), sigue [docs/PUESTA-EN-MARCHA.md](docs/PUESTA-EN-MARCHA.md).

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

1. Crea un proyecto en <https://console.firebase.google.com> (plan Spark, sin tarjeta).
2. En **Authentication**, activa los proveedores _Anónimo_ y _Google_.
3. Crea la **Firestore Database** en la región `europe-southwest1` (Madrid).
4. Registra una **app web**, ejecuta `cp .env.example .env.local` y rellénalo con su configuración.
5. Pon el id de tu proyecto en `.firebaserc`, en lugar de `demo-crosslist`.
6. Ejecuta `npx firebase login` y después `npm run dev` (contra el proyecto real) o `npm run deploy` (para publicar).

## Scripts

| Script                                                  | Qué hace                                                        |
| ------------------------------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                                           | App contra el proyecto real (necesita `.env.local`)             |
| `npm run dev:emu`                                       | Emuladores + app en modo emulador                               |
| `npm run build`                                         | Typecheck + build de producción con service worker              |
| `npm run test`                                          | Tests unitarios (Vitest)                                        |
| `npm run test:rules`                                    | Tests de las reglas de seguridad de Firestore (con el emulador) |
| `npm run e2e`                                           | Tests E2E en iPhone 13 (WebKit) y Pixel 7 (Chromium)            |
| `npm run lint` · `npm run typecheck` · `npm run format` | Calidad de código                                               |
| `npm run pwa:assets`                                    | Regenera iconos y favicon a partir de `public/logo.svg`         |
| `npm run deploy`                                        | Build y despliegue en Firebase Hosting                          |

## Estructura

```
src/
  main.tsx, App.tsx, routes.tsx   arranque, marco y rutas
  lib/         firebase.ts (init + caché offline + emuladores) y APIs del navegador
  domain/      tipos y lógica pura con tests (parseList, categorize, queue, pricing, progress…)
  data/        secciones del súper y diccionario de productos
  api/         acceso a Firestore (CRUD + hooks en tiempo real)
  state/       sesión de compra (Zustand)
  screens/     Lista, Comprar (Modo Objetivo), Tiendas, Ajustes, Unirse
  components/  piezas de UI reutilizables
tests/rules/   tests de firestore.rules
e2e/           tests Playwright en tamaño móvil
docs/          PLAN.md (plan y decisiones), ESTADO.md (dónde va el desarrollo), PUESTA-EN-MARCHA.md, design/ (boceto aprobado)
scripts/       instalar-skills.sh (skills de Claude Code del proyecto)
DESIGN.md      sistema de diseño "Panel de salidas"
```

## Hoja de ruta

- [x] Investigación de mercado y plan
- [x] Andamiaje: PWA, Firebase con emuladores, reglas de seguridad y tests
- [x] Dirección de diseño "Panel de salidas" ([DESIGN.md](DESIGN.md)) y Modo Objetivo con la lista de ejemplo
- [ ] **F1**: dominio → hogar → lista → Modo Objetivo conectado → tienda → pulido → despliegue
- [ ] **F2**: gamificación completa, presupuesto, varias tiendas con aprendizaje, presencia en vivo, historial

## Licencia

[MIT](LICENSE) © 2026 JoseDaniel369-dev
