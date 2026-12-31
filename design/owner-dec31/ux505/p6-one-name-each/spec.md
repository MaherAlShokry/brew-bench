# One place, five names: Beans, shelf, gallery, cabinet, journal

**Problem.** Your coffees live under the **Beans** tab, but the app calls the same place *your shelf* ("Back on the
shelf", "On the shelf"), *your gallery* ("Pick from your bean gallery", "Add to the gallery", "Add to the bean gallery",
"From my bean gallery" on share cards), *your cabinet* ("From your cabinet" on Explore, "Finished: it's in the cabinet now")
and *journal*. A new user can't tell these are one list. The recipe-less brew has two names too: the tile says
**Brew freely**, the list says **No recipe: dial in freely**. The Brew page is also "the dial-in" ("Brew in the dial-in").

**Flow change.** Words only, no layout change. One name each:
| Thing | Name |
|---|---|
| Your list of coffees (the tab) | **Beans** / "your coffees" in a sentence |
| Coffees you're drinking | **Drinking now** (as the Beans filter already says) |
| Coffees you've finished | **Finished** |
| A brew with no recipe | **No recipe** (tile and list) |
| The first tab | **Brew page** |

**Words (today → proposed).**
- "Pick from your bean gallery" → "Pick from your coffees"
- "Add to the gallery" / "Add to the bean gallery" → "Add to Beans"
- "From your cabinet" (Explore) → "From your coffees"; "From my bean gallery" (share card) → "From my coffees"
- "Finished: it's in the cabinet now" → "Moved to Finished" (with Undo, see the new-bag problem)
- "Back on the shelf" → "Drinking again"
- "Brew freely" / "No recipe: dial in freely" → "No recipe"
- "Brew in the dial-in" / "Brew it in the dial-in" (aria) → "Brew on the Brew page" / "Brew it on the Brew page"
- "Share your coffee gallery" → "Share your coffees"
Settings text about sharing "your shelf" (friends) should follow: "your coffees".

**Sizes / colours.** None changed. Checked that no new word wraps at 320 px ("Drinking again" fits on one line;
"Back to Drinking now" did not, so it was dropped).

**Taps.** Unchanged; the gain is recognition.

**Files.** `today.png` (four places), `after.png` (same four, today vs proposed, light and dark), `matrix.png` (recipe
list), `mock-1.css` (none), `mock-1.js` (text swaps).

Checked: light/dark, 4 seasons, 320/360/412
