# CrossList 🛒

[![CI](https://github.com/JoseDaniel369-dev/crosslist/actions/workflows/ci.yml/badge.svg)](https://github.com/JoseDaniel369-dev/crosslist/actions/workflows/ci.yml)

**The shopping list that walks you through the supermarket.**

CrossList is an **offline-first progressive web app** (React, TypeScript, Firebase) that guides your shopping trip live. It pins a **target** on screen ("Go get: Milk"). You put it in the cart, it gets crossed off with an animation and the next one appears, in the order you walk through your store. Along the way you can log what each product costs and see the running total, follow your progress and, if you shop as a couple or a family, stay in sync in real time.

> **Completely free.** No ads, no subscription, no sign-up and no paywalled features. It installs on Android and iPhone straight from the browser.

> **Try it:** <https://croist-930bd.web.app>. There is a sample list to test the guided mode without creating anything.

> The app interface is in Spanish (it targets shoppers in Spain and a Spanish product dictionary). Code identifiers and this README are in English; code comments and the project docs in `docs/` are in Spanish.

## Why CrossList?

Keeping the list in a chat message means rereading all of it every time you pick something up. Free list apps (Bring!, Listonic…) are good at crossing things off, but **none of them guides you product by product**, in Spanish, on Android and iPhone, for free. CrossList was built for that:

- It works **without coverage**: the list lives in an offline cache on your phone and syncs when the network is back.
- **No account** and no tracking: you start anonymously; linking a Google account is optional and only used to recover your household on another phone.
- It runs entirely on Firebase's free Spark plan, so it costs nothing to use or to host.

## Highlights

- **Target mode:** a split-flap "departures board" shows the current product (name, quantity, note, aisle and price). "Al carro" (to the cart) is a giant button in the thumb zone or a swipe; Skip, Not available and **Undo** are always there.
- **Store route:** products are queued in the order of your store's sections. Each store has its own order, editable by dragging, and the app **learns the route** from the order in which you cross things off.
- **Prices and budget:** a big numeric keypad for the price, a live total, price × quantity, last price suggested in one tap, price rise and drop alerts, an optional budget bar and estimates ("~€12 left").
- **Real-time household:** share the list with an invite link; see who added and who crossed off each product, who is shopping right now and in which section, and split the trip by sections.
- **Paste from WhatsApp:** paste a list from a message; quantities are detected, bullets removed and duplicates merged. Products are filed into sections automatically, and corrections are remembered.
- **Progress and history:** "7 of 18", a section map, a trip timer with an estimated time left, a summary at the end, trip history, repeat a past trip and spending stats.
- **Tasteful gamification:** a score for each trip, records, streaks and achievements. **Zen mode** turns it all off.
- **Quality:** 370+ unit tests, 70+ security-rule tests against the Firestore emulator, Playwright end-to-end tests on iPhone 13 (WebKit) and Pixel 7 (Chromium), strict TypeScript, ESLint, Prettier and CI on every push.

## Tech stack

| Area     | Technologies                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------- |
| App      | PWA · React 19 · TypeScript 6 · Vite 8 · React Router                                             |
| Styling  | Tailwind CSS v4, self-hosted Sofia Sans, CSS-only motion (no animation library)                   |
| State    | Zustand (shopping session) · Firestore real-time listeners (data)                                 |
| Backend  | Firebase on the free Spark plan: anonymous and Google Auth, Firestore with offline cache, Hosting |
| PWA      | vite-plugin-pwa (Workbox) · @vite-pwa/assets-generator · Web Share Target · Badging · Wake Lock   |
| Tests    | Vitest · @firebase/rules-unit-testing (emulator) · Playwright (iPhone 13 and Pixel 7)             |
| Delivery | Firebase Hosting · GitHub Actions (CI)                                                            |

## Repository structure

```
src/
  main.tsx, App.tsx, routes.tsx   bootstrapping, app frame and routes
  lib/         firebase.ts (init, offline cache, emulators) and browser APIs
  domain/      types and pure logic with tests (parseList, categorize, queue, pricing, learning, scoring…)
  data/        supermarket sections and the product dictionary
  api/         the only layer that talks to Firestore (households, items, trips, presence, templates…)
  state/       shopping session, household and preferences (Zustand)
  screens/     List, Shop (target mode), Summary, History, Stores, Settings, Join, Share
  components/  reusable UI pieces
tests/rules/   tests for firestore.rules
e2e/           Playwright tests at phone size
docs/          PLAN.md (plan and decisions), ESTADO.md (current status), PUESTA-EN-MARCHA.md (dev setup), design/
scripts/       instalar-skills.sh (project skills for Claude Code)
.github/       ci.yml: formatting, types, lint, unit, rules and E2E tests and build on every push
DESIGN.md      "Departures board" design system
PRODUCT.md     users, purpose and tone of the product
```

## Architecture notes

- **Strict layers.** `src/domain` holds pure functions (no Firebase, no React), each with its `*.test.ts` next to it. `src/api` is the only place that talks to Firestore and converts `Timestamp` into epoch milliseconds. Screens and components only consume `api` and `state`.
- **Offline-first and optimistic.** Firestore runs with `persistentLocalCache`, so everything works without a network. Writes are fired without `await` during an interaction: the UI never waits for the network and there are no spinners.
- **Crossed off in place.** A product that is crossed off never jumps away from under your finger, and every shopping action can be undone.
- **Money in cents.** Prices are stored as integer cents to avoid floating-point errors and formatted with `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`.
- **Route learning.** Each store keeps an exponential moving average (α = 0.4) of where each product shows up in your trips. Trips with fewer than 3 products, or crossed off in a burst, are ignored so they cannot spoil the order.
- **Trips are history.** A finished trip is written once and never updated or deleted, so stats and records cannot be rewritten later.
- **Security lives in the rules.** Only members can read or write a household. To join, a user can only add their own uid and must bring a valid invite code for that household. Every collection and field has its tests in `tests/rules/`. The Firebase web config is public by design.
- **Motion with a budget.** UI motion is CSS only, under 300 ms, interruptible and with custom easing curves; `prefers-reduced-motion` is respected everywhere.

## Features in detail

### 🎯 Target mode

- The current product on a split-flap board: name, quantity, note, section code and price.
- **"Al carro"** with a giant button or a swipe: the flaps turn to the next product and Undo is available right away.
- "Next: X" and the queue of upcoming products underneath. **"It's right in front of me"**: take any product from the queue without breaking the order.
- Skip (moves it to the end), Not available (kept for the next trip) and Undo.
- A notice when you change section, an alternative List view (products are crossed off in place) and products added on the go, which slot into the queue.
- **Partial quantities** (you need 6, there are only 4) and a **left/right-handed mode** that moves the buttons to your thumb.
- Optional voice ("Ve a por: leche, 2 unidades"), vibration on Android and a screen that stays on.

### 💶 Prices and total

- A large numeric keypad to log the price as each product goes into the cart (optional).
- **Live running total**, price × quantity and last price suggested in one tap.
- Price rise and drop alerts, an optional **budget** with warnings at 80 % and 100 %, and estimates before and during the trip.

### 📊 Progress

- "7 of 18", progress per section and a **section map** of the route.
- Trip timer, estimated time left based on your pace, pending count on the app icon (Badging API) and a summary at the end.

### 🏆 Gamification (switch it off with Zen mode)

- Micro-celebrations: a satisfying cross-off, "Section done!" and discreet confetti at the end.
- **A score for each trip** (nothing forgotten, clean route, time and budget), records, streaks, achievements and a friendly leaderboard when shopping as a team.

### 📝 Planning

- Quick add with autocomplete from your history plus a dictionary of ~690 products.
- **Paste a list from WhatsApp** or your notes, with a preview.
- Automatic filing into sections (your corrections are remembered for the whole household), quantity and note per product, and sharing the list as text.
- "The usual" (your frequent products in one tap), templates, and sharing from WhatsApp straight into the app (Web Share Target, Android).

### 🏪 Stores and route

- Several stores, each with its own section order, editable by dragging; frozen food goes last by default.
- The app **learns the route** of each store from the order in which you cross things off.

### 👥 Real-time sharing

- A shared household with an invite link and instant sync; you can see who added and who crossed off each product.
- **Live presence** ("Ana is in Dairy · 5/12"), live requests that show up highlighted in the shopper's queue, splitting the trip by sections, and linking a Google account.

### 📈 History and data

- Trip history, repeat a past trip and spending stats per week, month and store.
- Backup (export and import JSON) and "delete my data".

### ✨ Experience

- Own design for one-handed use: main action in the thumb zone and touch targets of 56 px or more.
- Light, dark and high-contrast themes (AA contrast measured in all three), accessible, installable and with an onboarding that includes a sample list.

## Requirements

- **Node.js 24** (see `.nvmrc`).
- **Java 25 or newer**, for the Firebase emulators.

To set up a development machine from scratch (git, Claude Code skills, test browsers), follow [docs/PUESTA-EN-MARCHA.md](docs/PUESTA-EN-MARCHA.md) (in Spanish).

## Getting started

```sh
git clone https://github.com/JoseDaniel369-dev/crosslist.git
cd crosslist
npm ci
npm run dev:emu
```

`dev:emu` starts the Firebase emulators and the app; it does not need a real Firebase project.

- App: <http://localhost:5173>. From your phone on the same Wi-Fi, use the network address Vite prints.
- Emulator UI: <http://localhost:4000>

## Deployment

### Connect a real Firebase project

1. Create a project at <https://console.firebase.google.com> (Spark plan, no card needed; no Analytics).
2. In **Authentication**, enable the _Anonymous_ provider and **turn off** the automatic clean-up of anonymous accounts: it would delete household members who have not opened the app for a while. _Google_ is optional and only needed to link an account and recover the household on another phone (Settings → Account); the Hosting domain must be in the authorized domains.
3. Create the **Firestore Database** in production mode and in an EU region (the current project uses `eur3`).
4. Register a **web app**, run `cp .env.example .env.local` and fill it in with its config. `.env.local` is ignored by git; Firebase web keys are not secrets, the security rules are what protect the data.
5. Add your project id to `.firebaserc` under the `prod` alias (the `default` alias is `demo-crosslist`, for the emulators).

### Publish

```sh
npx firebase login
npx firebase deploy --only firestore --project prod   # rules and indexes first
npm run deploy                                         # build + Hosting
```

Always use the Firebase CLI pinned in `devDependencies` (`npx firebase …`). Publish the rules **before** the app whenever both change.

### Install it on a phone

There is nothing to download from a store: send the link and it opens in the browser.

- **Android (Chrome):** menu ⋮ → "Install app" (or "Add to Home screen").
- **iPhone (Safari):** Share button → "Add to Home Screen".
- To shop together, send the **invite link** from Settings → "Invitar a alguien" instead of the plain link, so the other phone joins your household.

## Scripts

| Script                                                  | What it does                                                           |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                                           | App against the real project (needs `.env.local`)                      |
| `npm run dev:emu`                                       | Emulators + app in emulator mode                                       |
| `npm run build`                                         | Type check + production build with service worker                      |
| `npm run test`                                          | Unit tests (Vitest)                                                    |
| `npm run test:rules`                                    | Firestore security rules tests (with the emulator)                     |
| `npm run e2e`                                           | E2E tests on iPhone 13 (WebKit) and Pixel 7 (Chromium), with emulators |
| `npm run lint` · `npm run typecheck` · `npm run format` | Code quality                                                           |
| `npm run pwa:assets`                                    | Regenerates icons and favicon from `public/logo.svg`                   |
| `npm run deploy`                                        | Build and deploy to Hosting **on the real project** (`prod` alias)     |

## Checks

```sh
npx prettier --check .
npm run typecheck
npm run lint
npm run test
npm run test:rules
npm run e2e
npm run build
```

`test:rules` and `e2e` start the Firebase emulators by themselves. The workflow `.github/workflows/ci.yml` repeats all these checks on every push.

## Project history

The project was built in phases in December 2026: market research and plan, scaffolding (PWA, Firebase emulators, security rules and tests), the "Departures board" design direction ([DESIGN.md](DESIGN.md)), **phase 1** (domain, shared household, list, target mode, store section order, themes, accessibility and deployment, then a real shopping trip on a phone) and **phase 2** (several stores, advanced prices and budget, time and summary, route learning, partial quantities, templates, live presence, gamification, history, backup and left-handed mode). Phase 2 then went through contrast, interface-guideline, motion and viewport audits (320 to 1920 px) before being deployed and tested on a real phone.

The full plan (features, data model, decisions and build order) is in [docs/PLAN.md](docs/PLAN.md), and the current status in [docs/ESTADO.md](docs/ESTADO.md), both in Spanish.

## License

[MIT](LICENSE) © 2026 JoseDaniel369-dev
