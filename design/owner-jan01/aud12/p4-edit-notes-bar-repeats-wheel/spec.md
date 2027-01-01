# Edit coffee, Tasting notes: the colour bar says again what the wheel shows

**Today.** The Tasting notes card shows the same picks three ways:
1. The wheel: each family's petal carries its count ("1 Fruity", "1 Floral", "1 Nutty"), and the hub says "3 notes".
2. The header: "3 of 12".
3. Under the picked chips: a 10 px bar split by family, and a key "Fruity 33% · Floral 33% · Nutty/Cocoa 33%".

Every note picked here has the same weight, so the bar is always the wheel's counts as percentages. With 2 or 3 notes
it reads as false precision ("33%"). It sits between your picks and the search field, the two things you use most.

**Change.** Leave `flBar(...)` out of Edit coffee (`src/beans.js`, the `tn-sel` block that adds it when more than one
note is picked). The picked chips then sit straight above "Find or type a note", 12 px apart as today.
- Keep the header's "3 of 12" (it tells you the limit) and the hub (it is the shared wheel).
- The card gets 40 px shorter with 2 or more notes.
- The Flavour profile page and Your palate keep their bar. There the notes have different strengths, and Your palate
  has no wheel.

**Mock:** `mock-4.css` (hides `#tn-sel>.fwbar` and `.fwbar-key`).

Checked: light/dark, 4 seasons, 320/360/412
