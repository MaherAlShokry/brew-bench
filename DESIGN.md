# Brew Bench design language

The pieces every redesigned page reuses. Brew and Recipes are the reference pages; match them before inventing anything new.

## Marks (icons)
One set, drawn as 24×24 line icons (stroke `currentColor`, ~1.9 wide, round caps and joins), in the accent ink:

| Meaning | Path |
|---|---|
| Coffee (dose) | `M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16` |
| Water | `M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z` |
| Ratio (balance scale) | `M12 5v14 M8.5 19h7 M5 8h14 M5 8l-2.5 5.5h5z M19 8l-2.5 5.5h5z` |
| Heat | `M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z M12 17v-5` |
| Grind | `M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 12l3.5-3.5` |
| Time | `M12 6v6l4 2 M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z` |
| Level | `M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 13.5l3.2-4.2 M7.2 13.5h1.3 M15.5 13.5h1.3 M12 7v1.2` |

Brewers are drawn as themselves with `brewArt(id)` (64×64, two tones), never a generic type icon.

## Elements
- **Ring tile**: the mark inside a ring that fills to where the number sits in its usual range, the number under it, its name under that. Used on the Brew page recipe, the recipe page and (small) on recipe cards.
- **Pills**: what is picked or open is the dark pill (ink background, paper text) with its mark in an accent circle — the open tab, a picked brewer, Log this brew, Brew again, Start brewing, a recipe card's play pill. Others are surface pills.
- **Round buttons**: 44–46 px circles for tools (search, share, bookmark, close); glass circles over dark heroes.
- **Cards**: rounded 26–30 px, flat colour (no gradients), an inset tinted tile for art, everything on one 14–16 px edge.
- **Honours**: a place in the year's top five sits in a laurel (gold, silver, bronze, else the accent); a rating sits over a row of five beans filled to the score. Both share one flat card, split by a hairline.
- **Podium**: the year's top three on their plates standing on gold, silver and bronze steps (the winner crowned, highest, in the middle, under a faint beam), names on the steps; fourth and fifth beneath in laurels.
- **Forms** (Add a coffee): the coffee page's band with the cup on its plate (tap for a photo), the name large beneath; the details as tiles two to a row (roast as three beans in their colours, the rating's score over its beans, the origin the full width in its region's colour with its flag and scene, the dates as calendar pages, the bag's grams with a slider, the shelf switch); flavour families as a wheel of petals; the dock's cream pill to save.
- **Hero**: dark top with the subject on a big round plate breaking out of it (recipe page).
- **Timelines**: a line with a ring per step, the first step a dark card, the finish an accent card with a check.
- **Charts**: line charts in the accent, ringed dots, values on the dots, times on the axis.
- **Bars**: top bar with the profile pill on main pages, Back + picture inside pages; floating tab bar on a frosted tray.

## Rules
- Flat colour only; fades only to hide scroll edges or shade text over photos.
- No section descriptions; names wrap, never cut (no ellipsis, no clamps).
- Seasons: the season's scene appears inside feature tiles and cards, never crossing the content (use a clearing or keep it behind art).
- Spring is green. Check light, dark and all four seasons at 320/360/412 px with long names before calling a page done.
