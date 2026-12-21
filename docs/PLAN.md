# CrossList: architecture, decisions and project status

**Status (December 2026):** phases 1 and 2 are complete, deployed at <https://croist-930bd.web.app> and tested on a real phone (release `v1.0.0`). There is no phase 3: everything approved has been built. The step-by-step development log that used to live in this file is available in the git history.

For setup, features and commands see [`README.md`](../README.md). For the current status, pending checks and technical gotchas see [`STATUS.md`](STATUS.md). To prepare a development machine see [`SETUP.md`](SETUP.md).

Legend: **F1** = first version usable in the supermarket · **F2** = second version.

---

## 1. Goal

**Problem:** the shopping list lives in a chat message. When it is long, you have to reread all of it every time you pick something up.

**Solution:** a free PWA for Android and iPhone that **pins a target** ("Ve a por: Leche"). You put it in the cart, it is crossed off with an animation and the next one appears, in the order of the store's route. The list is shared in real time with the household and works without coverage.

**Principles:**

- **Reactive:** everything responds instantly and never waits for the network.
- **Polished:** physical motion, careful typography, an original design.
- **One-handed:** it is used while pushing the cart.
- **Fun without being childish.**

### Market (researched in December 2026)

| App                                               | What it covers                                                   | What it lacks                         |
| ------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------- |
| Bring!, Listonic, OurGroceries, AnyList           | Shared list, crossing off, aisle order (free or premium)         | No guided, one-product-at-a-time mode |
| Easy Shopping List, Grocery – Smart Shopping List | Learn the order in which you cross things off                    | iOS only and no guided mode           |
| Olivius                                           | A shopping mode that shows the current product (the closest one) | iPhone only, in English, freemium     |
| Speaking Lists                                    | Cross off or skip by voice                                       | iPad only, paid                       |

A **guided mode with prices, progress and gamification, free, in Spanish and for Android and iPhone** did not exist. That is the gap CrossList fills.

## 2. Features

| Area                    | F1                                                                                                                                                                                                                                                                                                | F2                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Target mode             | Split-flap board with name, quantity, note, section code and price; "Al carro" with a button or a swipe; "Next: X" and a queue of 3–5 products; "It's right in front of me"; Skip, Not available and Undo; section change notice; List view; add on the go; voice, vibration and screen wake lock | Partial quantities (4 of 6 in the cart, 2 pending); left/right-handed mode                                                 |
| Prices and total        | Big numeric keypad for the price (optional); live running total; price × quantity; last price suggested                                                                                                                                                                                           | Price rise and drop alerts; optional budget with warnings at 80 % and 100 %; estimates ("~€47" before, "~€12 left" during) |
| Progress                | "7 of 18" and per section; section map of the route                                                                                                                                                                                                                                               | Trip timer and estimated time left; pending count on the app icon (Badging API); summary at the end                        |
| Gamification            | Micro-celebrations: a satisfying cross-off, optional sound, "Section done!" and discreet confetti                                                                                                                                                                                                 | Trip score (0–100), records, weekly streaks, achievements, friendly leaderboard and **Zen mode** (turns all of it off)     |
| Planning                | Quick add with autocomplete (history + ~690-product dictionary); paste from WhatsApp; automatic sections that remember corrections; quantity and note; share as text                                                                                                                              | "The usual"; templates; share from WhatsApp straight into the app (Web Share Target, Android only)                         |
| Stores and route        | One store with a section order editable by dragging                                                                                                                                                                                                                                               | Several stores, each with its own order; route learning from the order in which you cross things off                       |
| Real-time household     | Shared household with an invite link, no sign-up; instant sync; who added and who crossed off each product                                                                                                                                                                                        | Live presence; live requests highlighted in the shopper's queue; split the trip by sections; link a Google account         |
| History and stats       | —                                                                                                                                                                                                                                                                                                 | Trip history and repeat a trip; spending stats per month and store; most bought products                                   |
| Look and responsiveness | One-handed layout with touch targets of 56 px or more; physical, interruptible motion with reduced-motion support; optimistic UI; light, dark and high-contrast themes; installable; accessible (AA) with a 3-step onboarding and a sample list                                                   | —                                                                                                                          |
| Privacy and data        | Free, no ads, no mandatory account, open source (MIT)                                                                                                                                                                                                                                             | Backup (export and import JSON) and "delete my data"                                                                       |

**Out of scope** (decided on 17/12/2026): barcode scanner, store detection by location, voice dictation, push notifications, price comparison between stores, a card to share the summary, restock prediction, recipes and publishing on the Play Store.

## 3. Technical decisions

- **PWA** with Vite, React 19 and TypeScript: one codebase for Android and iPhone, zero cost and instant updates.
- **Firebase on the free Spark plan:**
  - **Firestore** with `persistentLocalCache`: works offline and syncs in real time.
  - **Anonymous Auth**, with an optional Google account link (F2).
  - **Hosting**, with security headers (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`).
  - Supabase was ruled out because its free plan pauses the project after 7 days without use and has no offline mode.
- **State and styling:** Zustand for the shopping session (target, queue, undo, price), Tailwind CSS v4, React Router and Sonner for the undo toasts.
- **Motion:** CSS only, no library: cascading flap turns (< 300 ms), rolling figures and a 0.97 press scale, with strong custom easing curves. Swipes track the finger 1:1.
- **Design direction: "Departures board"** ("Panel de salidas", chosen on 17/12/2026).
  - A light concourse and a single black split-flap board that pins the target, with yellow ink for the target and "Al carro".
  - Typography: Sofia Sans and Sofia Sans Extra Condensed, self-hosted.
  - Light, dark and high-contrast themes. The system is in [`DESIGN.md`](../DESIGN.md) and the approved mockup in [`design/target-mode-mockup.html`](design/target-mode-mockup.html).
  - For consistency with the board, the target has no product icon and progress is not a ring.
- **Browser APIs**, always feature-detected first: Screen Wake Lock, `speechSynthesis` with an es-ES voice, `navigator.vibrate` (Android only), Web Share and Clipboard, Badging API and Web Share Target.
- **Prices in integer cents** to avoid floating-point errors, formatted with `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })`.
- **Tests:** Vitest for the domain, `@firebase/rules-unit-testing` against the emulator for the rules, and Playwright on iPhone 13 and Pixel 7 for end-to-end flows.

## 4. Data model (Firestore)

| Path                                   | Fields                                                                                                                                                  | Phase |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `households/{hid}`                     | `name, members: uid[], createdAt`                                                                                                                       | F1    |
| `households/{hid}/members/{uid}`       | `displayName, color, joinedAt`                                                                                                                          | F1    |
| `households/{hid}/items/{id}`          | `name, normName, qty, unit, note, sectionId, status ('pending'\|'cart'\|'missing'), priceCents, qtyInCart (F2), addedBy, addedAt, checkedBy, checkedAt` | F1    |
| `households/{hid}/stores/{id}`         | `name, sectionOrder: string[]`                                                                                                                          | F1    |
| `households/{hid}/products/{normName}` | `displayName, sectionId, timesBought, lastBoughtAt, prices: { [storeId]: { lastCents, prevCents, at } }, rank: { [storeId]: number } (F2)`              | F1    |
| `households/{hid}/trips/{id}`          | `storeId, startedAt, endedAt, participants[], sequence: { normName, at, by }[], missing[], totalCents, budgetCents (F2), score (F2), backtracks (F2)`   | F1    |
| `households/{hid}/sessions/{uid}`      | Live presence: `storeId, currentSectionId, done, total, assignedSections[], updatedAt`                                                                  | F2    |
| `households/{hid}/templates/{id}`      | `name, items[]`                                                                                                                                         | F2    |
| `households/{hid}/meta/gamification`   | `streak, bestStreak, lastPerfectWeek, records, counters, unlocked: { [achievementId]: at }`                                                             | F2    |
| `invites/{code}`                       | `householdId, householdName, createdBy, inviterName, createdAt`                                                                                         | F1    |

**Security rules** (`firestore.rules`, tested in `tests/rules/`):

- Only members can access a household and its subcollections. Rules are combined with OR and there is no `/{collection}/{docId}` wildcard; every collection has create and update validators with a strict schema and size limits.
- To join, a user can only add their own uid and must bring an invite code that exists, points to that household and is less than 7 days old (the client renews it after 6 days).
- Crossing off is signed (`checkedBy` must be the caller). Trips are history: they are created once and never updated; they can only be deleted when a single member is left.
- A member can only remove themselves from a household and cannot leave it empty. The last member can delete the whole household.
- `sessions/{uid}` is written only by its owner; any member may change only `assignedSections` (and `updatedAt`) of someone else's existing session.

## 5. Domain logic (`src/domain`, pure functions with tests)

| Module                                                              | What it does                                                                                                                                                                                    | Phase |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `normalize.ts`                                                      | Lower case, no accents or quantities, basic singular ("tomates" → "tomate"); keeps "ñ"                                                                                                          | F1    |
| `parseList.ts`                                                      | Pasted text → `{ name, qty, unit }[]`: WhatsApp headers, bullets, numbering, checkboxes, emoji, "2x", "x2", "1kg", "media docena", duplicates                                                   | F1    |
| `categorize.ts`                                                     | Looks up the household's memory, then `data/products.es.json` (longest phrase from the start of the name, then later phrases) and falls back to "Otros"                                         | F1    |
| `ordering.ts`                                                       | Sort key: sections always lead; inside a section, products with a learned `rank` first, then the rest by `addedAt`. Pure drag-and-drop helpers                                                  | F1    |
| `queue.ts`                                                          | Target mode queue: current target, next ones, skipped ones at the end, "it's right in front of me", products added on the go and partial quantities                                             | F1    |
| `pricing.ts`                                                        | Reads "1,15" as 115 cents, line total × quantity (proportional for partial quantities), cart total, last price suggested, rise or drop                                                          | F1    |
| `progress.ts`                                                       | Done and total, per section, completed sections                                                                                                                                                 | F1    |
| `budget.ts`, `estimate.ts`, `pace.ts`                               | Budget thresholds, list estimates and the time left from your pace                                                                                                                              | F2    |
| `learning.ts`                                                       | Exponential moving average (α = 0.4) of each product's position on the route, per store. Ignores trips with fewer than 3 products or crossed off in a burst (more than half the gaps under 2 s) | F2    |
| `scoring.ts`                                                        | Score 0–100: nothing forgotten 40, clean route 25, time 20, budget 15. What cannot be measured spreads its weight over the rest                                                                 | F2    |
| `achievements.ts`                                                   | Achievement rules, streaks and records computed from trips                                                                                                                                      | F2    |
| `assignment.ts`                                                     | Splits the route into contiguous stretches balanced by pending products                                                                                                                         | F2    |
| `frequent.ts`, `templates.ts`, `stats.ts`, `backup.ts`, `plural.ts` | "The usual", templates, spending stats, the backup format and Spanish plural labels                                                                                                             | F2    |

**Default section order:** Frutas y verduras → Panadería → Carne/Pescado → Lácteos y huevos → Despensa → Desayuno y dulces → Bebidas → Limpieza → Higiene → Mascotas/Bebé → **Congelados** → Otros.

## 6. Implementation decisions

- **Active store:** per device (`localStorage crosslist.activeStore`). If it is missing or deleted, `principal` is used, or else the first store by name. Up to 8 stores. Deleting a store clears its `prices.<id>` and `rank.<id>` from the products.
- **Learned route:** "Ajustar a tu recorrido real" (Stores) proposes a section order from the learned `rank` values. `finishTrip` writes `rank.{store}` with `merge`.
- **Price and section memory** is updated when the trip is **finished** (`finishTrip`, one batch), not when a product goes into the cart, which keeps Undo simple.
- **Partial quantities:** the product stays in `cart` with `qtyInCart < qty` and the total is proportional. When the trip finishes, a partial product is **not deleted**: it goes back to `pending` with `qty = what is missing`, no `qtyInCart` and no price. It still counts towards `timesBought` and the trip.
- **Score:** "forgotten" means products still pending when the trip finishes, inside my assigned sections (all of them if the trip is not split). Each return to a section already left takes off 0.25. A perfect trip is 0 forgotten, 0 returns and a score of 80 or more.
- **Gamification:** `meta/gamification` is written in the **same batch** as the trip. **Zen mode** (a device preference) skips the score and `meta` and turns off confetti, sound and "Section done!".
- **Budget and start time** are local to the device (`state/tripPlan.ts`), reset when the trip finishes and expire after 6 hours.
- **Presence and split:** `sessions/{uid}` is written only when the section or the product changes (no heartbeat, to protect the Spark quota) and is considered finished after 30 minutes. The split expires with the trip (6 hours). Products another member adds while you shop are marked "Nuevo · de Ana".
- **Duplicate trips:** the trip id is derived from the products it closes (`tripIdFor`). If two members finish at the same time, the second batch collides with the saved trip and fails as a whole, so `timesBought` is not counted twice.
- **Robust finish:** reopening "not available" products goes in batches of its own, so a product deleted by another member cannot make the whole trip fail.
- **Google:** `linkWithPopup` with a redirect fallback. If the Google account already existed (`credential-already-in-use`), the app signs into it and recovers its household with `households where members array-contains uid`. It needs the provider enabled and the Hosting domain authorized in the Firebase console.
- **History:** a 5th tab; stats are computed on the client over the last 120 trips (no new indexes). Spending is grouped by **month and store** rather than by week, which added nothing with so few trips. A trip from a deleted store shows as "Tienda eliminada".
- **Templates:** up to 100 products each (enforced by the rules) and 30 templates (enforced by the UI). "The usual" means products bought 2 or more times that are not already pending.
- **Web Share Target:** `GET /compartir?title&text&url` reuses the paste panel with its preview.
- **Backup:** JSON, version 1, with stores, products, templates and trips; **without** the live list, members or uids. On import, stores and products with the same id are overwritten, templates are added up to the limit and existing trips are kept (the rules do not allow rewriting them).
- **Delete my data:** as the only member, the subcollections, invites, household, sign-in account and local data (including the Firestore cache) are deleted and the app reloads. With more members, the user leaves the household and deletes their account. If it is interrupted, the household still exists and it is enough to run it again.
- **Screen transitions** do not use `viewTransition`, which captures the whole page and blocks touches during the change. Instead `main` is remounted per route with a short fade and each row enters with `.rise`.
- **The service worker** never reloads the page by itself, so an update can never interrupt a trip.

## 7. Visual polish and audits

- **Polish (18/12/2026):** the board language reaches every screen with `BoardPlate`, `SectionCode`, `DateBlock`, `SegmentBar` and `CountUp`, staggered entrances, a sliding tab indicator and rolling figures. No structure, behavior or accessible name changed.
- **Accessibility and layout:** forms are validated on submit (`aria-invalid`, message and focus), the page title and focus move on every route change, drag-and-drop has keyboard and button alternatives (WCAG 2.5.7), and layout shift is 0 on every screen.
- **Contrast (21/12/2026):** 412 texts and borders per mode measured against their real background in light, dark and high contrast: everything meets AA.
- **Interface guidelines (21/12/2026):** plural labels fixed with `countLabel`, disabled buttons keep focus (`aria-disabled`), long names wrap instead of being truncated.
- **Motion review (21/12/2026):** the cart check mark only animates when the product goes into the cart; swipes are asymmetric (cancel 260 ms with a drawer curve, confirm 180 ms); every press uses `.press`, which never sinks on a disabled control.
- **Viewport audit (21/12/2026):** no overflow from 320 to 1920 px on any screen. Long values in stat rows wrap, the section move bar fits at 320 px and the tab bar is capped at 560 px on desktop. Regression tests live in `e2e/viewport-overflow.spec.ts`.

## 8. Risks and limits

- **Spark quota** (50,000 reads and 20,000 writes a day): presence only writes on section or product changes, and each `isMember` check in the rules costs one extra read.
- **No Cloud Functions on Spark:** deleting subcollections is done by the client, so it must be safe to run again if it is interrupted.
- **Web Share Target** only exists on Android; **Badging** on iPhone needs the installed PWA and permission; iOS has no vibration.
- **Playwright's WebKit on Windows** loses emulator requests, so the two-device E2E flows run only in Chromium locally (CI runs on Linux).
- A trip with more than 400 operations needs several batches, and only the first one is protected against a duplicate finish.

## 9. Build history

1. Market research and plan; scaffolding (PWA, Firebase emulators, security rules and tests); the "Departures board" design direction.
2. **F1:** domain, shared household, list, target mode, store section order, polish (themes, accessibility, layout), deployment on Firebase, a code review (immutable trips, expiring invites, leaving a household, security headers) and a real shopping trip on a phone.
3. **F2**, built in small blocks, each with the same sequence (pure domain with tests → data and rules with tests → API and state → UI → E2E → audit → docs and deployment): active store, several stores, advanced prices and budget, time and summary, route learning, partial quantities, planning, live household, gamification, history, privacy and data, and left-handed mode.
4. Visual polish, the audits above, deployment and a real-phone test (December 2026).

**Definition of done for each block:** type check, lint, Prettier, unit, rules and E2E tests green; no layout shift (CLS 0) or overflow at 320 px; deployed and tested in production; documentation up to date.
