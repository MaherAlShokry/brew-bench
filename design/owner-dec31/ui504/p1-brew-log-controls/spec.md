# Brew log: four rows of buttons before the first brew

**Today.** Under the Beans tabs, the Brew log stacks four control rows before any brew shows: a wide dark "Log a brew" pill with a
book button, a second tab row (Overview, History, Friends) styled exactly like the Beans tabs above it, and a search field with
filter, sort and download. That's three dark pills of the same weight on top of each other at 360 px: it reads as three tab rows, and
the first brew starts at y≈530 of a 740 px screen.

**Proposed (move and regroup, no new parts).**
1. **One control row.** `#l-tabs` (Overview, History, Friends) shares a row with Filter (`#lf-f`) and Sort (`#lf-s`):
   `display:flex; gap:8px; align-items:center`; the tab row is `flex:1; min-width:0` (its labelled pill shrinks first), the two
   44 px round buttons stay `flex:none`, 6 px apart. Row sits 10 px under the Beans tabs and 14 px above the first day heading.
2. **Log a brew becomes the head of the timeline**, under "Today" (add the "Today" heading if there's no brew today), where the
   new brew will land. Same `li.lg-e` as a brew: its `.lg-dot` is a 44 px `--surface` disc with a 2 px dashed ring, and its card
   is the brew card's size and corners (`.lg-b`) with no fill and a 2 px dashed border, `--accent` at 60%.
   Inside: 44 px `--accent` disc with the + in `--esp2` (house rule for an icon on an accent disc), 12 px gap, "Log a brew"
   (`--h-card`, 800, `--ink`) over "Today's cup lands here" (`--fs-sm`, 500, `--muted`). Whole card is the tap target (min 72 px tall).
   Pressed: the shared card dip. Keyboard: the button keeps the one focus ring.
3. **Search** moves to the top of the Filter brews sheet (first field, autofocus off). The header's own search button still
   finds brews.
4. **Download as CSV** moves to Overview, beside the numbers it exports. **Shared log** (book button) moves to Friends,
   at the top, next to the friends it is shared with.
5. Empty log: the dashed "Log a brew" card is the only row under "Today", so the empty page and the full page start the same way.

**Doesn't change:** the Beans tabs, the hero, brew cards, colours. No new component: the dashed card is the brew card without fill.

**Why:** four rows become one; the first brew moves up by ~130 px; the action sits where its result appears.

Checked: light/dark, 4 seasons, 320/360/412 (house look too: after-house.png).
