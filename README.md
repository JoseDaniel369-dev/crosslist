# CrossList

**Tu lista de la compra que te guía por el súper.** Apuntas la lista (o la pegas desde WhatsApp), y en la tienda la app te dice qué coger, en el orden del recorrido: lo metes en el carro, se tacha y pasa al siguiente. La lista se comparte en tiempo real con tu hogar y funciona sin cobertura.

> Estado: **andamiaje inicial**. Ver el plan completo en [docs/PLAN.md](docs/PLAN.md).

## Funcionalidades (fase 1)

- Lista compartida del hogar en tiempo real (enlace de invitación, sin registro).
- Pegar una lista desde un mensaje: detecta productos, cantidades y duplicados.
- Clasificación automática por secciones del súper (congelados al final).
- **Modo compra**: vista _Lista_ (tocar = tachado) y vista _Guiado_ ("Ve a por: leche" → al carro → siguiente), con "Saltar", "No hay" y deshacer.
- Pantalla siempre encendida durante la compra y voz opcional.
- Offline-first: tacha sin cobertura y se sincroniza al volver la red.

## Stack

| Capa    | Tecnología                                                                   |
| ------- | ---------------------------------------------------------------------------- |
| App     | PWA · React 19 · TypeScript · Vite · React Router                            |
| Estilos | Tailwind CSS v4                                                              |
| Estado  | Zustand (sesión de compra) · Firestore en tiempo real (datos)                |
| Backend | Firebase (plan gratuito): Auth anónima, Firestore con caché offline, Hosting |
| PWA     | vite-plugin-pwa (Workbox) · @vite-pwa/assets-generator                       |
| Tests   | Vitest · @firebase/rules-unit-testing (emulador) · Playwright (móvil)        |

## Empezar

Requisitos: Node 20+, Java 21+ (para los emuladores de Firebase).

```bash
npm install
npm run dev:emu      # emuladores de Firebase + app en modo emulador (no necesita proyecto real)
```

- App: http://localhost:5173 (también accesible desde el móvil en la misma Wi-Fi: usa la IP que muestra Vite).
- Emulator UI: http://localhost:4000

### Conectar con un proyecto real de Firebase

1. Crea un proyecto en <https://console.firebase.google.com> (plan Spark, sin tarjeta).
2. **Authentication** → activa los proveedores _Anónimo_ y _Google_.
3. **Firestore Database** → crear en la región `europe-southwest1` (Madrid).
4. Registra una **app web** y copia su config: `cp .env.example .env.local` y rellénalo.
5. Cambia `demo-crosslist` por el id de tu proyecto en `.firebaserc`.
6. `npx firebase login` y luego `npm run dev` (contra el proyecto real) o `npm run deploy`.

## Scripts

| Script               | Qué hace                                                        |
| -------------------- | --------------------------------------------------------------- |
| `npm run dev`        | App contra el proyecto real (necesita `.env.local`)             |
| `npm run dev:emu`    | Emuladores + app en modo emulador                               |
| `npm run build`      | Typecheck + build de producción con service worker              |
| `npm run test`       | Tests unitarios (Vitest)                                        |
| `npm run test:rules` | Tests de las reglas de seguridad de Firestore (con el emulador) |
| `npm run e2e`        | Tests E2E en iPhone 13 (WebKit) y Pixel 7 (Chromium)            |
| `npm run lint`       | ESLint                                                          |
| `npm run pwa:assets` | Regenera iconos y favicon a partir de `public/logo.svg`         |
| `npm run deploy`     | Build y despliegue en Firebase Hosting                          |

## Estructura

```
src/
  main.tsx, App.tsx, routes.tsx   arranque, marco y rutas
  lib/        firebase.ts (init + caché offline + emuladores); wakeLock, speech, haptics (fase 1)
  domain/     tipos y lógica pura testeada: normalize, parseList, categorize, ordering, learning
  data/       secciones del súper (orden por defecto) y diccionario de productos
  api/        acceso a Firestore (CRUD + hooks en tiempo real)           (fase 1)
  state/      sesión de compra (Zustand)                                 (fase 1)
  screens/    Lista, Comprar, Tiendas, Ajustes, Unirse
  components/ piezas de UI reutilizables                                 (fase 1)
tests/rules/  tests de firestore.rules
e2e/          tests Playwright en tamaño móvil
docs/PLAN.md  plan del producto y decisiones
```
