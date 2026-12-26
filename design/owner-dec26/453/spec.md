# #453 Brew, Tune it: tiles and card (spec)

Images: `before-after.png` (winter light/dark, 360, with and without Steep), `matrix.png` (after: 4 seasons x light/dark, plus 320 and 412).
Exact CSS in `mock.css`, DOM change in `mock.js`. Change the existing rules (`#dial .knob…` / `#dial .kpm…` near line 4248, the tune-card block near line 16920, and the `max-width:374px` rule near line 17300). Don't add an override layer.

## 1. Knob tiles (Grind, Water, Ratio, Bloom/Steep)
Why: the ring took a third of the tile, and the −/+ floated in the middle under it, lined up with nothing. They now follow the setup tiles above (label and value top-left).
- Grid: `grid-template-columns:minmax(0,1fr) auto`, `column-gap:8px`, `row-gap:0`, `align-items:start`, padding `12px 12px 12px 14px`. Radius and fill stay as they are (`--r-lg`, `--surface`).
- Label (`small`): column 1, row 1. `600 .74rem/1.2 var(--body)`, `--muted`. It may wrap ("Pre-infusion" fits at 320).
- Value (`b`, and `.kin-w` while typing): column 1, row 2. `800 1.35rem/1.15 var(--display)`, `--ink`, nowrap, `margin-top:2px`.
  Update `#dknobs .knob .kin-w{grid-column:2}` to column 1 / row 2.
- Ring (`svg`): column 2, rows 1/3, 40x40 (was 54). Track `--tile` and arc `--accent` stay as they are.
- −/+ (`.kpm`): column 1/-1, row 3, `display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:10px`.
  Buttons: `width:100%`, `height:44px`, `border-radius:var(--r-pill)`, `background:var(--surface2)`, `color:var(--ink)`. Disabled: `opacity:.4`.
- Glyph: the text "−"/"+" become the same minus/plus SVG the slider `.rng-b` buttons use (minus `M6 12h12`, plus `M12 6v12M6 12h12`, viewBox 0 0 24 24),
  16px, `stroke:currentColor; stroke-width:2.6; stroke-linecap:round`. The change goes in the `renderKnobs()` template (app.js ~1275).
  `aria-label`s stay as they are.
- Result: tiles are 121px tall (were 130). The −/+ are 57x44 at 320 and 80x44 at 412.

## 2. Steep row (steeping recipes only, e.g. Hario Switch hybrid)
Why: it now uses the tiles' fill and glyph. The full-width layout from Dec 22 stays.
- `.rng-b`: 44x44 (as now), `background:var(--surface2)`, `color:var(--ink)`, svg 16px, stroke 2.6.
- Label row `margin-bottom:6px`. Label "Steep" and value `1.25rem/800` stay as they are.
- Without a steeping recipe the row stays hidden. Nothing else moves.

## 3. Card links (Grinder scales, Grind settings)
Why: three rows of big filled pills (segment, Steep −/+, two links) made the card look heavy. The two links go to other
screens, so they now read as links under one divider, and the card's controls stand out.
- One hairline above the link row: `border-top:1px solid var(--hair)` + `padding-top:6px` on both cells. The cells overlap the
  8px column gap (`margin-right:-4px; padding-right:4px` on the left, mirrored on the right), so the line has no break.
- `.linkbtn`: `background:none`, no shadow, `.82rem/700`, `color:var(--cherry-ink)`, icon 18px (same solid icons), min-height 44px (as now).
- Both links are `.82rem` at every width: drop `font-size:.76rem` from the `max-width:374px` `.dcal-link .linkbtn` rule.
  It shrank only Grind settings, so the two links didn't match (you can see it in the before shots).
- Card grid `row-gap:14px` (was 12). Agitation's segmented control stays as it is (it's a shared component).

## Copy
No changes.

## States
- Steep / no steep: both shown. With steep and no bloom (immersion brewers), the 4th tile becomes Steep and uses the same tile.
- Long values at 320: "1:15.5", "100°", "180s", "Pre-infusion" fit, no clipping. Each tile's scrollWidth ≤ clientWidth.
- Contrast (text): links 4.9:1 (summer light, the lowest) to 9.5:1. The glyph on its disc is ≥12.8:1, labels ≥5.8:1.
  The disc on the card is ~1.2:1. That's the fill the old link pills used. The glyph carries the meaning.
- Test to update: `tests/e2e/tunerow.cjs` "Steep -/+ match the knob tiles -/+" compares width. The tiles' −/+ are now wide pills,
  so compare height, background and colour instead.

Checked: light/dark, 4 seasons, 320/360/412
