# #224 Whole-app look consistency pass

This audit was done on the working branch at `4a36fca`. It covers every main tab, all six Beans views, all eleven Explore and
tool pages, and four sheets (recipe, profile, Good to know, Log a brew), in light and dark, all four seasons, and at
320/360/412 px. An automated check measured these on every visible element: line icons, gradients, font, Title Case, cut-off
text, squashed photos, and colours that ignore the season. A by-eye review used full-page galleries.

## Fixes, most visible first

| # | What | Where | Fix | Image |
|---|---|---|---|---|
| 1 | **Line icons** (stroke, no fill) | Bottom nav (all 5), chevrons on cards (Explore, Seed to cup, Roastery, Top 5, Brew plan), search fields, `+`/`−` buttons, the list icon on Brew, Type on Scan, the globes on Passport | Use the app's own solid set `SXI` (cup, book, bean, compass, sun already exist). Add four solid glyphs to `SXI`: chevron, search, plus and minus (paths are in `mock.js`). Progress rings (Brew knobs, season ring, region rings) are drawings, not icons, so they stay | `224-nav.jpg`, `224-hub.jpg`, `224-rsearch.jpg`, `224-line-icons.jpg` |
| 2 | **A button that ignores the season** | Gear → each grinder → **Coarser** is hard-coded caramel `rgb(201,130,63)` in every season, while **Finer** follows the season | Give Coarser the same accent token as Finer. They're a pair | `224-gear.jpg` |
| 3 | **Gradients** | Explore cards: a radial glow behind the grid (`.hubgrid::before`, which is invisible anyway). History family tree: fade edges (`.treewrap::before/::after`). Brew: the "Under / Sweet spot / Over" gauge track (`.gauge`) | Delete the Explore glow. Tree: replace the fades with a solid edge in the card colour; removing them alone leaves names cut hard at the edge. Gauge: a solid track with a solid sweet-spot segment. Patterns that aren't colour gradients (diary ruled lines, passport barcode, passport dot texture) are left as they are | `224-gradients.jpg`, `224-tree.jpg` |
| 4 | **Second font** | All body text (paragraphs, small print, times, meta lines) uses Inter (`--body`), and only headings use Bricolage. The house rule says Bricolage everywhere | **Owner decides.** (a) Keep Inter for body text and update the rule, or (b) set `--body` to Bricolage, a one-token change. The mock shows (b): a subtle difference, a few lines wrap differently at 320 px, nothing clips | `224-font.jpg`, `224-fontlog.jpg` |
| 5 | **Card corners** | Card-like boxes use 9 radii: 14, 16, 18, 20, 22, 24, 26, 28, 30 and 32 px | Three tokens: 16 (inner tiles and small cards), 24 (cards), 32 (hero and stage cards). Pills stay at 999 | none (list below) |
| 6 | **See-through bottom nav** | Headings scroll faintly behind the nav's left end (for example "Where coffee comes from" on Explore) | Make the bar's background opaque, or at least more solid | `224-nav.jpg`, left of each "before" |
| 7 | **Check by eye: warm cards in cool seasons** | Brew log rows (cream and pink tint), the Passport stamp panel and region tiles stay warm paper colours in winter and spring | Ask the owner: deliberate "paper" look, or should they take the season tint? | `224-gallery-beans-*.jpg` |

### Radius inventory (from the audit)
- 14 px: Processes tags
- 16 px: Techniques tiles, Guide tips
- 18 px: Brew setup pictures
- 20 px: Log notes, Diary stats, recipe deck, profile numbers
- 22 px: Brew steps, Scan fields, profile quote
- 24 px: Wheel info, Guide cards, Brew knobs
- 26 px: recipe rows, Championships compare, Settings reminders
- 28 px: Beans hero
- 30 px: season card, Top 5 stage, recipe sheet
- 32 px: Scan bento, Settings top

## Coffee page, Add a coffee, add menu (checked in a second pass)
- Line icons: the sheet close `×`, the `+` buttons (add origin, add variety, Add to the gallery), the Brew it button, the search in Tasting notes, and the add-menu icons (Scan a bag, Add a coffee, advent calendar, roastery). These join fix #1.
- Gradient: the dark fade over the bag photo at the top of the coffee page (`.bd-hero::after`). It keeps the title readable on any photo, so it's the owner's call: keep it as the one exception, or use a solid band behind the title.
- No cut-off text at 320/360/412 px, and buttons follow the season. The flavour wheel's pastel family colours stay the same in every season, which is deliberate (they're the wheel's own colours).

## What passed
- **Sentence case:** every Title Case hit was a proper name (roasters, countries, people, brewers, "World Barista Championship").
- **Cut-off text:** none at 320, 360 or 412 px. The app lays out at 391 px and shows it at 92% on purpose (`initial-scale=0.92`).
- **Buttons and coloured panels follow the season everywhere** except Coarser (#2). Recipe cards keep a colour per recipe, which looks deliberate.

## Bag photos
Six sample bag photos in different shapes (tall 9:16, 3:4, square, 4:3, 16:9, and a large 3000×4000) were added to every coffee (`samplephotos.cjs`). Checked: Coffees, Brew log, Roastery, Diary, Passport, Top 5, Explore, Brew, the coffee page, and Edit coffee, in light 360, dark 360, light 320, and dark 412.
- Passed: every photo slot fills its space (`object-fit: cover`). No squashed, letterboxed, or blurred photos, and round logos stay round. In round slots, tall photos lose a bit of their top and bottom, which is fine.
- **Fix: the Roastery view's photo tiles are soft.** The tile (`.bpic.card.bagged.has > img.now` in `.bcc-top.ph`) shows the small 240 px copy from `BIMG.small`, but it's drawn at about 167×148 CSS px. That is about 333 device px at 360 and 389 at 412, so the photo is stretched 1.4–1.6×. Fix (tested on a local build): in `src/beans.js` line 1150, change `.crow:not(.bnc)` to `.crow:not(.bnc):not(.rv-card)` in `SMALLPIC`, so this tile gets the 720 px copy. Don't use `.bcc`: that would also give the bigger copy to every card in the Coffees view, where 240 px is enough. Close-up: `224-photo-lowres.jpg`. Before/after: `224-photo-fix-ba.jpg`.
- Crop sheets of every photo slot: `224-photos-light360.jpg`, `224-photos-dark360.jpg`.

## Not checked
- Real phone photos and the phone itself (the photo check used drawn sample bags).
- Spacing was judged by eye only, not measured.
- The real phone.

`mock.js` is the prototype used for the "after" images. It was injected in the test browser and is a reference, not drop-in code.
