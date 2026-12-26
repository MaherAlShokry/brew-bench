# #455 Coffee page: a cleaner More section

**What changes and why**
- The three espresso docks become one list card, styled like "Your cups vs the bag" above it: three dark capsules in a row read as heavy and loud for secondary actions.
- Each counter and action becomes a list row (icon disc, words, controls on the right), with a hairline between rows: one rhythm instead of three different pill shapes.
- −/+ become one stepper pill. The tick stays a filled accent disc, so "take it off the bag" is still the main action.
- Finish the bag and New recipe become full-width rows ending in the bag card's arrow disc. Full-width rows leave room for long labels ("Back on the shelf") at 320.
- Remove this coffee stays the red text button under the card, outside it, so it's still clearly the destructive one. It grows to a 44px target.

**Markup (beans.js, More block):** wrap the `.bm-dock` rows and `.bm-acts` in one `<div class="bm-card">`, and add
`<span class="bm-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span>` as the last child of each `.bm-a`
(same arrow as `.bg2-go`). Everything else stays: ids, aria-labels, the `.bm-x` short words, the `.bm-sr` output, the rebuy form, the earlier bags.
mock.js does exactly this.

**Values** (mock.css; it uses !important only to beat the stacked `:root…` rules. In the app, edit the existing
`#vd .bd-more.bm2 .bm-dock / .bm-acts / .bm-a` rules and drop the `--btn-cap`/esp capsule backgrounds and shadows.)
- Card: `--surface`, `inset 0 0 0 1px var(--line)`, radius `--r-lg` (24px), padding 0 14px, 4px below.
- Row: flex, gap 8px, min-height 64px, padding 10px 0. Hairline `1px solid var(--line)` between rows. No background of its own.
- Icon disc: 36px circle, 20px solid icon (the same SXI icons: cup, bag, flag, bookmark, repeat). Light: `--ink` disc, icon `color-mix(--honey 62%, #fff)`. Dark: `--honey` disc, icon #0E2A55. These match The coffee tiles' discs. 12px from the words.
- Title: 800 1rem/1.2 display, `--ink`, one line, ellipsis. Sub-line ("15 g off the bag"): 500 .8rem body, `--muted`, with the grams 800 `--ink`.
- Stepper: two 44×44 halves, one pill (999px outer radius), `--surface2` fill, 1px `--line` divider, glyphs 700 1.3rem `--honey-ink`.
  Disabled − (bought once, no earlier bags): glyph `color-mix(--muted 45%, transparent)`.
- Tick: 44px disc, `--honey-ink` fill, `--surface` icon. Not `--honey`: white on summer's yellow is 2.3:1; `--honey-ink` gives at least 3.1:1 light and 9:1 dark.
- Arrow disc: 28px circle on `--surface2`, 16px chevron, `--muted`, stroke 2.4.
- Order in a counter row: words (flex 1), −, +, tick. CSS `order` only; the DOM order stays the same.
- Remove: unchanged colours (#B5452F light / #E8836C dark) and trash icon, `min-height:44px`, 4px above.

**Copy:** unchanged. Brewed a cup / 15 g off the bag; Bought once / Bought N times; Finish the bag; New recipe;
finished: Bought again, Back on the shelf, New recipe; Remove this coffee.

**States**
- Bag in progress: 4 rows (Brewed a cup, Bought, Finish the bag, New recipe).
- Finished coffee: 3 action rows (Bought again, Back on the shelf, New recipe). The rebuy form still opens below the card.
- Large counts ("Bought 12 times", "250 g off the bag") fit at 320 without wrapping.
- 320px: the app's existing narrow rule already shortens the title to "Brewed". Keep it. The sub-line stays whole.
- 200% text / ~195px: keep the existing zoom rule's idea. The counter row wraps, so the words take the full width and the
  stepper and tick go on the line below (`flex-wrap:wrap; .bm-p{flex:1 1 100%}`). I did not mock this.
- Focus: rows and stepper halves use the house focus ring. Add `.bm-card .bm-a` to the inset-ring list, since rows fill the card's width.

Checked: light/dark, 4 seasons, 320/360/412
