# Search: an exact match (Kenya, Geisha, Bloom) sits below your brews

**Problem.** *Search everything* lists sections in a fixed order: Your coffees, Your brews (all of them), Recipes,
Origins, Varieties, Processes, Champions, Coffee words. Typing a name you want to look up puts the thing itself below
the fold: "Kenya" (the origin) at about 815 px, "Geisha" (the variety) after five brew rows, "bloom" (the coffee word)
after five recipes.

**Flow change.**
- A **Best match** section goes first when an origin, variety, process or coffee word is named exactly what you typed
  (ignoring case, accents and a bracketed note, so "Geisha (Gesha)" matches "Geisha"). It is the same row, moved; its
  small line starts with what it is: "Origin · Africa", "Variety · Ethiopian landrace", "Coffee word · …".
- If nothing matches exactly, no Best match section; order as today.
- **Your brews** shows the two newest, then a row **All 5 brews** that opens the Brew log searched for the same word.

**Words.** "Best match" (section heading, same tier as the others). "All 5 brews" (count filled in). Kind words:
Origin, Variety, Process, Coffee word.

**Sizes / colours.** Rows unchanged. "All n brews": the standard row with the list icon the Brew page's *All 159 brews* pill
already uses (`#lb-all`), label in `--accent-ink`.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Look up "Kenya" (origin) | type + scroll + tap | type + tap, no scroll |
| Look up "Geisha" (variety) | type + scroll past 5 brews + tap | type + tap |
| Look up "bloom" (word) | type + scroll past 5 recipes + tap | type + tap |
| See every brew of a coffee | type + scroll | type + All n brews |

**Files.** `today.png`, `after.png` (Kenya), `after-more.png` (Geisha, bloom), `matrix.png`, `mock-1.css`, `mock-1.js`.

Checked: light/dark, 4 seasons, 320/360/412
