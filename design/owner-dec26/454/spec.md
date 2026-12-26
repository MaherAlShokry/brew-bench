# #454 What did you taste? sheet: spec

Where: `openNotesPicker` in `src/wheel.js` (markup and `list()`), CSS in `src/template.html`. The mock is `mock.css` + `mock.js`
(it regroups the existing DOM; put the same markup straight into `openNotesPicker`/`list()` instead of the observer).

## What changes and why
- Search field and wheel go in one card: the field and the wheel read as one "find a note" tool, as Log a brew groups its parts in cards.
- Picked notes go in a second card, "Your notes", with a count tag: the result has a home and a title instead of a loose "No notes yet.".
- Clear all becomes a labelled text chip in that card's header, shown only when there are notes: the lone round "swap" button is gone.
- Strength (Light / Medium / Strong) uses the house segmented control (`.seg`) on its own line: 40px targets instead of 26px text taps.
- Done sits alone in the frosted house dock, sticky at the sheet's foot, like Log a brew's "Save to my log".
- Header (pill + title + close) and the Done button's own look are unchanged.

## Values
- Body: `.vd-body.fl-pick` is a column, `gap:12px`.
- Cards (`.fl-card`): `background:var(--surface)`, `border-radius:var(--r-xl)` (28px), padding 16px, no border, no shadow.
  The wheel card uses padding 12px so the wheel keeps today's label size.
- Search `#fl-q`: 48px tall, radius 16px, `background:color-mix(in srgb,var(--ink) 6%,var(--surface))`, `600 1rem` Bricolage, padding 0 16px.
  Copy stays "Find a note". Results chips (`#fl-res`) 10px under it.
- Wheel `#fl-box`: `max-width:360px`, centred, 12px under the field.
- "Your notes" header: flex row, 40px min height, gap 8px, 10px above the list (4px when empty).
  - Title `h3.fl-mt` "Your notes": card tier (`--h-card`, 800). Add it to the card-title tier selector list (consist3).
  - Count tag `.fl-n`: static tag, `--tag-h` (24px), min-width 24px, `.75rem/800`, `background:var(--accent)`, `color:var(--esp2)`; hidden at 0.
  - Clear all: tappable chip, `--chip-h` (40px), `.82rem/700`, pill, padding 0 16px, `background:color-mix(in srgb,var(--ink) 7%,var(--surface))`,
    `color:var(--ink)`, pushed right. Visible text "Clear all", so drop its `aria-label`/`title` (label = text). Same handler and Undo toast.
- Note row `.fl-selrow`: grid `12px | 1fr | 44px`, areas `"dot name remove" / "strength strength strength"`, column gap 10px, row gap 6px,
  padding 8px 6px 8px 12px, radius `var(--r-lg)` (24px), `background:color-mix(in srgb,var(--ink) 5%,var(--surface))`.
  - Dot 12px, the note's colour. Name `800 .95rem`, `--ink`, wraps (`overflow-wrap:anywhere`). Family under it `600 .78rem`, `--muted`.
  - Remove: 44px round, `background:color-mix(in srgb,var(--ink) 8%,var(--surface))`, existing `XI` icon at 16px, label "Remove <note>".
  - Strength: add class `seg` to `.fl-lv` (house segmented look and its season/dark pressed state), `background:var(--surface)`,
    buttons 40px min height, `.82rem/700`. Keep `aria-pressed` and `role="group" aria-label="How strong"`.
- Dock: `.fl-pick>.actions` joins the shared frosted dock rule with `#lsheet .actions.lf-dock, #vd .bd-dock` (surface 72% + blur,
  84% in dark, white hairline, same shadow), sticky `bottom:calc(10px + var(--sa-bottom,0px))`, padding 5px, pill. `#fl-done` fills it.

## States
- Empty: "Your notes" card shows **No notes yet** (`700 .95rem`, ink) over "Tap a colour on the wheel, or find a note above."
  (`500 .88rem`, muted). No count tag, no Clear all. The wheel centre hint stays "tap a colour".
- Many notes: rows stack 8px apart; the dock stays pinned at the foot while the list scrolls (checked at 740px tall).
- Long names ("Candied orange peel", checked): one line at 320/360/412; a longer one wraps to a second line rather than being cut.
- 320px: title wraps to two lines as today; search, wheel, rows, seg (3 × ~80px) and dock all fit with no clipping.

## Not changed / notes
- The Done button's dark-theme check (pale tick on the pale accent disc) is the shared primary button, out of scope here.
- Tests to update: `qa-mainbtn` (Done), `qa-sheettrap-toast` (Clear all now a text chip, still in the sheet), `headbtns`, `consist3`.

Checked: light/dark, 4 seasons, 320/360/412
