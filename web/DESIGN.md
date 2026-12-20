---
name: Sortrace web visualizer
description: Sorting algorithms, recorded once and replayed in both directions.
colors:
  ink: "#1b222e"
  muted: "#5b6478"
  line: "#d5d9e5"
  page: "#f4f5f9"
  card: "#ffffff"
  brand: "#59639a"
  on-brand: "#ffffff"
  dock: "#1b222e"
  dock-text: "#cfd5e3"
  settled: "#0b7f72"
  write: "#c2600c"
  mark: "#885ef6"
  compare: "#e5484d"
  idle: "#858da5"
  ramp-low: "#c9d6e8"
  ramp-mid: "#5f84ad"
  ramp-high: "#142c49"
  wordmark-from: "#fb8c3c"
  dock-edge: "#1b222e"
typography:
  wordmark:
    fontFamily: "ui-monospace, Cascadia Code, JetBrains Mono, Consolas, monospace"
    fontSize: "26px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  body:
    fontFamily: "ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  control:
    fontFamily: "ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  label:
    fontFamily: "ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.06em"
  readout:
    fontFamily: "ui-monospace, Cascadia Code, JetBrains Mono, Consolas, monospace"
    fontSize: "13px"
    fontFeature: "tnum"
  small:
    fontFamily: "ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
rounded:
  swatch: "3px"
  chip: "6px"
  icon: "8px"
  control: "10px"
  dock: "12px"
  panel: "14px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "20px"
components:
  button:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
  segment-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.page}"
    padding: "6px 12px"
  select:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  panel:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.panel}"
    padding: "14px"
  dock:
    backgroundColor: "{colors.dock}"
    textColor: "{colors.dock-text}"
    rounded: "{rounded.dock}"
    padding: "6px 12px"
  dock-icon:
    rounded: "{rounded.icon}"
    size: "32px"
  dock-play:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.icon}"
    size: "32px"
  race-card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.dock}"
    padding: "10px 12px 8px"
  rank-chip:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    rounded: "{rounded.chip}"
    padding: "1px 7px"
---

# Design System: Sortrace web visualizer

## Overview

<!-- markdownlint-disable-next-line MD036 -->
**Creative North Star: "The Replay Deck"**

The page is a playback machine for one recorded run. The canvas is the tape, and the dark dock under it, with go to start, step back, play, step forward and the scrub bar, is the deck you drive it with. Everything else (settings, legend, counters) sits around those two pieces in quiet light chrome, so the eye goes to the moving data and the transport controls first.

The chrome uses the system's own fonts, thin borders and soft corners and stays neutral. Colour is earned by meaning: the four state colours tell you what the algorithm is doing to an element, and they appear nowhere else except the wordmark. Numbers (sizes, positions, counters) are monospace with tabular figures, so they read like a readout and don't jitter while a run plays.

The page rejects three looks. It is not a SaaS landing page (no hero, no marketing copy, no feature grid, no gradient blobs). It is not a cartoonish classroom toy (no mascots, no rainbow chrome). And it does not use colour as decoration.

**Key Characteristics:**

- The canvas and the playback dock carry the page; the chrome recedes.
- State colours are a legend, never ornament.
- Monospace tabular figures for every number that changes.
- Light and dark themes follow the visitor's system setting.
- Flat, bordered content panels; depth only on the dock and on active states.

## Colors

A cool slate neutral palette with one muted indigo for interface actions and four saturated state colours reserved for the data.

### Primary

- **Slate Indigo** (`brand`, #59639a light, #7f89c9 dark): the action colour. Fills the dock's Play button, colours the GitHub link and the size and speed readouts, and tints range inputs (`accent-color`).

### State (the legend)

- **Settled Teal** (`settled`, #0b7f72 light, #22c3b0 dark): an element in its final place. Also tints the scrub bar, because the scrub position is progress toward settled.
- **Write Orange** (`write`, #c2600c light, #fb8c3c dark): a swap or a write.
- **Mark Violet** (`mark`, #885ef6): a pivot or minimum the algorithm is tracking. Also the focus ring and the Race winner card.
- **Compare Red** (`compare`, #e5484d): two elements being compared.
- **Idle Slate** (`idle`, #858da5 light, #3b465c dark): every other element.

In the light theme the four state colours and idle are at least 3:1 on a white card. The wordmark keeps the brighter brand orange (`wordmark-from`, #fb8c3c).

### Neutral

- **Deep Ink** (`ink`, #1b222e light, #e6e9f2 dark): text, and the pressed segment fill.
- **Muted Slate** (`muted`, #5b6478 light, #8e97ad dark): tagline, labels, legend, counters, help text.
- **Hairline** (`line`, #d5d9e5 light, #262f40 dark): every 1px border.
- **Paper** (`page`, #f4f5f9 light, #0c1017 dark): page background.
- **Card** (`card`, #ffffff light, #131924 dark): panels, cards and form controls.
- **Deck Black** (`dock`, #1b222e light, #26304a dark) with **Deck Text** (`dock-text`, #cfd5e3 light, #b8c0d4 dark): the playback dock. It stays dark in both themes. In the dark theme it is lighter than the cards and has a lit 1px edge (`dock-edge`, #46557c) so it still reads as the console.

### Value ramp (Heatmap and Circle)

One steel blue hue, kept apart from the four state hues. `rampColor()` in `web/views.js` interpolates through three custom properties:

| Theme | `ramp-low` | `ramp-mid` | `ramp-high` |
| --- | --- | --- | --- |
| Light | #c9d6e8 | #5f84ad | #142c49 |
| Dark | #2a3a55 | #5b87b3 | #d9e9fb |

Small values sit close to the card and large ones stand out from it, in both themes. Active cells keep their state colour on top: an outline with a card-coloured halo in the heatmap, a wedge that sticks out in the circle. These two views never paint "settled", so the legend swaps that entry for a ramp swatch labelled "Value, low to high".

### Named Rules

**The Ramp Rule.** Values are one hue that changes in lightness. State is a different hue. Don't build a ramp that passes through red, orange, violet or teal.

**The Legend Rule.** The four state colours mean exactly what the legend says. Don't use them for buttons, headings, backgrounds or illustration. Two existing uses are allowed: violet for focus and selection, which is the same "attention" idea as a mark, and teal on the scrub bar for progress. The wordmark's orange to violet gradient on "race" is the one brand exception.

**The One Source Rule.** The canvas reads its colours from the CSS custom properties through `readColors()` in `web/app.js` and refreshes them when the colour scheme changes. Define a colour once in `web/style.css` and never hard code it in JavaScript.

## Typography

**Sans:** the system UI stack (`ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif`) for all prose and controls. **Mono:** `ui-monospace, "Cascadia Code", "JetBrains Mono", Consolas, monospace` for the wordmark and every number, with `font-variant-numeric: tabular-nums` (the `.mono` class). No web fonts are loaded.

### Hierarchy

- **Wordmark** (mono 700, 26px, -0.02em): "sortrace" in lowercase. The "race" half carries the write to mark gradient.
- **Body** (sans 400, 15px, line-height 1.45): tagline and the algorithm description under the player.
- **Control** (sans 600, 14px): buttons, select, segment, and Race card titles.
- **Label** (sans 600, 12px, uppercase, 0.06em tracking): field labels such as ALGORITHM, SIZE, SPEED.
- **Readout** (mono, 13px, tabular figures): dock position ("position / total") with the 12px "next: compare" or "next: write" line under it, keycaps under the dock, footer counters, size and speed values.
- **Small** (sans, 12px): rank chips and Race card statistics.

**The Readout Rule.** Any number that changes while a run plays is set in mono with tabular figures, so its width never shifts.

## Layout

- A single centred column, `max-width: 1160px`, padded 28px 20px 40px (18px 12px 32px under 720px).
- Order from top to bottom: header (wordmark, tagline, source link), settings bar, the stage (or the Race grid), the player (dock and hint line), the legend and counters, the algorithm description (Single only), then the credit line. The legend and counters sit right under the player, so the colours and the numbers are read next to the run.
- The settings bar is one wrapping flex row (gap 10px 14px). Shuffle and the Single/Race control are pushed to the right with `margin-left: auto`.
- In Race mode the player sticks to the bottom of the viewport, so the run can be driven while scrolling through the cards. With one algorithm it sits under the stage, where sticking would cover the chart on short screens.
- Under 560px the source link joins the wordmark's row and the settings pack into three compact rows: the select (its label kept for screen readers only) with Shuffle, the View and Mode segments, and a "Size and speed" button that unfolds the two ranges. In the dock the scrub bar and the readout take the first row and the five transport buttons the second.
- On phones and touch screens (`max-width: 720px` or a coarse pointer) every control is at least 44px tall.
- Stage canvas height is 340px (240px under 720px). Under 560px it is `clamp(150px, 100svh - 480px, 240px)`, so a 320 by 640 screen still shows the whole dock. Race canvases are 130px, and 70px under 560px.
- The Race grid has four columns and two under 900px, with a 12px gap (8px under 560px). Under 560px the cards are compact: name, chart and the steps line only, so most of the race is in view.
- Spacing steps are small and tight: 6, 8, 10, 14 and 20px. The page is dense on purpose, like a control surface.

## Elevation & Depth

Content is flat. Panels, controls and Race cards are separated from the page by tone (`card` on `page`) and a 1px `line` border, with no shadow.

<!-- markdownlint-disable-next-line MD036 -->
**Shadow Vocabulary**

- **Winner ring** (`box-shadow: 0 0 0 1px var(--mark), 0 0 0 4px color-mix(in srgb, var(--mark) 25%, transparent)` with a `mark` border, which together read as a 2px border and a soft halo): the Race card that finished first.

- **Dock shadow** (`dock-shadow`: `0 2px 8px rgb(12 16 23 / 0.18)` light, `0 4px 14px rgb(0 0 0 / 0.55)` dark, with a 1px inset `dock-edge`): the playback dock, soft and close.

- **Rewind cue** (`inset 0 0 0 1.5px var(--settled)` with `settled` glyph): the Play backwards button while a run sits at its end. Without reduced motion it pulses twice, a `settled` ring that grows to 9px and fades.

**The Flat Panel Rule.** Content panels and cards stay flat with 1px borders. Soft elevation and subtle depth are allowed only on the playback dock and on active states (pressed, selected, winning, focused), where depth says "this is live" or "this is the instrument". The dock's shadow stays soft and close, never a heavy drop shadow or glass.

## Shapes

Every corner is softly rounded, and the radius grows with the size of the element: legend swatches 3px, rank chips 6px, dock icon buttons 8px, form controls 10px, the dock and Race cards 12px, the settings bar and stage 14px. Bars on the canvas have rounded tops (up to 3px). Heatmap cells have 2px corners and a 1px gap. Borders are always 1px `line`, except the 2px focus outline.

## Components

### Buttons

Compact and quiet. 14px, weight 600, padding 6px 14px, 10px radius, `card` fill, 1px `line` border, `ink` text. Hover changes the border to `brand`.

The settings bar has one button of this kind, Shuffle, plus the "Size and speed" disclosure on phones (`aria-expanded`, with a chevron that turns over when open). Play lives only in the dock, so there is one primary action on the page.

### Segmented control (View, Mode)

One bordered group, 10px radius, `overflow: hidden`. Buttons are text only in `muted`, padding 6px 12px. The pressed button inverts to an `ink` fill with `page` text. The focus ring is drawn inside the button (`outline-offset: -2px`) because the group clips anything outside.

**The Named Choice Rule.** A choice between modes is a segmented control with every option named and the current one pressed. It is never a toggle that renames itself.

### Select and ranges

The select matches the buttons (padding 6px 10px). It is disabled at 0.55 opacity until the wasm module loads. Range inputs are 110px wide (90px under 720px) and tinted with `brand`. Each has a mono readout beside it in `brand`, weight 600.

### Credit line

The last thing on the page is one quiet line under a 1px `line` rule: "Sortrace C++23 · Header-only · MIT · GitHub · Quick Start · Installation", with the last three as links in `brand`. It is 13px `muted` and wraps on phones. It does not repeat the sentence in the header that says the page runs the library compiled to WebAssembly. There is no code sample and no install steps on the page, because the README and `docs/INSTALL.md` own them and the links go straight there.

### Race summary

One line inside the player, above the dock, shown only in Race: "Fewest steps" on the left and "Most" with the ratio on the right, names in `ink`, numbers in mono. Because it lives in the sticky player, the result stays in view at the finish on every screen. Its height is reserved (two lines under 560px); until everyone finishes it reads "The run with the fewest steps finishes first. A step is one comparison, write or mark." in `muted`, and at the finish the whole line turns `ink`. The place is decided by recorded steps, so every card shows its steps too.

### Loading and failure

While the engine loads, every control is `disabled` at 0.5 opacity and the stage shows idle bars at 0.55 opacity: the values the first run will sort. If the engine cannot load, `body.failed` hides the settings, the player, the legend and the description, and the credit line, and the stage holds only a plain message, a Reload button and a link to the repository.

### Words

The two statistics are "Comparisons" and "Swaps and writes" in both modes. A recorded operation is a "step": a comparison, a swap or write, or a mark. The description says how many steps a run recorded, and Race ranks by steps. The highlighted slots belong to the operation that runs next, so the dock names it: "next: compare" or "next: write".

### Keyboard and screen readers

Space plays or pauses everywhere, the dock included, and Shift+Space plays backwards. The buttons and the select in the settings bar keep Space for themselves, as form controls do. A visually hidden polite live region gives the step and the counts after the run stops moving, never while it plays.

### Playback dock (signature component)

The deck. A `dock` strip with 12px radius and padding 6px 12px that stays dark in both themes, holding go to start, step back, play backwards, play or pause, step forward, the scrub bar (tinted `settled`) and a mono position readout. Play backwards replays the recording in reverse. From step 0 it starts at the end and un-sorts the data. Each play button turns into Pause only while it is the one playing. One dock drives both modes: in Race the position is shared, and each algorithm stops at its own total. Icon buttons are 32px squares (44px on touch) with 8px radius and 16px glyphs. The two play buttons are twins, the same size with a 20px glyph: Play is filled with `brand` and `on-brand`, and Play backwards is outlined with a 1.5px `brand` ring, so the library's idea weighs as much as the obvious action. Hover adds a white 8% wash, or brightens Play. The glyphs are inline SVG drawn with `currentColor`.

Under the dock, a 13px `muted` hint line lists the keys (Space, Shift+Space, Left, Right, Home) as bordered mono keycaps, hidden on touch screens. The same line, in `ink`, weight 600 and announced as a status, carries one of three messages. At step 0 before anything has played: "Recorded once. Play it forwards or backwards." (the only hint a visitor sees with reduced motion, which does not autoplay). At the end of a run: "Recorded once. Play it backwards, or drag the bar back." together with the rewind cue on the Play backwards button. At step 0 after playing backwards: "Back to the recorded input. The algorithm did not run again." On wide screens the hint starts under the scrub bar; its indent is computed from the `--icon` size.

### Panels

The settings bar and the stage: `card` fill, 1px `line` border, 14px radius. The stage canvas is a role="img" with an aria-label.

### Race card

One per algorithm: `card` fill, 1px border, 12px radius, padding 10px 12px 8px. The title row holds the algorithm name (14px, 600) and a rank chip. Under the canvas are four statistics lines in 12px `muted`: Steps, Comparisons, Swaps and writes, and Marks. Steps always equal the other three added up (the final "sorted" step counts as a mark). At the finish the cards reorder by place, with ties keeping their registry order, and go back to the registry order when the run is scrubbed or played backwards. The winner gets a `mark` border, the winner ring, and an `ink` rank chip (white text on `mark` is only 4.2:1). Border and shadow transition over 0.2s.

### Legend

An inline list of 10px swatches (3px radius) with labels in 13px `muted`: Comparing, Swap or write, Pivot or minimum, In final place.

### Focus

Every interactive element shows `outline: 2px solid var(--mark)` with a 2px offset on `:focus-visible`.

## Do's and Don'ts

### Do

- **Do** keep the canvas and the playback dock as the largest, most prominent things on the page.
- **Do** use the state colours (`settled`, `write`, `mark`, `compare`) only for element states, plus the existing focus, winner and scrub uses.
- **Do** define every colour as a custom property in `web/style.css`, with light and dark values, and let `readColors()` pass it to the canvas.
- **Do** set changing numbers in the mono stack with tabular figures.
- **Do** keep content panels flat with a 1px `line` border and 10 to 14px radii.
- **Do** keep the dock dark (`dock`) in both themes.
- **Do** check every layout at the 900, 720 and 560px breakpoints; the page must work on phones.

### Don't

- **Don't** add hero sections, marketing copy, feature grids or gradient blobs. This is not a SaaS landing page.
- **Don't** copy the README onto the page: no code samples, install steps or requirements. One credit line with links is the whole pitch.
- **Don't** add mascots, cartoon illustration or rainbow chrome. This is not a classroom toy.
- **Don't** use colour as decoration; the only gradient is the wordmark's.
- **Don't** add drop shadows or glass to content panels and cards; depth belongs to the dock and active states.
- **Don't** load web fonts; the system stacks are the brand.
- **Don't** hard code colours in `web/app.js` or `web/views.js`.
