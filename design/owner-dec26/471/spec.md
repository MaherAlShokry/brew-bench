# #471 Origins map and family tree: design spec

Mock: `mock.css` + `mock.js` (shots: `shot.cjs`, `states.cjs`, `compose.py`). The mock's `P` prefix only beats today's cascade; in the app, edit the existing rules.

## 1. Map card (the map sat loose)
Why: the map box ran past the page edges, faded out top and bottom (a gradient mask), and kept empty Arctic and Antarctic strips.
- `.mapbox`: margin 0 (sits inside the page's 10px inset, not -10px), radius `--r-xl` (28px), solid `background:var(--map-sea)`, ring `inset 0 0 0 1px var(--line)`, `overflow:hidden`. No glass gradient. The belt and tropic lines now stop at the card edge.
- `#worldmap`: no `mask-image` (the card edge ends the map).
- World view frame: `WORLD = [30,92,950,348]` (also the template's `viewBox`). This keeps Kona (x 75) through Papua New Guinea, Mexico through southern Brazil and Réunion. Countries stay the same size; the card goes from 252 to about 200px tall at 360.
- The view bar stays inside the card, `margin:0 8px 8px`.

## 2. Land and sea colours (dark land was hard to read)
Set the tokens on `#map`. `--ocean` stays the country border and tropic-label halo, now equal to the sea.
| | light | dark |
|---|---|---|
| `--map-sea` | `color-mix(in srgb,var(--cherry) 7%,var(--surface))` | `color-mix(in srgb,var(--cherry) 6%,var(--paper))` |
| `--land` | `color-mix(in srgb,var(--ink) 18%,var(--surface))` | `color-mix(in srgb,var(--ink) 20%,var(--surface))` |
| `--ocean` | `var(--map-sea)` | same |
| `--belt` | `color-mix(in srgb,var(--honey) 16%,transparent)` | same |

Resolved colours (sea / land, land-to-sea contrast; lowest coffee-region-to-land contrast):
- light: winter #EFF4FC / #D4D6DA, spring #F0F7F2 / #D4D7D6, summer #FDF5EE / #D9D6D2, autumn #FBEEE7 / #D9D2CB. Land to sea 1.32–1.34; region to land 1.58 or more.
- dark: winter #0F1C2C / #3B4759, spring #0F1F14 / #3B4A41, summer #251908 / #4F4334, autumn #25130A / #503E35. Land to sea 1.77–1.84 (today 1.06–1.12); region to land 1.60 or more. Coffee countries keep their `--paper` outline.

## 3. Country cards (tall, and cut mid-word at the strip edge)
- Strip `.orow`: margin `0 -10px`, padding `2px 10px 12px`, gap 10px, `scroll-snap-type:x mandatory`, `scroll-padding:0 10px`.
- Card width `calc((100% - 24px)/2)` (snap start). This shows 2 whole cards plus a 14px peek of the third. Card padding is 6px and the text margin 8px, so text starts 14px in: the peek only ever shows the card edge and the flag, never letters.
- Flag slot: `aspect-ratio:4/3` instead of `height:104px`, so the whole flag picture (#472) stays whole at any width. Same `cover` fill.
- Name: `--h-card`, line-height 1.2, wraps to 2 lines on word breaks (`overflow-wrap:normal`).
- Taste notes: tags wrap (`flex-wrap`, gap 4px) instead of stacking, `--tag-h` 24px, .75rem/800, padding `0 8px 0 3px`, dot 14px.
- Height at 360: 245px typical (today 287), 273px when the tags need 3 rows, 292px with a 2-line name. A row's cards share its tallest height.
- Long names: put a no-break space inside the brackets of "Réunion (Île Bourbon)" so it breaks before "(", not after "Île". "Dominican Republic" and "Papua New Guinea" break cleanly on 2 lines.
- 320px: cards are 152px wide (the same size as today's flag slot), and the 3 tags can take 3 rows. Nothing clips (see `states-320.png`).

## 4. Where coffee began = In season card (two looks)
- `#info.mi-e` takes the `#mapseason` shell: same background, ring, radius 24px, padding 14px.
- Header like `.ms-head`: a 38px icon disc (`SXI.globe`, the same disc colours as In season's sprout) and the title "Where coffee began" (1.02rem/800). "Start here" moves under it as a small line (.78rem/500, `--muted`).
- Origins use the In season chips: 46px tall, flag in the 38px disc, .86rem/700, same light and dark fills. Same 2-column grid; the odd last chip (South Sudan) spans the row (`grid-column:1/-1`). Markup: `.seg.filters.ms-seg` with `role=group`, `aria-label="Where coffee began"`.
- Spacing: 14px between the map, In season and this card (`.atlas{row-gap:14px}`, `#info.mi-e{margin-top:0}`).
- Unchanged: the In season card, its pressed state and country list, and the picked-origin panel.

## 5. Family tree (big, mostly empty canvas)
- Window: `.treebox{height:clamp(360px,52vh,460px);overflow:auto;overscroll-behavior:contain}`. It pans both ways instead of putting 1,079px of tree on the page. `.treewrap` is a solid `--surface` card with a `--line` ring.
- Generation pills move out of the SVG into a sticky HTML row at the top of the scrolling box: `position:sticky;top:0`, 52px tall, `--surface` background, 1px `--line` bottom edge, `margin-bottom:-52px`. Pills keep their positions (`x*1.22+18`), colours, the 30px height and 12.5px/700 text. They stay in view while you pan down and slide with their columns sideways. The row is `aria-hidden`; the SVG keeps its labels.
- Wild species gather round the trunk they feed (data y only, same column):
  - C. eugenioides: 140 → 280 (just above Coffea arabica)
  - C. canephora: 560 → 380 (just below it)
  - Liberica: 730 → 430
  - C. stenophylla: 780 → 470
- Opening view: still column 1 at the left (#422.6 kept). The existing `toTrunk` now runs because the box scrolls: trunk at 32% of the height, all 4 species and the start of the arabica trunk in view.
- 320 / 412: the same window; the trunk pill is cut at the right edge at every width (it shows there is more to pan).

Not changed: the flags (whole pictures, #472), the other Explore pages, and desktop at 1000px and up (not checked).
Tests that touch these parts, to re-run: `stripcards`, `qa-ds-consistency`, `popback` (cards); `mapchips`, `mappic`, `rounds` (start card, map picture); `consist3` (tag sizes).

Checked: light/dark, 4 seasons, 320/360/412
