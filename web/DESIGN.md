---
name: Sortrace web visualizer
description: Sorting algorithms, recorded once and replayed in both directions.
colors:
  ink: "#161718"
  muted: "#5c5e62"
  line: "#d9d7d0"
  page: "#eeede9"
  card: "#f7f6f3"
  brand: "#74643c"
  dock: "#18191b"
  dock-text: "#d6d5d0"
  dock-edge: "#3a362c"
  dock-accent: "#d8c89a"
  play: "#ecebe6"
  on-play: "#111213"
  settled: "#0c7a6c"
  write: "#b55812"
  mark: "#6e4fd6"
  compare: "#c93a3f"
  idle: "#838589"
  ramp-low: "#d5dce4"
  ramp-mid: "#5d7389"
  ramp-high: "#1c2a38"
  wordmark-from: "#fb8c3c"
typography:
  wordmark:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "clamp(38px, 7vw, 76px)"
    fontWeight: 700
    letterSpacing: "-0.045em"
    lineHeight: 0.95
  tagline:
    fontFamily: "Newsreader, ui-serif, Georgia, serif"
    fontSize: "clamp(19px, 2.2vw, 26px)"
    fontStyle: "italic"
    lineHeight: 1.25
  figure-title:
    fontFamily: "Newsreader, ui-serif, Georgia, serif"
    fontSize: "clamp(22px, 3vw, 30px)"
    fontWeight: 600
    lineHeight: 1.1
  body:
    fontFamily: "Newsreader, ui-serif, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  control:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 600
  label:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.12em"
  readout:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "13px"
    fontFeature: "tnum"
  meter:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "clamp(22px, 3vw, 32px)"
    fontWeight: 500
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  place:
    fontFamily: "Newsreader, ui-serif, Georgia, serif"
    fontSize: "26px"
    fontStyle: "italic"
    fontWeight: 600
  small:
    fontFamily: "JetBrains Mono, ui-monospace, Cascadia Code, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  swatch: "2px"
  chip: "4px"
  icon: "6px"
  control: "6px"
  dock: "8px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
  segment-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.page}"
    padding: "6px 12px"
  select:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  dock:
    backgroundColor: "{colors.dock}"
    textColor: "{colors.dock-text}"
    rounded: "{rounded.dock}"
    padding: "6px 12px"
  dock-icon:
    rounded: "{rounded.icon}"
    size: "32px"
  dock-play:
    backgroundColor: "{colors.play}"
    textColor: "{colors.on-play}"
    rounded: "{rounded.icon}"
    size: "32px"
  race-channel:
    padding: "14px 16px 10px"
  place:
    textColor: "{colors.ink}"
    typography: "{typography.place}"
  meter:
    textColor: "{colors.ink}"
    typography: "{typography.meter}"
---

# Design System: Sortrace web visualizer

## Overview

<!-- markdownlint-disable-next-line MD036 -->
**Creative North Star: "The Replay Deck"**

The page is a precision instrument on a light table ("Graphite & Champagne"), set like an editorial plate. A large masthead opens it. Under that comes one figure, the canvas, resting straight on the paper with no frame around it. Under the figure sits the deck: an anodised graphite console with a champagne rim and a pearl Play key, holding go to start, step back, play backwards, play, step forward and the scrub bar. Settings, legend and counters stay out of the way as hairline rules and small engraved labels, so the eye goes to the moving data and the transport controls first.

Structure comes from rules, alignment and empty space. There are no boxes inside boxes: the settings are one row between two hairlines, the figure has no background or border, and the Race cards are channels divided by thin lines. Light comes from above, a soft lamp glow on the paper, and the only texture is a fine neutral grain.

Prose is set in a serif (Newsreader) and everything that reads like panel lettering or a measurement is set in a monospace (JetBrains Mono). Colour is earned by meaning: the four state colours tell you what the algorithm is doing to an element, and they appear nowhere else except the wordmark. Champagne is the one chrome accent and is kept pale and yellow so it never reads as a state.

The page rejects three looks. It is not a SaaS landing page (no hero, no marketing copy, no feature grid, no gradient blobs). It is not a cartoonish classroom toy (no mascots, no rainbow chrome). And it is not a hardware pastiche: no photographed metal, fake screws, knobs or VU meters.

**Key Characteristics:**

- The figure and the playback dock carry the page; the chrome recedes.
- State colours are a legend, never ornament.
- Serif for prose, monospace for every label, control and number; numbers use tabular figures.
- Light and dark themes follow the visitor's system setting; the dock is dark in both.
- No panels. Hairlines, space and one soft lamp do the work.
- Motion is short and always has a cause: buttons sink when pressed, and while a run plays only the canvas moves.

## Colors

Pearl and graphite neutrals, one pale champagne accent for the chrome, and four saturated state colours reserved for the data.

### Primary

- **Champagne** (`brand`, #74643c light, #d8c89a dark): the chrome accent. Colours the links, the size and speed readouts, and the filled part of the settings ranges. Pale and yellow, so it never reads as Write Orange.
- **Dock Champagne** (`dock-accent`, #d8c89a in both themes): champagne on the dark dock. It rings the Play backwards button, edges the dock and flashes the position readout on a manual step.
- **Pearl Key** (`play`, #ecebe6, with `on-play`, #111213, in both themes): the dock's Play button.

### State (the legend)

- **Settled Teal** (`settled`, #0c7a6c light, #3fb8a0 dark): an element in its final place. Also tints the scrub bar, because the scrub position is progress toward settled.
- **Write Orange** (`write`, #b55812 light, #f0883e dark): a swap or a write.
- **Mark Violet** (`mark`, #6e4fd6 light, #9a7cf0 dark): a pivot or minimum the algorithm is tracking. Also the focus ring and the Race winner.
- **Compare Red** (`compare`, #c93a3f light, #f0565b dark): two elements being compared.
- **Idle Grey** (`idle`, #838589 light, #45474c dark): every other element.

In the light theme the four state colours are at least 4:1 on the paper. The wordmark keeps the brighter brand orange (`wordmark-from`, #fb8c3c).

### Neutral

- **Graphite Ink** (`ink`, #161718 light, #ecebe6 dark): text, and the pill of the pressed segment.
- **Muted Grey** (`muted`, #5c5e62 light, #9c9ea3 dark): tagline, labels, legend, caption, help text. At least 5.5:1 on the paper.
- **Hairline** (`line`, #d9d7d0 light, #2a2b2e dark): every 1px rule, the baseline and scale of the bars, and the unfilled part of a range.
- **Pearl Paper** (`page`, #eeede9 light, #0e0f10 dark): the page itself. The canvas sits on it, so the canvas draws its halos and wedge seams in this colour.
- **Card** (`card`, #f7f6f3 light, #161719 dark): keycaps only.
- **Graphite** (`dock`, #18191b light, #1d1e21 dark) with **Deck Text** (`dock-text`, #d6d5d0) and a champagne rim (`dock-edge`, #3a362c light, #4a4536 dark): the playback dock. It stays dark in both themes, and in the dark theme it is lighter than the paper so it still reads as the console.

### Light and grain

`--paper` stacks two layers under `page`, both with `background-attachment: fixed`, so the sticky Race player lines up with the page behind it:

- **Lamp:** a radial gradient from above (120% by 62% at the top centre). White at 60% in the light theme, champagne at 6% in the dark one. It is the only gradient behind the content.
- **Grain:** a 180px SVG noise tile (`feTurbulence`) in a data URI, neutral specks at about 2% to 3%.

### Value ramp (Heatmap and Circle)

One slate blue hue, kept apart from the four state hues and from the champagne. `rampColor()` in `web/views.js` interpolates through three custom properties, which must stay `#rrggbb` hex colours:

| Theme | `ramp-low` | `ramp-mid` | `ramp-high` |
| --- | --- | --- | --- |
| Light | #d5dce4 | #5d7389 | #1c2a38 |
| Dark | #1f2a35 | #4f6a82 | #d9e4ee |

Small values sit close to the paper and large ones stand out from it, in both themes. Active cells keep their state colour on top: an outline with a paper-coloured halo in the heatmap, a wedge that sticks out in the circle. These two views never paint "settled", so the legend swaps that entry for a ramp swatch labelled "Value, low to high".

### Named Rules

**The Ramp Rule.** Values are one hue that changes in lightness. State is a different hue. Don't build a ramp that passes through red, orange, violet, teal or champagne.

**The Legend Rule.** The four state colours mean exactly what the legend says. Don't use them for buttons, headings, backgrounds or illustration. Three existing uses are allowed: violet for focus and the Race winner, which is the same "attention" idea as a mark, teal on the scrub bar for progress, and teal on the Play backwards button at the end of a run. The wordmark's orange to violet gradient on "race" is the one brand exception. The afterglow behind an active slot is drawn in that slot's own state colour, so it follows the rule.

**The One Source Rule.** The canvas reads its colours from the CSS custom properties through `readColors()` in `web/app.js` (including `--page`) and refreshes them when the colour scheme changes. Define a colour once in `web/style.css` and never hard code it in JavaScript.

## Typography

**Serif:** Newsreader (`--serif`, falling back to `ui-serif, Georgia, "Times New Roman", serif`) for the body, so for all prose: tagline, figure title, caption, hint line, legend, credit line and Race channel titles. **Mono:** JetBrains Mono (`--mono`, falling back to `ui-monospace, "Cascadia Code", Consolas, monospace`) for the wordmark, field labels, buttons, select and segments, and every number, with `font-variant-numeric: tabular-nums` (the `.mono` class).

Both fonts are self-hosted in `web/fonts/` as variable woff2 files cut to the latin range (Newsreader upright and italic, JetBrains Mono upright, about 160 KB together), with `font-display: swap` and a `preload` link for each in `index.html`. Their SIL OFL 1.1 licences sit beside them. `.github/workflows/pages.yml` copies the folder to the site. No font comes from a CDN.

### Hierarchy

- **Wordmark** (mono 700, `clamp(38px, 7vw, 76px)`, -0.045em, line-height 0.95): "sortrace" in lowercase. The "race" half carries the write to mark gradient.
- **Tagline** (serif italic, `clamp(19px, 2.2vw, 26px)`, line-height 1.25, at most 34ch): a standfirst under the wordmark.
- **Engine note** (mono 11px, muted): the sentence saying the page runs the library compiled to WebAssembly, in the right-hand column of the masthead.
- **Figure title** (serif 600, `clamp(22px, 3vw, 30px)`): the algorithm name, with the complexity at the right edge in mono 12px.
- **Body** (serif 400, 16px, line-height 1.45): the caption under the player (17px, 16px on phones), the legend (14px), the hint line (13px) and the credit line (14px).
- **Control** (mono 600, 13px): buttons, select and segments.
- **Label** (mono 600, 11px, uppercase, 0.12em tracking): field labels such as ALGORITHM, SIZE, SPEED, and the names above the meters (10px).
- **Meter** (mono 500, `clamp(22px, 3vw, 32px)`, tabular figures): the big counters.
- **Place** (serif italic 600, 26px, 18px under 560px): "1st", "2nd" and so on, once a Race channel has finished.
- **Readout** (mono, 13px, tabular figures): dock position ("position / total") with the 12px "next: compare" or "next: write" line under it, and the size and speed values.
- **Small** (mono, 11 to 12px): keycaps and Race channel statistics. Under 560px the "Sorting..." and "Ready" labels switch to the serif, because the mono is too wide beside the name.

**The Readout Rule.** Any number that changes while a run plays is set in mono with tabular figures, so its width never shifts.

## Layout

- A single column, `max-width: 1200px`, padded `clamp(22px, 4vw, 48px)` at the top and `clamp(16px, 4vw, 40px)` at the sides (18px 12px 32px under 720px, 12px at the top under 560px).
- Order from top to bottom: masthead, the settings rule, the figure (or the Race channels) with its title line, the player (dock and hint line), the legend with the meters, the caption (Single only), then the credit line. The legend and meters sit right under the player, so the colours and the numbers are read next to the run.
- The masthead is a two-column grid: wordmark and tagline on the left, the engine note and the source link on the right, aligned to the baseline of the tagline. A 1px rule closes it. Under 560px it becomes one wrapping row: the source link joins the wordmark's row, then the tagline, then the engine note.
- The settings are one wrapping flex row between two hairlines (gap 10px 16px), with no fill. Shuffle and the Single/Race control are pushed to the right with `margin-left: auto`.
- The figure has no box. Its title line sits above the canvas, and the caption below the player explains the run. The stage canvas is `clamp(300px, 54vh, 540px)` tall, 240px under 720px, and `clamp(150px, 100svh - 480px, 240px)` under 560px, so a 320 by 640 screen still shows the whole dock.
- The meters sit at the right end of the legend row: "Comparisons" and "Swaps and writes" in Single, "Finished" in Race. The plain text is kept in a visually hidden element for the live region.
- In Race mode the player sticks to the bottom of the viewport, so the run can be driven while scrolling through the channels. With one algorithm it sits under the figure, where sticking would cover the chart on short screens.
- The Race grid has four columns, two under 900px. The channels touch; thin rules between them replace gaps and borders. Race canvases are 140px tall, 70px under 560px, where each channel is compact: name, chart and the steps line only, so most of the race is in view.
- Under 560px the settings pack into three compact rows: the select (its label kept for screen readers only) with Shuffle, the View and Mode segments, and a "Size and speed" button that unfolds the two ranges. In the dock the scrub bar and the readout take the first row and the five transport buttons the second.
- On phones and touch screens (`max-width: 720px` or a coarse pointer) every control is at least 44px tall.
- Spacing is generous around the figure and tight inside controls: 6, 8, 12, 18 and 24px, with larger gaps between sections.

## Elevation & Depth

Content has no elevation. Nothing is boxed: the figure, the settings and the Race channels are separated by 1px `line` rules and space, not by fills, borders or shadows. Depth exists in three places only, because there it means "this is the instrument" or "this is live".

<!-- markdownlint-disable-next-line MD036 -->
**Shadow Vocabulary**

- **Dock faceplate** (`dock-shadow`: `0 14px 30px -14px rgb(22 23 24 / 0.5), 0 2px 6px rgb(22 23 24 / 0.2)` light, `0 16px 34px -14px rgb(0 0 0 / 0.85), 0 2px 8px rgb(0 0 0 / 0.5)` dark, over a 1px inset champagne `dock-edge` and a faint white top edge): the playback dock, lifted off the paper. Its fill is a short vertical gradient from `dock` lightened 5% to `dock`, like anodised metal catching the lamp.
- **Active glow** (canvas `shadowBlur` 12 in the slot's own state colour): only the slots the next operation touches. It is drawn last, so it spills over their neighbours.
- **Winner underline** (`inset 0 -2px 0 var(--mark)` plus a violet glow rising from it, `inset 0 -28px 30px -24px`): the Race channel that finished first.
- **Rewind cue** (`inset 0 0 0 1.5px var(--settled)` with a `settled` glyph): the Play backwards button while a run sits at its end. Without reduced motion it pulses twice, a `settled` ring that grows to 9px and fades.
- **Key sink** (`inset 0 2px 5px rgb(0 0 0 / 0.35)`): Play, and Play backwards, while pressed.

**The No Panel Rule.** Don't put content in a filled or bordered box. Group by rules and space. Soft elevation is allowed only on the dock and on active states (pressed, winning, focused, glowing).

## Shapes

Corners are tight, like machined parts: legend swatches 2px, keycaps 4px, dock icon buttons and form controls 6px, the dock 8px. There are no rounded containers because there are no containers. Bars on the canvas have fully rounded tops, up to 4px. Heatmap cells have up to 3px corners and a 1px gap. Borders are 1px `line`, except the 2px focus outline and the 2px bottom edge of a keycap.

## Canvas

The three views are drawn by `web/views.js` and only read what the run reports.

- **Bars:** one rounded bar per value on a hairline baseline. On the big stage a scale of ticks hangs under the baseline (a tick every power of two positions, until they are at least 28px apart, a longer one every fourth). Each state colour is a soft vertical gradient, full strength at the top and 78% at the base. The small Race charts use flat colours, which are much cheaper to fill and too short to show a gradient.
- **Heatmap:** value cells with a 1px gap, active cells outlined in their state colour with a paper halo inside it.
- **Circle:** a ring of value wedges with a little shade towards the hub. With 64 wedges or fewer each gets a paper-coloured seam. Active wedges stick out by 6px.
- **Glow:** active slots glow in their state colour in all three views.
- **Afterglow:** each canvas keeps a heat value per slot. An active slot sets it to 1 and it halves every 0.1s (about 350ms to disappear). The trail is a veil of the slot's last state colour, so a playing run leaves a faint path behind the algorithm. It lives in `createFx()` and `decayGlow()`, which are pure and tested in `web/test/views.test.mjs`. With reduced motion there are no trails.

Fill each bar on its own. Filling all idle bars as one path made a 256 value Race several times slower, because a path with hundreds of rounded corners is slow to rasterize.

## Motion

Motion is short, physical and tied to something the visitor did. Nothing animates while a run plays except the canvas itself.

- **Press feedback:** every button sinks 1px and scales to 0.94 to 0.97 on `:active`, in 120ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`. Play sinks like a key and shows an inset shadow. The keyboard shortcuts press the same buttons for 140ms (`.is-pressed`), so Space, Shift+Space, Left, Right and Home look like pressing the dock.
- **Segments:** the ink pill slides under the pressed name in 300ms. Without the script the pressed button fills instead.
- **Scrub:** the bar is a thin tape that fills with `settled` up to the thumb. The thumb grows to 1.35 times while dragged. Size and speed use the same track in champagne.
- **Manual steps:** stepping, scrubbing or using the arrow keys flashes the position readout and the meters once (240ms, a 1px rise and the accent colour). Playing never flashes them, because they would flicker.
- **View and mode changes:** wrapped in `document.startViewTransition()` where the browser has it: the old picture fades out in 140ms and the new one rises in 260ms. Browsers without it change at once. The dock has a permanent name (`player`) and only slides into place, showing its new picture at full opacity, so charts never show through it.
- **Race finish:** the channels get a `view-transition-name` only for the length of the reorder, so the reorder by place glides (0.42s). A named element is painted as its own layer above the page snapshot, so a permanent name would put the charts over the dock during every view or mode change. Winding the run back glides them to the registry order the same way. The new picture of a view transition stays live, so the charts keep moving through it.
- **Entrance:** on load the masthead, settings, figure, player, legend and caption rise 6px and fade in, one after another, 60ms apart. `body.intro` is dropped after 1.5s so switching modes never replays it.
- **Reduced motion:** no autoplay, no entrance, no view transitions, no trails, no flashes, no press scaling beyond the colour change. The glow on active slots stays, since it does not move.

## Components

### Buttons

Compact and quiet. Mono 13px, weight 600, padding 6px 14px, 6px radius, transparent fill, 1px `line` border, `ink` text. Hover changes the border to `brand`.

The settings rule has one button of this kind, Shuffle, plus the "Size and speed" disclosure on phones (`aria-expanded`, with a chevron that turns over when open). Play lives only in the dock, so there is one primary action on the page.

### Segmented control (View, Mode)

One bordered group, 6px radius, `overflow: hidden`. Buttons are mono text only in `muted`, padding 6px 12px, and the pressed one is `page` on an `ink` pill that slides between options. The focus ring is drawn inside the button (`outline-offset: -2px`) because the group clips anything outside.

**The Named Choice Rule.** A choice between modes is a segmented control with every option named and the current one pressed. It is never a toggle that renames itself.

### Select and ranges

The select matches the buttons (padding 6px 10px, transparent). It is disabled at 0.5 opacity until the wasm module loads. Range inputs are 96px wide (90px under 720px), with a 4px track filled in `brand` up to a 14px `ink` thumb with a paper ring; `--p` carries the filled fraction and is set by `web/app.js`. Each has a mono readout beside it in `brand`, weight 600.

### Credit line

The last thing on the page is one quiet line under a 1px `line` rule: "Sortrace C++23 · Header-only · MIT · GitHub · Quick Start · Installation", with the last three as links in `brand`. It is 14px serif in `muted` and wraps on phones. Links here and in the masthead carry a thin `brand` underline at 35% strength that turns solid on hover. It does not repeat the sentence in the masthead that says the page runs the library compiled to WebAssembly. There is no code sample and no install steps on the page, because the README and `docs/INSTALL.md` own them and the links go straight there.

### Race summary

One line inside the player, above the dock, shown only in Race: "Fewest steps" on the left and "Most" with the ratio on the right, names in `ink`, numbers in mono. Because it lives in the sticky player, the result stays in view at the finish on every screen. Its height is reserved (two lines under 560px); until everyone finishes it reads "The run with the fewest steps finishes first. A step is one comparison, write or mark." in `muted`, and at the finish the whole line turns `ink`. The place is decided by recorded steps, so every channel shows its steps too.

### Loading and failure

While the engine loads, every control is `disabled` at 0.5 opacity and the stage shows idle bars at 0.55 opacity: the values the first run will sort. If the engine cannot load, `body.failed` hides the settings, the figure title, the player, the legend and meters, the caption and the credit line, and the stage holds only a plain message, a Reload button and a link to the repository.

### Words

The two statistics are "Comparisons" and "Swaps and writes" in both modes. A recorded operation is a "step": a comparison, a swap or write, or a mark. The caption says how many steps a run recorded, and Race ranks by steps. The highlighted slots belong to the operation that runs next, so the dock names it: "next: compare" or "next: write".

### Keyboard and screen readers

Space plays or pauses everywhere, the dock included, and Shift+Space plays backwards. The buttons and the select in the settings keep Space for themselves, as form controls do. A visually hidden polite live region gives the step and the counts after the run stops moving, never while it plays. The meters are `aria-hidden`; their text lives in a hidden element that feeds that live region.

### Playback dock (signature component)

The deck. A graphite `dock` strip with an 8px radius, a champagne rim and padding 6px 12px that stays dark in both themes, holding go to start, step back, play backwards, play or pause, step forward, the scrub bar and a mono position readout. Play backwards replays the recording in reverse, from wherever the run is, the end included. At step 0 there is nothing to play back, so the button is dimmed (`aria-disabled`, still focusable) and ignores clicks and Shift+Space; it never jumps to the end. Each play button turns into Pause only while it is the one playing. One dock drives both modes: in Race the position is shared, and each algorithm stops at its own total. Icon buttons are 32px squares (44px on touch) with 6px radius and 16px glyphs. The two play buttons are twins, the same size with a 20px glyph: Play is the pearl key, filled with `play` and `on-play`, and Play backwards is outlined with a 1.5px `dock-accent` ring, so the library's idea weighs as much as the obvious action. Hover adds a white 8% wash, or brightens Play. The glyphs are inline SVG drawn with `currentColor`.

Under the dock, a 13px `muted` hint line lists the keys (Space, Shift+Space, Left, Right, Home) as 11px mono keycaps on `card` with a deeper 2px bottom edge, like typewriter keys, hidden on touch screens. The same line, in `ink`, weight 600, italic and announced as a status, carries one of three messages. At step 0 before anything has played: "Recorded once. Play it forwards, then backwards." (the only hint a visitor sees with reduced motion, which does not autoplay). At the end of a run: "Recorded once. Play it backwards, or drag the bar back." together with the rewind cue on the Play backwards button. At step 0 after playing backwards: "Back to the recorded input. The algorithm did not run again." On wide screens the hint starts under the scrub bar; its indent is computed from the `--icon` size.

### Figure

The Single view: a title line (the algorithm name and its complexity) above the stage canvas, which is a `role="img"` with an aria-label. There is no frame. In Race the title line counts the algorithms in the registry, for example "8 algorithms, one input". The script writes it, so it follows the registry.

### Race channel

One per algorithm, on the page with no fill: padding 14px 16px 10px and a hairline on its left and top edge, which the grid clips at the outer edges so only the rules between channels remain. The title row holds the algorithm name (serif 16px, 600) and a status: "Ready" or "Sorting..." in 11px mono `muted`, then the place as a big italic serif numeral once the run is over. Under the canvas are four statistics lines in 12px mono `muted`: Steps, Comparisons, Swaps and writes, and Marks. Steps always equal the other three added up (the final "sorted" step counts as a mark). At the finish the channels slide into place order, with ties keeping their registry order, and go back to the registry order when the run is scrubbed or played backwards. The winner gets the violet underline and glow, and its numeral turns `mark`.

### Meters

The counters as gauges: a 10px engraved label over a large mono figure, in a row at the right end of the legend. Single shows "Comparisons" and "Swaps and writes", Race shows "Finished" with a count out of the number of algorithms. Each has a reserved width so the row does not shift.

### Legend

An inline list of 10px swatches (2px radius) with labels in 14px serif `muted`: Comparing, Swap or write, Pivot or minimum, In final place.

### Focus

Every interactive element shows `outline: 2px solid var(--mark)` with a 2px offset on `:focus-visible`.

## Do's and Don'ts

### Do

- **Do** keep the figure and the playback dock as the largest, most prominent things on the page.
- **Do** use the state colours (`settled`, `write`, `mark`, `compare`) only for element states, plus the existing focus, winner and scrub uses.
- **Do** define every colour as a custom property in `web/style.css`, with light and dark values, and let `readColors()` pass it to the canvas.
- **Do** set changing numbers in the mono stack with tabular figures, and prose in the serif.
- **Do** group with hairlines and space instead of boxes.
- **Do** keep the dock dark (`dock`) in both themes, with its champagne rim and pearl Play.
- **Do** keep champagne pale and yellow, clearly apart from Write Orange.
- **Do** give every motion a cause (a press, a step, a mode change) and a reduced motion fallback.
- **Do** check every layout at the 900, 720 and 560px breakpoints; the page must work on phones.

### Don't

- **Don't** add hero sections, marketing copy, feature grids or gradient blobs. This is not a SaaS landing page.
- **Don't** copy the README onto the page: no code samples, install steps or requirements. One credit line with links is the whole pitch.
- **Don't** add mascots, cartoon illustration or rainbow chrome. This is not a classroom toy.
- **Don't** add skeuomorphic props (photographed metal, screws, VU meters, knobs).
- **Don't** put content in filled or bordered boxes, and don't add shadows or glass to anything but the dock and active states.
- **Don't** use colour as decoration; the only colour gradient is the wordmark's. The dock's faint gradient and the lamp change lightness only.
- **Don't** animate anything while a run plays except the canvas, and don't animate layout properties.
- **Don't** load fonts from a CDN or add another family. Newsreader and JetBrains Mono are self-hosted in `web/fonts/`, latin only, with `font-display: swap`.
- **Don't** hard code colours in `web/app.js` or `web/views.js`.
- **Don't** fill all bars of a chart as one path; it is much slower than one fill per bar.
