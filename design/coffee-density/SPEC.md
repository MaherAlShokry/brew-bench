# Detail views feel zoomed in: match the pages' 10 px margins and density

Design only. Checked against working-branch commit `7c7b54e`. The owner asked for the whole app to be checked, and whether the profile has the same issue.

## Audit
For every page and every detail view, I measured where the wide cards start from the screen edge (360 px phone):

| | Card margin |
|---|---|
| Pages: Brew, Scan, Beans, Brew log, Explore, Settings, Recipes, Gear, Origins map, Varieties, Processes, Flow, Words, Flavour wheel, History, Championships, Techniques, Guide | **10 px** (all) |
| Detail views in `#vd`: coffee, roastery, origin, variety, recipe, trophies | **20 px** |
| Profile (`openMe`, also in `#vd`) | **20 px** on its tab strip (`.me-body` padding) |

Text sizes are the same everywhere (most body text is about 13 px), so it isn't real zoom. The detail views have double the side margin, so every card is about 20 px narrower. Together with the big blocks below, they read as "zoomed in, square-ish". Images: `zoom-check.jpg` (Beans vs coffee page) and `views-ba.jpg` (all seven views, before/after).

## Fix
1. **Margins: one change covers every `#vd` view.**
   - `#vd .vd-body{padding:0 10px 20px}` (was `0 20px 20px`).
   - `#vd .me-body{padding:6px 10px 22px}` (was `6px 20px 22px`).
   - `#vd .bd-hero.full{padding:44px 10px 0}`.
   - `#vd .bd-cap{padding-inline:10px}`, so the coffee name keeps its inset.
2. **Headings and prose keep the pages' text inset.** Pages put cards at 10 px but headings around 20 px. Do the same here: `#vd :is(.vd-body,.me-body)>:is(h2,h3,h4,p){padding-inline:10px}`.
   - Main code: plain text inside a wrapper with no card behind it (for example the variety story) also needs the extra 10 px. The mock doesn't catch that one.
3. **Coffee page density.** Everything stays; it's just smaller:
   - Hero band 214 → 178 px, cup plate 172 → 140 px.
   - Coffee name 25.8 → 22.4 px (1.4rem), rating 29.6 → 25.6 px.
   - Off roast / Left numbers 24 → 20 px, ring icons 46 → 38 px.
   - "The bag" 100% 48 → 35 px.
   - Info tile discs 36 → 32 px.
   - Card padding 16–18 → 14 px, corners 26–28 → 22–24 px, gaps 12 → 10 px.
   - Result: the bag card now shows on the first screen, and at 320 px the "Opened Oct 12 / Light roast assumed" chips no longer wrap.

Exact CSS: `cd-mock.css` (the long selector prefix is only for the mock).

## Checked
- Coffee page: dark and light, at 320/360/412 px, in all four seasons (`cd-matrix.jpg`, `cd-ba.jpg`).
- Profile, roastery, origin, variety, recipe and trophies: dark 360 (`views-ba.jpg`).
- Full-bleed heroes (coffee, roastery, origin, recipe) still run edge to edge.
