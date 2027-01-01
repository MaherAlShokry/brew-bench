# Edit coffee: the Origin and Roast tiles don't line up

**Today.** The two tiles sit side by side but are built differently:
- Roast: label at the top, value under it, then Light, Medium and Dark in a row at the foot.
- Origin: flag in a 52 px box top left, + top right, then label and value at the *bottom*. So "Origin" sits 62 px
  below "Roast", and "Ethiopia" sits 50 px below "Not set".
- Origin is the only tile with a 5 px coloured lip at its foot (`box-shadow: inset 0 -5px`), and a 24 px corner
  (`--r-lg`) where Roast and the other tiles have 28 px (`--r-xl`).
- The origin drawing is 85 px wide in a 116 px box, drawn at the right. Its ground begins in a straight vertical line
  about 80 px in, half hidden by a fade mask (a gradient). "Republic of the Congo" and "Dominican Republic" run over it.

**Change: build Origin like Roast** (`after.png`, `long-names.png`).
- Padding 14 px, radius `--r-xl`, no inset lip, the same surface as Roast.
- Row 1: label "Origin" (today's small label, 600 .78rem, `--muted`), 14 px from the top, level with "Roast".
- Row 2: value, 15 px under the label, level with "Not set". Both values are 800 20 px/22 px `--display`: Origin
  goes up from `--fs-lg`, Roast down from 24 px. A long name wraps between words (PNG, Dominican Republic, Congo:
  2 lines) and the pair of tiles grows together.
- Row 3, at the foot (`margin-top:auto`, 15 px above it): the flag in a 44 × 32 px plate (radius 10 px, the same
  plate and `--line` ring as today, flag 30 × 21) and then + (32 px, today's `#be-addo`), 4 px apart. They sit where
  Light, Medium and Dark sit in Roast, level with them. Markup: `#bf4-ofl` and `#be-addo` move into one `div.bf4-ctl`
  after `.bf4-ob`.
- Roast: its value keeps to the top (`justify-content:flex-start`), and the roast row goes to the foot
  (`margin-top:auto`), so both rows stay level when Origin wraps.
- The drawing runs the whole width of the tile at the foot (`left:0; right:0; height:57px`), with no mask. The
  ground carries on flat to the left edge (two flat ground strips added before the two ground paths, from x -400 to 0
  at y 62 and 70, same fills and opacities). Only the tile's own edge and corners crop it. Text now sits above it.
- Height stays 130 px at 360 px with a one-line name.

**Unchanged:** the native country picker (the `select` still covers the value), + (Add another origin), the flag
picture, Light, Medium and Dark, and the colours.

**Mock:** `mock-2.css` and `mock-2.js` (the value size is set inline in the mock because a long `:root` rule wins
today; in the app, change `#vd .bf3 .bf6-orig .bf4-sv` itself).
**Not checked:** a blend with two or more origins (several flags in row 3 should wrap onto a second row).
**Seen, not part of this issue:** in dark, the Dark roast bean almost disappears on the tile (it is like that today too).

Checked: light/dark, 4 seasons, 320/360/412
