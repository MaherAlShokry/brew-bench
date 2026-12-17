# Design audit, 17 Dec (build bd2ee4f)

**Scope:** 30 screens and sheets, in light and dark, at 320, 360 and 412 px. The checks covered contrast (WCAG AA), tap targets, sideways overflow, clipped text, image fit, fonts and gradients. Every flag was checked by eye; false alarms are listed at the end.

**Files:**
- Mock: `mock.css` and `mock.js`. `mock.js` only tags `.tsc.lt` for item 2.
- Before/after image: `ba.jpg`.

After the mock, a re-run of the contrast check passes for items 1–4, 6, 7 and 8 at 320 and 360, in light and dark.

## Fixes

| # | Where | Problem | Fix |
|---|---|---|---|
| 1 | World Champions, light, every season | The first winner card, which is shown as current when none is `.cur`, has its name in cream on a white card (1.06:1). The name can't be seen. The rule that turns the text cream works, but its dark highlight background is overridden by the `rgba(255,255,255,.62)` card background. | Restore the highlight background in light mode: `#champs #ch-tl:not(:has(.chwin.cur))>li:first-child .chwin:first-child{background:var(--sv,var(--esp))}`. Make its `.cw-m` line `color-mix(--crm 72%)`, which matches dark mode. |
| 2 | Techniques, step number discs | Cream digits on the family colour (gold and others) measure 2.4–4.4:1 at 14px. | Keep the solid colour disc. Pick the digit colour per family, whichever of `--crm` and `--esp` gives more contrast on `--c`. This is the same idea as the `.tfam.lt` test at app.js:3188; add `lt` to `.tsc` and use `.tsc.lt .tsc-n{color:var(--esp)}`. Also raise the digit to `1.2rem` (19px, weight 800). That counts as large text, so the mid-tone discs pass 3:1. |
| 3 | Techniques, family count chips `.tf-n` | 3.1–4.2:1. | Text colour `color-mix(in srgb,var(--c) 50%,var(--ink))`; it was 75%. |
| 4 | Gear, Tune it, Coarser **+**, light only | Cream + on the gold `--kc` disc measures 2.8:1. | Light only: `#gear .gx-tune .gx-kb>button:last-child span{color:var(--esp2)}`. Dark mode is already fine; leave it. |
| 5 | Coffee profile, tile labels (`#vd .tb-sh small`: Variety, Process) | At 75% cream, 2.7–3.5:1. | Full `--crm`, weight 700. This brings Variety on the mustard tile to 3.6:1; for full AA, a soft dark scrim behind `.tb-sh` would be needed. Partial fix, so Main code should decide. |
| 6 | Log a brew / Edit brew, dials | The unset values ("15 g", "240 g") are at 45% cream, 2.6–2.8:1. These values do get saved. The selected dial's label is `--honey` on the selected tile, 2.3:1 in light winter. | Unset `.tk-d.empty .tk-dv b` to 80% (still dimmer than set values; the dashed ring still marks unset). `.tk-dv small` to 78%. Selected `.tk-d.on .tk-dl` to `--crm`; the ring already shows which dial is selected. |
| 7 | History, variety card family label `.card .fam`, light | 3.57:1. | `color-mix(in srgb,var(--muted) 70%,var(--ink))`. Don't touch `.in .when`, which sits on a coloured pill. |
| 8 | Settings, "Delete your account", dark | `#A8432F` on the dark surface measures 3.16:1. | Dark only: `.setlink.danger .mt b{color:#E58A73}`. |

**Minor (optional):** Recipes shelf: the title button `.rsh-open` is 23 px tall, just under the 24 px minimum. Add `padding:4px 0`, with a matching negative margin so the layout doesn't move.

## Checked and fine: false alarms
- **Tap targets:** the Variety `.vopen` buttons (the whole card is tappable through `[data-v]`); the Coffees `.vh` buttons (visually hidden keyboard handles); `#v-about` (its `::after` enlarges the hit area); the Log a brew taste segment (hidden behind the 2D pad).
- **Clipped text:** the brew hint links and the sweet-spot plan values. Nothing is cut at 320; the flags come from the line box.
- **Contrast:** the Gear dial "0" (sits on the dark dial); the brew Agitation "Normal" (selected pill); the Variety emoji badge; the Add coffee roast segment (0 px label); the stepper pill `.ls-v` (painted by `-webkit-text-fill-color`).
- **Other:** the Variety plant images are SVG, not stretched. The passport MRZ monospace font is deliberate. The map's coloured buttons are country colours. The title-case flags are proper names. No sideways overflow on any screen.
