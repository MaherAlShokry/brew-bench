# Share sheet: Share image is below the fold, under ten colour choices

**Problem.** *Share this brew* opens a sheet with a large card preview, a Dark/Light switch and ten colour swatches
in two rows. **Share image** comes after all of that, below the fold at 360 × 740. Tapping the preview also shares, but
nothing says so. In *Send to*, the first app is **More**: it opens the phone's own share menu with a PDF, which the
name doesn't say.

**Flow change.**
- The **Share image** row (pill + save button, `.sh-acts`) is pinned to the foot of the sheet while it scrolls (sticky,
  moved not copied), so it is always in reach while you pick a look.
- The ten colours sit in one sideways-scrolling row (same swatches, same order), which takes one row less.
- **More** → **Other apps**.

**Words.** "Other apps" (replaces "More"). "Share image" unchanged.

**Sizes / colours.** Pinned row: 12 px padding (plus the safe-area inset at the bottom), full sheet width, background
`--surface` (the sheet's own), a 1 px `--line` hairline on top. Swatches 58 px each, 6 px gap, no scrollbar.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Brew → share its image | open brew, Share this brew, scroll, Share image = 3 + scroll | 3, no scroll |
| Change colour, then share | scroll, colour, Share image | colour, Share image |

**Files.** `today.png`, `after.png`, `after-scroll.png` (Send to and Save as still reachable above the pinned row),
`matrix.png`, `mock-1.css`, `mock-1.js`.

Checked: light/dark, 4 seasons, 320/360/412
