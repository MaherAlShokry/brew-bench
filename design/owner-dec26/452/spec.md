# #452 Advent calendar: the sections lower down

All values use existing tokens. `mock.css` holds the exact rules and `mock.js` the markup changes. In template.html, edit the existing `#vd .ab-*` rules and delete the ones these replace (the mock's `#vd#vd#vd#vd`/`!important` is only there to win in the mock).

**Shared card header** (`.ab-cardh`, new, used 5×): a solid 24px icon in `--accent`, then the title at `--h-grp`/800 `--ink`, with an optional tag on the right and an optional caption below (.8rem/600 `--muted`). Every card is `--surface` with an inset 1px `--line` ring, radius 28px (the Honourable mentions card) and padding 16px 14px.

1. **Tied ratings** (before: a settings-style list with line arrows). Now a card like Honourable mentions.
   - Header: sort icon (solid) + "Tied ratings". Caption: "Rated the same? The earlier door comes first. Tap one to put it above."
   - Row: grid `48px 1fr 40px`, gap 12, min-height 60, divider `--ink` 8%. Cells: the tie's rating pill (`.bcl-rt`, .74rem), then the name (`--h-card`/800) over "Move above …" (.78rem `--muted`), then a 40px disc in `--accent` holding a solid up arrow in `--esp2` (the active-tab icon pair). The whole row stays the button (≥44px). The aria-label is unchanged.
   - Long names wrap (up to 3 lines at 320px); the disc stays centred.
2. **Honourable mentions**: the rosette `HM_SVG` (beans.js) becomes a solid filled rosette, which the Top 5 page picks up too. The row becomes a grid `56px 1fr auto`: the plate (ring now 2px `--line`, was accent), the name over "4th · Door 8" (place = index+4), and the rating pill pinned right, so the pills line up (before, they drifted with the name length). Text is left-aligned.
3. **Your review of the box**: remove the ruled lines. They were a `repeating-linear-gradient` (no gradients) and never sat under the text. The field is a plain card: padding 14px 16px, min-height 120, font .95rem/1.5. Focus uses the house ring, with no line colour change.
4. **Origins**: the 3-column tinted tiles become one list card, and the per-origin colour wash is gone.
   - Row: grid `34px 1fr auto`, min-height 60, divider `--ink` 8%. Cells: the flag (34×24, as now), the name (`--h-card`/800, wraps anywhere) over "2 doors" (.78rem `--muted`), and the rating pill on the right.
   - Empty `.ab-os` draws nothing (`:empty{display:none}`).
   - **Process** chips ("4 Natural") become a card. Header: a solid bean icon + "Process". Each process gets the "How the doors rated" bar row, laid out as name + "N doors" on one line with a full-width bar under them (row-gap 6), so long names ("White and yellow honey") never squeeze the bar.
5. **Ratings**
   - Figures: four rings of one size, 58px. Best and lowest become rings too (value/5); before, they were a tile and a grey square. Arcs are honey #E2B866 (as the existing ring), and Rated uses `--accent` (it shows progress, not a rating). Track: `--ink` 10%. The dashed cell dividers are removed.
   - Each figure gets a caption in sentence case on two lines (.78rem/700 `--ink`, then .7rem `--muted`): "Average / of 5", "Best / Door 1", "Lowest / Door 6", "Rated / of 22" (`s.open`).
   - Chart card: header with a solid bar icon + "Door by door", and on the right a static tag (`--tag-h`, .75rem/800, `--ink` 7% fill) showing a 14px dashed swatch + "Average 4.1". It replaces the legend line under the chart (delete `.ab-legend`). The average line opacity goes to .7.
   - Bar values (`.ab-bv`) are drawn only while 12 doors or fewer are shown. At 22 doors they collided ("4½4½").
   - "How the doors rated" moves inside its card as its header (solid list icon). Counts are now `--ink` with tabular numbers.
6. **Scrolled header** (`.ab-head.ab-past`): one row, like a coffee's scrolled header.
   - Height `calc(68px + var(--cut-top))`, background `color-mix(in srgb,var(--cherry) 40%,#0B0F14)` (the coffee band colour), no shadow.
   - Photo 36px round at left 20px with a cream 30% ring of 1.5px. Next to it, "Advent 2026" as plain text (.72rem/700, cream 72%, no pill fill) over the name (1.05rem/800 cream, one line, ellipsis).
   - Close stays where it is. Share and Edit hide once scrolled, as on a coffee's page; they stay at the top of the page. The buttons' own disc and icon rule is not touched.
   - **Owner call**: if Share and Edit must stay in the bar, keep them. The name then gets only about 120px at 360 (about 80px at 320).

States:
- **Empty**: no ties means no Tied card. Fewer than 4 rated means no Honourable mentions. No origins means no list card. No process means no Process card. Nothing rated keeps today's caption.
- **Long text**: names wrap in the cards; the header name ellipsises.
- **320px**: checked with a 46-character calendar name and coffee name. Nothing clips or overlaps.

Checked: light/dark, 4 seasons, 320/360/412
