# Settings › Reminders: two big tiles that look like buttons and don't follow the season

**Today.** Reminders is a pair of 165 px tiles (`.st-duo > .st-rem`) in fixed colours, a brown `#B8763E` and a slate `#6F7FA0`
(`--rc`), in every season and in the house look. Each holds a white-glass disc, a centred name and an "In the app" tag. They are
`div`s: tapping does nothing, though they look like the biggest buttons on the page. Every other setting on the page (App,
About) is a row of the shared list (`.st-list > .setrow`): icon disc, name, control on the right. In winter the brown tile is the
only warm block on a blue page; "Coffee fact / of the day" wraps while its neighbour doesn't.

**Proposed: they join the shared settings list.**
1. Replace `.st-duo` with `.st-list` holding two `.setrow.inl` rows, exactly the markup of "Pick up where I left off":
   `span.ic.tk-i` with the reminder's icon (bell, bulb) and its tint in `--tc` (today's `--rc` values are fine there: the list's
   icon discs already take one tint each), the name in `.mt b`, and the "In the app" tag (`.st-tag`, `--tag-h`) where the toggle
   sits, `margin-left:auto`.
2. Same row height (64 px), divider (`--hair`) and padding as the App list; the section heading "Reminders" unchanged.
3. If a reminder becomes switchable (Android), the tag is replaced by the shared toggle (`.tgl`, role switch) and a time line
   under the name (`--fs-sm`, `--muted`, e.g. "Every day at 8:00"), still in the same row. No tile, no fixed colour.
4. `.st-duo`, `.st-rem*` rules can go once nothing uses them.

**Why:** one part for one job across Settings; the page loses 100 px; nothing looks tappable that isn't; no fixed brown/slate
blocks against the season.

Checked: light/dark, 4 seasons, 320/360/412 (house look: after-house.png).
