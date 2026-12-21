# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Built **for the general public from day one**: anyone in Spain who shops at a supermarket and keeps the list on their phone. They often share the shopping with someone in their household (partner, family, flatmates).

Context of use:
- **In the store**, with one hand pushing the cart and the other holding the phone.
- Under harsh fluorescent light, with noise, people around, interruptions and sometimes no coverage.
- **At home or anywhere**: they write or paste the list (often from a WhatsApp message) before leaving.

Their job:
- pick up everything on the list without rereading all of it every time;
- follow a logical order through the store;
- know how much they have spent;
- coordinate with whoever shares the shopping.

## Product Purpose

CrossList assists the shopping trip **live**. It pins a target ("Ve a por: Leche"); when it goes into the cart it is crossed off and the next one appears, in the order of the supermarket's route.

During the trip it keeps track of:
- the amount spent (optional price per product);
- progress;
- light gamification.

The list is shared in real time with the household. Success = finishing the trip with nothing forgotten, without rereading the list, without walking back through the aisles and knowing what was spent.

## Positioning

Free list apps (Bring!, Listonic, OurGroceries, AnyList) cross things off and sort by aisle, but **none of them guides you product by product** with a single target on screen. CrossList brings together in one gesture ("Al carro"):
- **target mode** ("Modo Objetivo");
- the price with a live total;
- progress;
- gamification.

It is free, with no ads and no account, in Spanish, and for Android and iPhone. The closest alternative (Olivius) is iPhone only, in English and freemium.

## Operating Context

- **Reference supermarkets**: Mercadona, Lidl/Aldi and Carrefour/Alcampo/Eroski. The default section order and the product dictionary start from their typical route.
- **Flow**:
  1. Plan: add, autocomplete or paste from WhatsApp.
  2. Pick the store.
  3. Target mode in the store: into the cart with a price, skip, not available, undo.
  4. Finish: summary; what was not available moves to the next trip.
- **Shopping as a team**: two people from the same household can shop at the same time. What one crosses off disappears from the other's queue.
- **No coverage**: the network often fails inside the supermarket. Everything must work offline.

## Capabilities and Constraints

- Approved features (F1 and F2) and what is out of scope: `docs/PLAN.md` §2.
- An installable **PWA** (React + Vite + Firebase on the free plan). On iOS there is no vibration and no Web Share Target.
- **Free forever**: no ads, no mandatory account (anonymous auth and a household invite link), MIT open source.
- **Language and currency**: Spanish (Spain) and euros (prices in cents).
- **Fixed terminology** (UI terms in Spanish):
  - **Modo Objetivo**: target mode, the guided mode.
  - **objetivo**: the current product.
  - **Al carro**: the primary action.
  - **Saltar**, **No hay**, **Deshacer**: skip, not available, undo.
  - **hogar**: the household, the group that shares the list.
  - **Modo zen**: turns gamification off.

## Brand Commitments

- **Name**: CrossList.
- **Voice: friendly, with a spark.**
  - Informal "tú", short sentences and a touch of humor in the good moments (completing a section, finishing or beating a record).
  - Direct and plain when there is a rush: in buttons, errors and notices during the trip.
  - Never condescending or childish.
- The current logo (`public/logo.svg`) is **provisional** and not binding.

## Evidence on Hand

- Market research in `docs/PLAN.md` §1.
- **There are no users, ratings, testimonials, real screenshots or usage figures yet.** None are made up.

## Product Principles

1. **The target rules.** In the store only one thing matters at a time and the next action is always obvious.
2. **Never make people wait.** Everything responds instantly and works without a network; syncing happens in the background.
3. **One hand, zero fear.** Big targets, nothing jumps under the finger and everything can be undone.
4. **Fun that never gets in the way.** Gamification rewards without interrupting and turns off with Zen mode.
5. **Free and frictionless.** No accounts, no ads and no extra steps between opening the app and starting to shop.

## Accessibility & Inclusion

- General public of any age. Target: **WCAG 2.2 AA**.
- **High-contrast mode** for the harsh supermarket light.
- Large, scalable text.
- Touch targets of 56 px or more.
- Screen reader support and `prefers-reduced-motion`.
- Color is never the only signal of state (crossed off = line + dimmed + icon).
