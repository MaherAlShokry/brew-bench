# Edit brew: one-shade rating fill, solid empty bean, matching − and + (#303 items 5–6)

Design only. Checked on working-branch commit `04e666b`. Line numbers are in `src/template.html` at that commit.

Checked in dark and light, at 320/360/412 px, in all four seasons, with 4 beans and with 2 beans chosen. See `matrix.jpg`, the close-up `ba.jpg` (dark winter 360) and `limit.png`.

## 5. Rating bar

### Now
- **Two shades.** The fill is `.lf-hb::before`, as wide as `--f`. It already runs to the end of the chosen bean. On top of it, line 7696 gives the chosen bean its own pill: `background: color-mix(in srgb, var(--crm) 50%, transparent)`. So the fill shows two shades, and the chosen bean looks like a separate button.
- **Outline empty bean.** Lines 7576–7577 draw empty beans as outlines (`fill: none; stroke: currentColor`). That breaks the app's solid-icon rule.

### Fix
1. Line 7696: `background: none`, or delete the rule. One fill now runs up to and including the chosen bean.
   - The "4 Lovely" line under the bar still names the choice.
   - The button keeps `role=radio` and `aria-checked`, and keeps its focus outline.
2. Empty bean, in the `.lf-hb` scope (lines 7576–7577):
   - `.bo{fill: currentColor; stroke: none}`
   - `.bc{fill: none; stroke: var(--surface2); stroke-width: 1.6}`, so the crease is cut out of the bean
   - button colour `color-mix(in srgb, var(--ink) 22%, transparent)`, so the bean reads as "not yet"

I tried marking the chosen bean by making it bigger, and dropped it. The bean's pop animation (`lfpop`, line 7802) uses `transform` with `fill: both`, so a scale on the chosen bean never shows. The fill's end and the "4 Lovely" line are enough.

## 6. − and + under the four rings

### Now
- Line 17050 gives both buttons a 12% cream circle.
- Line 17051 then makes only `:last-child` (+) the season colour, `--btn-hy`.
- So − always looks disabled, even when it works.

### Fix
1. Give − the same style as +, either by dropping `:last-child` from 17051 or by adding `:first-child` to it: `background: var(--btn-hy); color: var(--esp)`.
2. Dim a button only when it can't move: `.tk-st > button:disabled{opacity: .38; cursor: default}`.
3. **JS (Main code):** today neither button is ever disabled. `clamp` in the `#lset` click handler (`app.js:4407`) just stops at the limit. In `drawLSet`, set `disabled` on − when the value is at its minimum and on + when it is at its maximum. Use the same limits as the handler:

   | Dial | Min | Max |
   |---|---|---|
   | Dose | 1 | 100 |
   | Water | 10 | 2000 |
   | Temp | 1 | 100 |
   | Grind | `G.min` (else 0) | `G.max` (else 400) |

   - Leave both enabled while the value is empty, because the first tap sets the default.
   - The press-and-hold repeat (`app.js:4402`) stops by itself: it clicks the button, and a disabled button ignores the click.

`limit.png` shows − at its limit (forced in the mock).

## Files
- `mock.css`: the exact rules. The long prefix only makes the mock win over the existing rules; drop it when building.
- `matrix.jpg`, `ba.jpg`, `limit.png`.

## Not checked
- A real phone.
- The new "Log a brew" sheet. It uses the same `#l-form` markup, so the fix should carry over, but I didn't take screenshots.
