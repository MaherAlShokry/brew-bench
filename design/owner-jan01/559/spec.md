# #559 Family tree: a first view that is mostly names

Mock: `mock-1.js` replaces `drawTree()` (only the layout block and the generation-pill `left` change; diff it against
`orig-drawTree.js`). `mock-1.css` is empty: no style changes. Shots: `shot.cjs` (+ `sheet.py`); `tmp/pan-*.png` pans the whole tree.

## Why it's tall
The tree is as tall as its fullest generation: 5 Selections (17 varieties) x 36 px rows = 576 px, so the card is 710 px,
and the 4 wild species sit in a 145 px band in the middle of it.

## What changes
1. **Zig-zag the two fullest generations.** 4 Heirlooms and lines (12) and 5 Selections (17) alternate, in data order,
   between two sub-columns, 20 px apart (half a 36 px row). Within a sub-column pills stay 40 px apart (10 px gap), and
   a branch into or out of the other sub-column runs through that gap with 5 px to spare. Pills keep their 30 px height,
   text, colours and the bracket forks.
   - Second sub-column offset = widest pill in the first + 18 px (+46 px where that pill has a note marker, so marker 1
     by Pink Bourbon and 3 by SL34 sit clear). Measured: Heirlooms +176 px, Selections +174 px.
   - Later columns and their generation pills move right by those offsets: the tree goes from 1,784 to 2,134 px wide.
     It still only moves sideways.
2. **Tallest column now:** Selections 16 x 20 = 320 px (was 576); Heirlooms 220, Modern hybrids 216 at 36 px rows.
   The card goes from **710 to 454 px**.
3. **Wild species spread round the trunk.** They sit evenly over the middle 3/4 of the height, one every tall/4
   (80 px): C. eugenioides, C. canephora, Liberica, C. stenophylla. Coffea arabica sits halfway between the two that
   feed it (eugenioides and canephora), so both forks stay short and level.
4. Nothing else moves: the first view still opens at column 1 (#422.6), other columns keep the 36 px rows, the pills'
   header row, legend and notes are unchanged.

## Measured (first view, share of the card's height between the top of the first name and the bottom of the last)
| 360, winter | card | share with names | empty above (incl. 52 px header) | empty below |
|---|---|---|---|---|
| today | 710 px | 25% | 271 px | 264 px |
| proposed | 454 px | 59% | 114 px | 70 px |
Same in light and dark, every season, and at 320 and 412 (the layout doesn't depend on width). The issue's 23% counted only
label text; this counts whole pills, including the trunk's.

## Cut names
None in the tree when you pan it (checked each step at 360, light and dark). The one pill at the card's edge is
Coffea arabica in the first view, the same as today: at 320 only its disc shows; at 360 and 412 it's cut after "Co" /
"Coffea ar", the cue to pan that #471 kept. Fitting it whole would need about 465 px. If the owner wants it gone,
that's a separate call (for example a two-line trunk label); not mocked.

Tests to re-run: `dec31.cjs` (the tree only moves sideways), anything that reads tree positions or `toTrunk`.

Checked: light/dark, 4 seasons, 320/360/412
