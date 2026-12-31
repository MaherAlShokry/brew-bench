# Changing the brewer drops your recipe without a word, and Recipes doesn't follow

**Problem.** With *Tetsu Kasuya 4:6* picked on a V60, switching the brewer tile to **AeroPress** silently resets the
Recipe tile to "Brew freely" (the picker calls it "No recipe: dial in freely"). Start disappears from the band, and
nothing says why. The grind does follow the new brewer, so the page looks set up. On the Recipes tab the list stays on
*All*, V60 champions first.

**Flow change.**
- When the new brewer can't make the picked recipe, pick that brewer's first recipe (the same rule *Brew it* on a
  coffee page already uses: `techList(brewer)[0]`) and say so in a toast with **Undo**:
  "Switched to an AeroPress recipe" · Undo (back to the old brewer and recipe).
- If the brewer can make the recipe, nothing changes and no toast shows.
- Opening Recipes next opens on that brewer's chip (`b:aeropress`), so its recipes come first.
  (In the shots this is shown by tapping the chip; the change is to preselect it.)

**Words.** Toast: "Switched to an AeroPress recipe" (brewer name filled in). Undo. Toast icon: the tick (`ok`), not the
trash icon `toastAct` shows for Undo today.

**Sizes / colours.** Existing toast; no new styles. At 320 px the toast takes two lines and still clears the tiles.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Change brewer and be ready to Start | 4 (Brewer tile, AeroPress, Recipe tile, recipe) | 2 (Brewer tile, AeroPress) |
| Find recipes for the new brewer | Recipes, then the brewer chip = 2 | Recipes = 1 |

**Files.** `today.png` (before, after switching, Recipes), `after.png` (toast and picked recipe), `after-recipes.png`,
`matrix.png`, `mock-1.css`, `mock-1.js`.

Checked: light/dark, 4 seasons, 320/360/412
