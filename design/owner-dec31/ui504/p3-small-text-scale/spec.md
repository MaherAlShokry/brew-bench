# Small text: 25 sizes and thin weights, no clear scale with the new font

**Today.** `src/template.html` has a scale (`--fs-xs .78`, `--fs-sm .86`, `--fs-md 1`, `--fs-lg 1.18`, `--fs-xl 1.5rem`, plus the
heading tiers), but most rules set their own size: 25 different rem values, from .58 to .98rem (.8rem ×75, .82 ×66, .72 ×37,
.74 ×34, .7 ×26, .68, .66, .64, .62, .6, .58 …). On ten main pages at 360 px there are about 70 size/weight pairs in use; ~900
pieces of text are 10.6–12.2 CSS px, which the 0.92 page scale shows at 10–11 px. With Albert Sans (lighter, smaller x-height than
Bricolage) the captions at weight 400–500 now look faint: "ZP6 Special", "water", "ratio", "bloom", "Under / Sweet spot / Over" on
the Brew page; "brews", "first tried", "of coffee", "Best of the year" on the year card; "Why and when", "From your cabinet".

**Proposed: one 7-step text scale, a floor, and a weight floor.**
| Step | Size | Weight | Use |
|---|---|---|---|
| caption | `--fs-xs` .78rem | 600–800 | captions under numbers, tags, timeline labels |
| small | `--fs-sm` .86rem | 500–700 | sub-lines, card meta (roastery · origin) |
| body | `--fs-md` 1rem | 400–500 | sentences |
| card / group / section titles | `--h-card` 1 · `--h-grp` 1.1 · `--h-sec` 1.3rem | 800 | as today |
| lead | `--fs-lg` 1.18rem | 700–800 | the big name on a card |
| display | `--fs-xl` 1.5rem and up | 800 | numbers, hero titles (unchanged) |

1. Nothing under `--fs-xs`. Every .58–.76rem rule points at `--fs-xs`; .8–.84rem at `--fs-xs` or `--fs-sm` (whichever is closer);
   .88–.98rem at `--fs-sm` or `--fs-md`. No new literal sizes; a heading joins a tier as SKILL.md already says.
2. Below `--fs-md`, weight is at least 600 (the Dec 31 lesson: thinner font lowered contrast on coloured cards, 4.72 → 4.50).
3. `tests/e2e/consist3.cjs` grows a check: any visible text with a size not in the scale, or under .78rem, fails.

**Mockup** (mock-3.js) snaps each piece of text to the nearest step with the floors; nothing else moves. after.png is the Brew
page (thin captions round the cup); after-yearcard.png the year card. Matrix: no new wraps or clipping at 320.

**Watch:** chips and tags already on tokens (`--chip-h`, `--tag-h`) keep theirs; tabular digits stay where numbers change.

Checked: light/dark, 4 seasons, 320/360/412.
