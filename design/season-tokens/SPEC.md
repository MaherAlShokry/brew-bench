# Season colours: same contrast in every season

**Found by:** the design audit's season sweep. Every screen and sheet was checked in spring, summer, autumn and winter, light and dark, at 360 px, on build 6d5e470.
**Builds on:** #342. Run its mock with this one. Winter already passes with #342; this issue closes the gaps that show only in the other seasons.

## The problem
Winter passes everywhere, but summer, spring and autumn each lose contrast in a few places:

1. **Summer's dark feature cards are too light.** `--feat` mixes `--cherry` 52% into near-black. Summer's cherry (#E26A12) is the brightest of the four, so its cards (log sheet cup card, Settings stats, trophies, passport) come out a mid brown (#7F3D0E). Cream labels on them drop to 3.7–4.4:1.
2. **Summer and autumn `--accent-ink` is too light** for text on their own tints: recipe, tips and new-recipe labels, and the coffee sheet's tag number.
3. **Spring `--muted` (#557064)** reads at 4.3–4.49 on spring's pale green surfaces: roast date placeholder, process notes, champion year, add-coffee hints.
4. Smaller items:
   - Guide time labels use the bright `--cherry` as text in summer (3.33).
   - The plan card's emphasis in spring and autumn dark is brown on a pale card (4.38).
   - Recipe shelf meta is cream at 75% opacity.
   - Log sheet cup-card dial labels are cream at 65–80%.
   - Passport fraction ("/5") and ring "%" are at 65–70% opacity.
   - Map empty-state kicker is accent mixed with ink.
   - Coffee origin "have" chip in dark mode is a mid-tone fill under pale text.
   - Variety tile in the profile sheet: #342's 60% still misses in spring and autumn (4.42).

## The fix (tokens first, then a few labels)
| Token / rule | Now | New |
|---|---|---|
| summer light `--feat-m` | 52% | **40%** |
| summer light `--accent-ink`, `--honey-ink` | #B4600A | **#9A4F05** |
| autumn light `--accent-ink`, `--honey-ink` | #A3500E | **#8E430A** |
| spring light `--muted` | #557064 | **#4A6357** |
| `#vd .bd-tag b` (light) | accent | `--accent-ink` |
| cream labels on feature cards (`.st-big small`, `.st-ti`, `.lg-fm`, `.yc-bar i`, `.yic-line small`, `.cd-gn small`, `.pp-kt small`) | crm 55–75% | crm **88%** |
| `.t5-blk small`, passport `.pp-facts small` and `.pp-ring2 small`, profile `.tb-sh small`, log-sheet `.tk-dv b/small`, `.tk-dl` | 60–80% / opacity | full `--crm`, opacity 1 |
| `.rsh-open small` | opacity .75 | opacity 1, crm 88% |
| `.oplan-m em` | brown | `inherit` (keeps 800 weight) |
| map empty `.mi-k` (light) | accent+ink mix | `--accent-ink` |
| Guide `.ref` time cell and `b` (light) | `--cherry` | `--accent-ink` |
| dark `#bv-coffees .cd-f.have` | accent 30% | accent **22%** |
| `#vd .tb-t.tb-v` (from #342) | 60% | **50%** |

The gold trophy counts and other gold accents stay gold; they pass once the summer card is darker.

## Checked
- audit4 sweep, 360 px, light and dark, all four seasons, with #342 + this mock: **no text below 4.5:1**.
- The only remaining flags are known non-text items: the ●●● strength dots (graphic, above 3:1), hidden seg buttons, dial "0" and `.ls-v` painted by text-fill.
- Images: `season1.jpg` and `season2.jpg` (before | after).

`mock.css` is the exact CSS used. Build it as token changes in the season blocks (template.html, around lines 27–30, 1550 and 6091), not as overrides.
