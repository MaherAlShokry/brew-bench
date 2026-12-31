# Brew page: the main button logs a brew; Start is hidden until you scroll

**Problem.** The Brew page's pill row (`#dacts`) offers *Log this brew* (dark, main) and *Save as recipe*. Nothing on the
first screen starts a brew. With a recipe picked, *Start* only shows in the sticky band after you scroll past the setup;
with no recipe ("Brew freely") there is no Start anywhere. A new user's first brew goes through *Your first brew*, below the fold.

**Flow change.**
- The row becomes **Start brewing** (main, dark pill) · **Log this brew** (light pill). Same row, same pill sizes.
- Start brewing with a recipe picked opens the timer (`dialTimer()`); with none picked it opens the recipe picker
  (`#i-rec`, the same list as the Recipe tile), and picking one opens the timer.
- **Save as recipe** moves out of the row to the foot of *Tune it* (`.dtune`), next to the dials it saves.
- The scrolled band's Start stays as it is (it is the same action, kept in reach while scrolled).

**Words.** "Start brewing" (button). "Log this brew" unchanged. "Save as recipe" unchanged.

**What moves / sizes.**
- Start brewing: the row's existing main pill (`.on` look), icon disc 44 px, solid play triangle, icon `--esp2` on the
  accent disc (house rule). Log this brew loses `.on` and takes the light pill look.
- Save as recipe: pill 52 px tall, `--surface` fill, `--ink` text, 44 px disc in `--accent` 18% over `--surface`,
  icon `--accent-ink`; left-aligned under the last Tune it dial, 10 px above.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| First run: open app → timer running | 4 + scroll (Your first brew, recipe, Start timer, Start) | 3, no scroll (Start brewing, recipe, Start) |
| Returning, recipe picked → timer | scroll + band Start + Start = 2 + scroll | 2, no scroll |
| "Brew freely" → timer | no route on the page | Start brewing → recipe → Start = 3 |

**Files.** `today.png` (first run, no Start with a recipe picked, Start only in the scrolled band), `after.png`,
`after-save.png` (Save as recipe in Tune it), `matrix.png`, `mock-1.css`, `mock-1.js`.

**Not changed.** *Your first brew* card stays; tiles, band and tab bar untouched.

Checked: light/dark, 4 seasons, 320/360/412
