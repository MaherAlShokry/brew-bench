# Beans: the same numbers twice, in two different strips

**Today.** Every Beans tab opens under the hero with its strip of three numbers (6 roasteries · 4.1 average · 32 in 2026, solid
dividers). Roastery then shows a second strip a few rows down: 6 Roasteries · 12 Origins · 4.1 Average, in a different part
(`.ro-tix`: white card, dashed dividers with notches, capitalised captions). All three are already on screen (12 origins is the
hero's second line). Top 5 has the same second strip for its five coffees (4 origins · 4 roasteries · 4.9 average), so the page
shows two look-alike number rows that mean different things. Two parts for one job, and a strip that adds height and no news.

**Proposed.**
1. **Roastery:** remove `.rv-tix`. The favourite roastery card is followed by the roastery grid, 12 px apart (the grid's own gap).
2. **Top 5:** remove `.t5-tix`; its numbers become one line under the "Top 5 of 2026" heading, inside `.crown-h`:
   "4 origins · 4 roasteries · 4.9 average", `--fs-xs`, weight 600, `--muted`, 2 px under the heading, left edge on the heading.
   The share and edit buttons keep their place, top-aligned with the heading (`align-items:flex-start`).
3. The hero strip stays the only number strip on Beans. If a tab ever needs its own numbers, they go on the hero's strip, not a
   second one: `.ro-tix` is then unused and can go (check Passport and the roastery page don't use it before deleting).
4. Captions: sentence case lower-case ("roasteries"), as on the hero.

**Sizes:** no new sizes. Sub-line `--fs-xs` (.78rem) / 600 / line-height 1.3.

**What it fixes:** one number strip per page; Roastery's grid starts 90 px higher; Top 5 loses a full-width card between the
podium list and Honourable mentions.

Files: after.png / today.png (Roastery), after-top5.png / today-top5.png, after-house*.png (house look), matrix.png (Roastery).

Checked: light/dark, 4 seasons, 320/360/412.
