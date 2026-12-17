# Leftover contrast items, second audit, 17 Dec (build 6d5e470)

These are borderline text-contrast misses that were not part of #337. Each value is measured at 360 px, before → after the mock (`mock.css`).

| # | Where | Before | Fix | After |
|---|---|---|---|---|
| a | History timeline era pill ("Deep past"), light | 4.13 | Text `color-mix(--esp 55%, #000)` on the blue pill, light only | pass |
| b | Coffee profile quote date `.mx-q small` | 4.49 | Cream 55% → 72% | pass |
| c | Note tiles `.vx-nt` ("Floral"), in the profile sheet, map info and note rows | 3.06 | Label full `--crm`; tile `background:oklch(from var(--nc) calc(l*.9) c h)` | pass |
| d | Coffee sheet, "Your cups vs the bag" missed chips | 2.88 | `.cvb-miss` opacity .65 → .85; em `color-mix(--muted 50%, --ink)` | pass |
| e | Coffees season deck count "/1" | 4.27 dark | Cream 60% → 78% | pass |
| f | Flavour wheel step counter "1 / 3" | 3.97 dark | `color-mix(--muted 45%, --ink)` | pass |
| g | Champions countdown units ("sec"), dark | 4.27 | `#ch-next .cd2 .cdclock small` honey 75% mixed with white, dark only | pass |
| h | Gear kit tile subtitle ("Manual") | 4.37 | Cream 55% → 74% | pass |
| i | Passport holder line ("Sam · Since 2026") | 4.45 dark | Cream 62% → 76% | pass |
| j | Coffee profile Variety tile label (left over from #337 item 5) | 3.62 | Tile `background-color:color-mix(var(--c) 60%, #1C130D)`. A scrim was tried and rejected: it hid the flag stripe on the Origin tile. | pass |

**Skipped, with reasons:**
- The coffee sheet near-match dots "●●●" (4.17) are a graphic, so they need 3:1, which they meet.
- `.ls-v small` in the log stepper is painted by the inherited `-webkit-text-fill-color: var(--esp)`, so it reads fine. The checker reads `color`.
