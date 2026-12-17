# Brew page, Recipe and cup: tidy up, and better target cup pills

Owner requests (17 Dec): "Also this needs a bit of tidying up" and "Make the target cup pills look better."

Mocked on 8151d98 (`mock.css` and `mock.js`), with Tetsu Kasuya 4:6 chosen, in both the on-target and drifting states. Checked in light winter 360, dark winter 360, light summer 412, dark autumn 320, light spring 360 and dark Roastery 360, with no page errors.

## 1. Coffee and water: tiles like Tune it
Now the − and + sit in a white capsule with the number. After: a muted label (600 .8rem), a big number (Bricolage 800 1.55rem, left-aligned, unit right beside it), then two separate 38 px buttons (13 px corners, `--surface` on the grey tile, 6 px apart). This is the same tile as the Tune it knobs and the Create a recipe tiles in #334.
- CSS only: `.stepper` becomes a grid with areas "v v" / "m p". The input uses `field-sizing:content`. The unit sits beside it (the mock places it with a measured `--vw`; a wrapper span around the input and unit is simpler in the markup).

## 2. Target cup: icon tiles (owner: "make the pills look better")
Now: seven large text pills over three rows, with the chosen one a heavy black pill.
After: a 4-column grid of tiles, 8 px apart, at least 76 px tall, 18 px corners, filled `--surface2`. Each tile has a 34 px icon disc (`--surface`, icon in `--accent-ink`) above its name (700 .78rem). The chosen tile is `var(--pop,var(--esp))` with `--pop-ink` text and an accent disc, matching "Log this brew" and the step discs. While drifting, the cup it's heading towards (`.fit-near` / `.fit-lean`) gets a 2 px ring in `--fitc`. Background and colour change over 200 ms on `cubic-bezier(.2,.8,.2,1)`, with no motion under reduced motion.
- Icons (24 px viewBox, 2 px stroke): Balanced = scales, Sweeter = wrapped sweet, Brighter = sun, Clearer = drop, Tea-like = leaf, More body = stacked layers, Stronger = bolt. The paths are in `mock.js`. Add them where `seg('g-goal',…)` builds the buttons (app.js:890), as `<span class="gi" aria-hidden="true"><svg…></span>` before the name.
- Drop the "the recipe adapts to it" hint after "Target cup". The description line under the tiles already says what the choice does.
- At 320 px, "More body" wraps to two lines inside its tile, which is fine.

## 3. Fit card
- The text sits right under the title, with no reserved second line. The card keeps one height in every state (so the page doesn't jump while you drag), but the spare space goes above the action (`.fit-act{margin-top:auto}`), not between the text and the gauge.
- "98% | match" becomes one chip: a 16% tint of the fit colour, with the bold number and "match" in muted text.
- The gauge marker becomes an 18 px round knob (`--surface` with a 3 px ink ring), like the sliders, in place of the tall black bar that stuck out past the end.
- The "Adjust by taste…" line is left-aligned, .84rem.

## Images
- `matrix-ba.jpg`: before (top) and after (bottom), six looks and widths.
- `drift-ba.jpg`: the drifting state, before and after (shows the ring on the cup it's heading towards).
