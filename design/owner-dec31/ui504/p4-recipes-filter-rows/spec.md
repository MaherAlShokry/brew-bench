# Recipes: three rows of filters before the first recipe, and Champions twice

**Today.** Under the search field the Recipes page stacks three ways to narrow the same list, each in its own part: the icon tab
row (All, Champions, Yours, Saved, Surprise me), a sideways row of 25 brewer chips with no heading, then the featured champion
cards, then "Brew by kind" discs (Champions, Pour-over, Immersion, AeroPress, Espresso-like, Iced and cold). The brewer chips sit
between the tabs and the featured cards, so the top reads as two filter rows glued together and the featured cards start at y≈410.
"Champions" is offered twice (a tab and a disc).

**Proposed (move, don't repaint).**
1. **Top of page:** search, the tab row, then the featured shelf (`.rshelf`) straight away, 6 px under the tabs.
2. **One "browse" block** further down, in this order: "Brew by kind" (discs), then a new group heading **"By brewer"**
   (`h3.rh`, the same tier as "Brew by kind" and "Collections", season mark included) with the existing brewer chips (`.bshelf`)
   under it, then "Collections". 18 px above "By brewer", the heading-to-row gap the other two groups use.
3. **Champions disc goes** from Brew by kind (`[data-cup=champ]`); the Champions tab does that job. Five kinds remain; at 412 they
   fit without scrolling, at 320/360 the row still scrolls sideways as today.
4. Nothing else changes: same chips, discs, colours and sizes. A picked brewer chip still filters "All recipes" the same way and
   the page scrolls to the list as today.

**Why:** the top becomes "find (search) → choose a set (tabs) → see the picks"; the two "narrow by what you brew with" controls
(kind and brewer) sit together and are named.

Checked: light/dark, 4 seasons, 320/360/412 (house look: after-house.png).
