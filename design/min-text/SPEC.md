# Minimum text size: 0.7rem (11.2px)

A sweep of every screen at 360 px (build 6d5e470) found readable text below 11.2 px:

| Where | Selector | Now |
|---|---|---|
| Explore, cabinet card badge "106 days" | `.cd-pl .cd-day` | 9.6 |
| Profile, trophies "of 65" | `.mx-mn small` | 9.9 |
| Coffees, year card season labels | `.yc-s small` | 10.6 |
| Coffees, fresh crop origin | `.fc-o small` | 10.6 |
| Passport, "New crop arriving" | `.pp-pass-k em` | 10.6 |
| Log a brew dial units "g" | `.tk-dv small` | 10.6 |
| Coffees, "45 days left" | `.cd-gn em` | 10.9 |
| Champions countdown units | `.cdclock small` | 10.9 |
| Explore, "From your cabinet" | `.cd-tx small.cd-k` | 10.9 |
| Explore hub tags ("Atlas") | `.xc-foot .xc-tag` | 10.9 |
| Processes, brew tips labels ("Grind") | `.p2-bt small` | 10.9 |
| Log a brew, recipe ratio note | `.tk-ra small` | 10.9 |

**Fix:** `font-size:.7rem` on all of the above. The only exception is the year chart's month initials (`.yc-bar em`, 9.9 → `.66rem`), which are axis letters.

A re-run of the audit with the mock found no new clipping or overflow on those screens. Before/after: `ba.jpg`.

**Rule going forward:** no readable text below `.7rem`.
