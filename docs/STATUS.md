# Development status

Read this first when you pick the project up again, especially on another machine. Keep it up to date when a block of work is closed. On a new machine, follow [`SETUP.md`](SETUP.md) first.

**Last update: 21/12/2026.** Phases F1 and F2 are complete, on `main`, released as `v1.0.0` and deployed at <https://croist-930bd.web.app>. They were tested on a real phone and work well. The plan is complete (see [`PLAN.md`](PLAN.md)): what is left are a few checks on real devices and optional decisions.

## 1. Where we are

| Area           | Status                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1             | ✅ Domain, household, list, target mode, store order, polish, deployment, code review and CI                                                                                                                  |
| F2             | ✅ All blocks F2.0–F2.11: active store, several stores, advanced prices and budget, time and summary, route learning, partial quantities, planning, live household, gamification, history, privacy, left hand |
| Visual polish  | ✅ Board language on every screen (see PLAN §7)                                                                                                                                                               |
| Audits (21/12) | ✅ Contrast (AA in all three themes), interface guidelines, motion review and viewport audit (320–1920 px)                                                                                                    |
| Production     | ✅ Rules, indexes and Hosting deployed on the `croist-930bd` project (Spark plan, Firestore `eur3`); Google sign-in enabled and the Hosting domain authorized                                                 |
| GitHub         | ✅ English README and docs, About section with the live URL and topics, release `v1.0.0`, CI green                                                                                                            |

**Latest checks (21/12/2026):** type check, lint and Prettier clean; 371 unit tests, 71 rules tests and 99 E2E tests (plus 43 skipped in WebKit on Windows) green; production build OK. CI on GitHub runs all of them, WebKit included.

## 2. What is left

- **To test on a real phone:**
  - "Vincular con Google" (Settings → Account).
  - The pending count on the app icon (Badging) and sharing into the app (Web Share Target, Android).
  - The swipe velocity threshold (`VELOCITY = 0.55` px/ms in `src/lib/useSwipe.ts`). If a flick of the wrist is not enough, lower it to about 0.3.
  - That no tap on "Al carro" is lost while the board turns (the code does not block it and the E2E tests repeat it, but it is worth a check by thumb).
  - Presence and the trip split between two real phones, the other system (Android or iPhone) and a trip without coverage.
- **Optional decisions:**
  - Landscape on a phone (844 × 390): the thumb zone of target mode takes almost 40 % of the height. Fixing it means a new landscape composition.
  - A privacy notice, if the app is going to be promoted publicly.
  - "Forgotten" in the score means "still pending inside my stretch of the route"; see PLAN §6 if another rule is preferred.
- **Leftover test data:** the production database still has a test household ("Mi hogar", member "Prueba", product "Leche") from the first deployment. It can be deleted from the Firestore console.

## 3. Product decisions

- An own, free PWA for Android and iPhone, with a real-time shared household from day one. F1 and F2 approved; **there is no F3**. The barcode scanner and store detection were dropped.
- Public from the start. Voice: **friendly, with a spark**. Reference supermarkets: Mercadona, Lidl/Aldi, Carrefour/Alcampo/Eroski.
- **Styles to avoid:** childish or toy-like, cold or corporate, cluttered and **slow** (UI motion stays under 300 ms).
- The price is typed on the target card. The start screen is "smart".
- **Visual direction: "Departures board"** ("Panel de salidas"). Approved mockup: [`design/target-mode-mockup.html`](design/target-mode-mockup.html), a reference rather than a pixel-perfect spec. Consequences: no product icon on the target, progress is "7 of 18" without a ring, no labels above titles, no soft shadows, and no state is shown by color alone.
- The product dictionary has **no icons**.

## 4. Working rules

- Commit messages in Spanish, imperative and concise.
- UI text in Spanish (Spain); code identifiers, comments, tests and docs in English.
- Firebase CLI: `npx firebase …` (pinned in `devDependencies`), never `npx -y firebase-tools@latest`.
- Publish the rules **before** the app: `npx firebase deploy --only firestore --project prod`, then `npm run deploy`.
- Keep anonymous Auth **without** automatic clean-up: it would delete household members who have not opened the app for a while.
- Before calling something done: `npm run typecheck`, `npm run lint`, the affected tests and, if the UI changed, `npm run e2e`.

## 5. Technical notes and gotchas

- **Tailwind v4:**
  - CSS outside layers beats utilities: base rules go in `@layer base` and custom classes in `@layer components`. Tokens are CSS variables mapped with `@theme inline` and change per theme (`data-theme`, `prefers-color-scheme`, `data-contrast="high"`).
  - The `@theme` block overrides `--ease-out` and `--ease-in-out` with strong curves, so the `ease-out` and `ease-in-out` utilities use them.
  - `scale-*` utilities write the `scale` property, not `transform`, so they cannot cancel `.press:active { transform: scale(.97) }`. `.press` itself skips `:disabled` and `aria-disabled`.
  - Utility conflicts are decided by the order of the generated CSS, not by the order of the classes: `min-w-0` loses to `MINOR`'s `min-w-[124px]`, so write `min-w-0!`.
- **React pattern of the project:** state derived from props is computed during render (with `useState` and a comparison), never with effects. `FlapTile`, `RollingText`, `PriceField` and `ItemLine` use it.
- **Creating a household waits** for the server (a first-time gesture that needs a network); subcollection listeners wait until the household is no longer a pending local write, to avoid `permission-denied`.
- **Prettier** ignores `DESIGN.md` and `PRODUCT.md` because the design tool generates and reads them.
- **Headless Chromium screenshots:** CSS animations only advance when a screenshot is taken. Take 2 or 3 warm-up screenshots before judging the final state.
- **E2E:** while the undo toast is visible, the fixed "Deshacer" button is hidden with `visibility`. In tests, undo from `region "Avisos"`. The two-device flows run only in Chromium locally.
- `/probar` is the sample list (`useDemoSession`, in memory); a real trip uses `useShopSession`.
- The bottom bar is 56 px tall and `THUMB_ZONE_ABOVE_NAV` depends on that value.

## 6. Quick map of target mode

| File                                                  | What it is                                                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `src/screens/ShopScreen.tsx`                          | The screen (`/comprar`, outside the tabbed frame)                                  |
| `src/components/flap/`                                | Split-flap board: `FlapBoard.tsx` and the row and column layout in `flapLayout.ts` |
| `src/components/RollingText.tsx`                      | Total with rolling figures                                                         |
| `src/components/SectionStrip.tsx`                     | Strip with the sections of the route                                               |
| `src/components/PriceField.tsx`                       | Price on the card                                                                  |
| `src/components/QueueList.tsx`                        | Queue ("Lo tengo delante") and the "No había" list                                 |
| `src/components/UndoToastRow.tsx` and `undoToast.tsx` | Undo toast (unstyled Sonner, a single toast)                                       |
| `src/lib/useSwipe.ts`                                 | Swipe that tracks the finger 1:1 and commits by distance or velocity               |
| `src/state/shopSession.ts`                            | Shopping state (Zustand) with an undo stack                                        |
| `src/data/demoList.ts`                                | Synthetic sample list (only for `/probar`)                                         |
| `src/index.css`                                       | Design system: tokens, themes, flaps and animations                                |
