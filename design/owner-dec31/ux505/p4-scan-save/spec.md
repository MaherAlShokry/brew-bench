# After scanning a bag, keeping it is a small + four screens down

**Problem.** After a label is read, the page shows the read card, then a long run of details. The way to keep the
coffee is a small round **+** ("Add to the bean gallery") in the dock at the very foot, about 2000 px down, after a big
**Brew it** pill. *Brew it* is the only labelled button, and it does not add the coffee to Beans, so a new user who taps it
has nothing saved.

**Flow change.**
- The dock (`.sc-dock`) moves up to sit straight under the read card (`.sc-sum`). It is moved, not copied.
- Order in it: **Add to Beans** (main pill, labelled) · **Brew it** (light pill) · share (round, unchanged).
- Add to Beans opens the same prefilled Add form as the + does today.
- The read card's line becomes: "Read on this phone. Check the details, then add it."

**Words.** "Add to Beans" (pill and aria-label, replaces "Add to the bean gallery"). "Brew it" unchanged.

**Sizes / colours.** Row: flex, 8 px gap, 12 px above, 18 px below, no dock shadow/background once it sits inline.
Add to Beans takes Brew it's current main look (height, fill, ink; dark pill). Brew it takes the share button's light
look (no shadow). No new colours: both looks are the existing ones swapped.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Label read → coffee saved | scroll ~2000 px, +, form save = 2 + long scroll | Add to Beans, form save = 2, no scroll |
| Whole scan journey (Beans, +, Scan a bag, read, keep) | ~7 + long scroll | ~7, no scroll |

**Files.** `today.png`, `after.png`, `matrix.png`, `mock-1.css`, `mock-1.js`. The camera can't run headless: the walk
used *Type* → "Read this text" to reach the result page. At 320 px the row is tight but nothing clips.

Checked: light/dark, 4 seasons, 320/360/412
