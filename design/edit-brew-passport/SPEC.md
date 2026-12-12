# Edit brew sheet and Passport: visual fixes

The owner reported these from screenshots of an old build. Every item below was checked again on the working branch at `2d240b5`. Line numbers are in `src/template.html` at that commit.

Checked: dark and light, all four seasons, at 320, 360 and 412 px. "After" images come from a local build with `mock.css` added. No app code was changed.

## Edit brew

### 1. Cancel sits inside the pill (owner's ask)
**Now:** Cancel drops to a second line under "Update entry". The dark capsule behind them has `border-radius: 999px`, so at two lines tall it becomes a big oval. Its top corners cover the content above, and content shows below and beside it.

**Why:**
- The newest rule (line 17032) gives the dock a capsule look, and the Cancel rule (17036, `margin-left: 5px`) expects one row.
- But the older rule at line 7559 still sets `flex-direction: column`.
- The dock also inherits `flex-wrap: wrap`, and the Update button is `width: 100%` (17033).

**Fix:** in the 17032 rule, add `flex-direction: row; flex-wrap: nowrap; align-items: center`. In 17033, use `width: auto; min-width: 0`, keeping `flex: 1 1 auto`. Result: Update fills the space and Cancel sits at the right end, inside the capsule.

Checked at 320/360/412, light and dark, winter and autumn. See `eb-dock-ba.jpg`.

### 2. The season graphic at the top is misplaced (owner's ask)
**Now:** a season scene sits behind the "Editing …" line. It is `svg.sfx-scene` in `#lsheet > .pg-ssn`, and it uses the page-header rule `.pg-ssn>.sfx .sfx-scene` (line 1591: 70% wide, 150 px tall, pinned top right). The pinned title bar cuts off its top and the photo card covers its bottom, so only a sliver shows: winter peaks, a spring leaf, summer dots, an autumn leaf. The photo card right below already draws the same season scene.

**Fix:** don't render the sheet-level scene: remove `.pg-ssn` from `#lsheet`, or set `#lsheet>.pg-ssn{display:none}`. The photo card keeps its scene. See `eb-scene-ba.jpg` (all four seasons and light).

### 3. "Since your last brew" box ignores the season
**Now:** line 7689 gives the box a fixed honey background (`rgba(226,184,102,.16)`), and line 7691 makes the label fixed honey `#E2B866`. That reads as muddy olive on winter blue and spring green. These two rules override the season-aware rule at line 7613.

**Fix:**
- 7689: `background: color-mix(in srgb, var(--btn-hy) 16%, transparent)`
- 7691: `color: var(--btn-hy)`

Use `--btn-hy`, not `--accent`. The ticket stays dark in light mode, and `--accent` (dark blue in light winter) can't be read on it. `--btn-hy` is the light season shade the ticket's "+" button already uses.

### 4. The ring around the chosen taste ignores the season
**Now:** line 7719 draws the ring around the chosen chip (Balanced etc.) with `#E2B866`, gold in every season.

**Fix:** `box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 55%, transparent)`. See `eb-colors-ba.jpg` for 3 and 4, in four seasons plus light winter and light summer.

### 5. Rating bar: two shades of fill (not mocked)
The chosen bean (4th) gets a lighter pill drawn over the filled track, so the fill shows two shades and the 4th bean looks like a separate button. It should be one fill up to and including the chosen bean, with no second pill.

The empty bean is a line icon, against the solid-icon rule. It should be the solid bean at low opacity.

### 6. − and + don't match (not mocked)
In the stepper under the four rings, − is a dark grey circle and + is a light season circle, so − looks disabled even when it works. Give both the same style. Only show the dimmed look when the value is at its limit.

### Smaller, owner's call
- When the sheet scrolls, content slides under the pinned title bar with a hard edge (`eb-zoom-before.png`, second strip). A 1 px line or a soft shadow under the title bar, only while scrolled, would help.

## Passport

### 7. Long country names are cut off (owner's ask)
**Now:**
- Stamp labels clip: "Trinidad and Tobag", "United Arab Emirate", "Papua New Guine".
- The flag is half cut off on the left, and in light mode both ends of the name are cut.
- This happens at 320, 360 and 412.
- Cause: `.pp-st b` is `white-space: nowrap; overflow: hidden` (line 2280) and `display: inline-flex` (line 6032). The centred line spills out of both sides of its 140 px box.

**Fix:** let the name wrap onto two lines, the way "Still to discover" already does:
- `.pp-st b`: `display: block; white-space: normal; overflow: visible; text-overflow: clip; text-wrap: balance; line-height: 1.15`
- `.pp-st b .flg`: `display: inline-block; vertical-align: -1px; margin-right: 5px`

See `pp-names-ba.jpg` (320 dark, 412 dark, 360 light).

### 8. Ticket notches don't match what's behind them (not mocked)
The "Next stop" ticket has a half-circle notch at the top and bottom of its dashed tear line. The top notch sits half on the lighter region-cards panel and half on the page. The bottom one shows the page colour. Either give the ticket its own margin so both notches sit on the same background, or cut the notches with a mask instead of painting circles in a fixed colour. See `pp-ticket-notches.png`.

### Owner's call
- The lighter panel behind the region cards ends with a square edge right on top of the ticket. The paper stamps section starts with square top corners right below it. The rest of the page uses rounded cards.
- The bright paper stamps section in dark mode was already raised in #224.

## Not checked
- The real phone.
- "Log a brew" (new brew, Cancel hidden). The fix should just leave Update full width there, but I didn't screenshot it.
- A brew with no taste or rating set.
