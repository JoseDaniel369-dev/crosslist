---
name: CrossList
description: Shopping list that guides the shopping trip live, presented as a split-flap departures board.
colors:
  concourse: "#eef0ec"
  concourse-2: "#e3e6e1"
  rule: "#d4d7d1"
  outline: "#7f848b"
  ink: "#16181b"
  ink-2: "#50555c"
  board: "#16181b"
  flap: "#212428"
  flap-top: "#31363c"
  flap-seam: "#0a0b0d"
  flap-ink: "#f5f3ec"
  board-ink-2: "#9a9fa7"
  board-rule: "#33373d"
  board-outline: "#6e737b"
  board-error: "#ff8a7f"
  signal: "#ffc21a"
  on-signal: "#16181b"
  cart: "#2bb673"
  cart-ink: "#13703f"
  missing: "#e5483a"
  missing-ink: "#b3271a"
typography:
  flap:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "47.5px"
    fontWeight: 800
    lineHeight: "58px"
  figure:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
    fontFeature: "'tnum'"
  price:
    fontFamily: "'Sofia Sans Extra Condensed', 'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "'tnum'"
  action:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
  headline:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.25
    fontFeature: "'tnum'"
  title:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
  button:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
  body:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.375
  caption:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  label:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    letterSpacing: "0.08em"
  status:
    fontFamily: "'Sofia Sans', ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    letterSpacing: "0.08em"
rounded:
  strip: "4px"
  flap: "5.2px"
  chip: "6px"
  control: "12px"
  toast: "16px"
  primary: "18px"
  board: "22px"
spacing:
  tile-gap: "4px"
  flap-row-gap: "6px"
  stack: "10px"
  thumb-gap: "12px"
  board-inner: "14px"
  gutter: "16px"
  undo-reserve: "57px"
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.action}"
    rounded: "{rounded.primary}"
    height: "68px"
    width: "100%"
  button-minor:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "56px"
  button-undo:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "56px"
  board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.flap-ink}"
    rounded: "{rounded.board}"
    padding: "16px 16px 18px"
  flap-tile:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.flap-ink}"
    typography: "{typography.flap}"
    rounded: "{rounded.flap}"
    height: "58px"
  price-field:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.flap-ink}"
    typography: "{typography.price}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "56px"
  section-chip:
    backgroundColor: "{colors.flap-ink}"
    textColor: "{colors.board}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 8px 4px 6px"
  strip-cell-current:
    backgroundColor: "{colors.signal}"
    rounded: "{rounded.strip}"
    height: "22px"
  strip-cell-done:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.concourse}"
    rounded: "{rounded.strip}"
    height: "22px"
  strip-cell-upcoming:
    backgroundColor: "{colors.concourse}"
    rounded: "{rounded.strip}"
    height: "22px"
  queue-row:
    backgroundColor: "{colors.concourse}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    height: "56px"
  undo-row:
    backgroundColor: "{colors.board}"
    textColor: "{colors.flap-ink}"
    rounded: "{rounded.toast}"
    height: "59px"
  status-later:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.status}"
    rounded: "5px"
    padding: "3px 6px"
---

# Design System: CrossList

<!-- impeccable:design-map -->
Name: CrossList
Colors: primary: signal #ffc21a; secondary: board-error #ff8a7f; neutral: concourse #eef0ec; secondary: cart #2bb673; secondary: cart-ink #13703f; secondary: missing #e5483a (+15 more in the sidecar)
Fonts: Sofia Sans Extra Condensed (flap, figure, price); Sofia Sans (action, headline, title, button, body, caption, label, status)
Spacing: tile-gap 4px, flap-row-gap 6px, stack 10px, thumb-gap 12px, board-inner 14px, gutter 16px, undo-reserve 57px
Radius: strip 4px, flap 5.2px, chip 6px, control 12px, toast 16px, primary 18px, board 22px
North Star: "Departures board" ("Panel de salidas")
Rules:
- The One Ink Rule. Board yellow marks only what needs attention right now: the target, its section, the primary action and what was postponed (MÁS TARDE).
- The Never Color Alone Rule. No state depends on color.
- The Ink Per Surface Rule. Every status color has two versions: the vivid one for the dark board and the ink one for the light concourse.
- The Figure On Top Rule. There are no eyebrows or kickers.
- The Tabular Figures Rule. Every number that changes (total, price, progress, section code) uses tabular figures, so nothing jitters when €9.99 becomes €10.00.
- The Fixed Flap Rule. The board always has 2 rows and 58 px tall flaps; columns step through 8, 10, 12 and 14, and the name breaks at the space that balances both rows ("PLÁTANOS / DE CANARIAS").
- The Plate Rule (F2 polish). Screens other than target mode open with a `BoardPlate`: a single line on the `board` background (radius 22, 56 px, upper-case board text, optional rolling figure). It has no flaps and no second row, so it never replaces the target board. Section headers carry a `SectionCode` (route code "01", "02"…), dates a `DateBlock` and scores a segmented `SegmentBar`; all decorative: the equivalent text is always written.
- The Short Entrance Rule. Screen motion: `.screen` (120 ms fade on route change), `.rise` (row: rises 8 px in 180 ms, delay `--i` × 30 ms capped at 3, so the cascade ends at 270 ms; only the first 6 rows), `.grow-x` (bars), `.press` (0.97 scale on press, 90 ms; returns in 160 ms) and `.slide` (onboarding steps). Only `transform`/`opacity`, interruptible; with `prefers-reduced-motion` everything becomes a fade without movement.
- (+3 more)
Don't:
- Don't put eyebrows, kickers or labels above the target's name or a figure.
- Don't use soft shadows or decorative gradients; separate with 1.5 px borders and seams.
- Don't use yellow for anything other than the current target, its section, the primary action or the MÁS TARDE state.
- Don't tell states apart by color alone.
- Don't change the flap size between products or go beyond 2 rows.
- Don't stretch the motion: the whole cascade fits in 300 ms and no interaction shows a spinner.
- Don't use the vivid green or red as text on the concourse; that is what `cart-ink` and `missing-ink` are for.
- Don't go back to the white list with checkboxes and a green accent, or to the dark neon "focus mode".
Map: public/fonts
Full: .impeccable/design-full.md (read a section when you need its detail)
