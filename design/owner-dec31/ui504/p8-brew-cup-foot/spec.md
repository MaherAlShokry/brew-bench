# Brew page foot: flavour tiles leave a third of the row empty, and the two plans have no names

**Today.** Under "3 In the cup":
- **Likely in the cup** shows three `.vx-nt` flavour tiles at a fixed ~92 px each in a sideways row that starts 16 px outside the
  page edge (`#o-chips{margin:0 -16px}`): at 360 the right third of the row is bare, at 412 almost half (the "tile row feels empty"
  note in tried.md). At 320 the first tile also starts left of the page's edge line.
- **Reach the sweet spot** shows two plan cards (`.oplan-o`) with no names: the reader has to compare four numbers to see that
  one plan changes the grind only and the other the grind and the water. The first card paints every number honey, including
  the water that stays "Same", so the highlight doesn't point at the change.

**Proposed.**
1. **Tiles share the row:** `#o-chips` sits on the page's edges (margin 0, no bleed); `.ntrow` becomes
   `display:grid; grid-template-columns:repeat(N, minmax(0,1fr)); gap:8px` where N = number of notes, max 3 (4 notes: 2 × 2).
   Same tiles, same art and colours (the coffee page's `.vx-nt`, which the owner likes); they only get wider (≈114 px at 320,
   ≈124 at 360, ≈138 at 412).
2. **Each plan gets a name** from what it changes, first line of the card: `--h-card`, 800, inherits the card's ink, left
   aligned, one line (ellipsis if it ever overflows), 10 px above "Grind": "Finer" / "Finer, hotter" (also "Coarser",
   "Cooler", "Coarser, cooler"; "As it is" when nothing changes).
3. **Only changed numbers are highlighted:** a value whose line reads "Same" uses the card's ink at 60% instead of honey/accent.
4. Nothing moves otherwise: the cards keep their order, size, "Dial it in" button and colours.

**Why:** no empty band beside the tiles, edges line up with the cards below, and the two plans can be told apart by reading one
word.

Checked: light/dark, 4 seasons, 320/360/412 (house look: after-house.png).
