# Passport: pale stamps in light, and flags back on circles in "Still to discover"

**Today.**
- **Stamps.** In dark each stamp is printed on a cream paper disc (`#EFE4D2`, full opacity), so it reads as a stamp. In light the
  same stamp has no disc, is drawn with `mix-blend-mode:multiply; opacity:.92` on the dotted page, and only its thin coloured
  rings show: the grid looks faded and empty, and the two themes look like two designs.
- **Still to discover.** Each country is a round-cropped flag inside a 64 px dashed circle on a white wash (`.pp-sc`). The owner
  had "the circle behind country flags" removed (tried.md); this section brings it back, and the round crop cuts most flags
  (Laos, Dominican Republic, Thailand lose their shape).

**Proposed.**
1. **One stamp look in both themes:** `.pp-st img` always has the paper disc: `background:#EFE4D2` (make it a token,
   `--stamp-paper`, used by both themes; stamps are paper and don't take the season tint), `border-radius:50%`, `opacity:1`,
   `mix-blend-mode:normal`, plus a 1 px `--hair` ring so the disc holds its edge on a cream light page. Delete the light-only
   multiply/opacity rule and the dark-only copy (one rule instead of two).
2. **Still to discover without the circle:** `.pp-sc` loses its dashed border, wash and round shape. The flag shows at its own
   shape: `height:36px; width:auto; max-width:60px; border-radius:5px`, 1 px `--hair` ring, 8 px above the name. Name and region
   unchanged (centred under the flag, as the stamps). The tap and press dip stay on the whole slot.
3. "Still to discover" already says these are missing; no greying or dashed frame needed.

**Sizes:** stamp 96 px (unchanged); flag 36 px tall (about 54 px wide for 3:2 flags).

Checked: light/dark, 4 seasons, 320/360/412 (house look: after-house.png; matrix is scrolled to Still to discover).
