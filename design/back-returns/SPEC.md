# Back returns to where you were, everywhere

Design only. Checked against working-branch commit `7c7b54e`.

## What happens today
Some taps carry you far down **the same page** to a detail without adding a history entry, so a back swipe leaves the page altogether. The owner's recording: Origins map → Cameroon → back lands on Explore home.

Each case below was tested by scrolling to the item, tapping it, calling `history.back()`, and checking the page and scroll position:

| Where | Tap | Moves | Back today | With the fix |
|---|---|---|---|---|
| Origins map | a country card (`#olist [data-o]`, `app.js:3917`) | up to `#info` | leaves to Explore | the list, card in place |
| Origins map | a country in In season (`#mapseason [data-o]`, `:3918`), a chip on the country card (`#info [data-o]`, `:3961`) | same | leaves | same |
| Recipes | a home pill / brewer / collection / cup (`#rhome`, `showRecipeList` `:2643`) | ~1,000 px down to the list | leaves to Explore | the home, same spot |
| Processes | a family pill (`#pm-leg [data-pf]`, `:3145`) | ~2,100 px | leaves | the map, same spot |
| Flow | a phase in the legend (`#flowlegend [data-fph]`, `:6371`) | ~1,400 px | leaves | the legend |
| History | a note marker on the tree (`#tree .tmark`, `:4047`) | ~800 px | leaves | the tree |
| Gear | a grinder on Your kit (`[data-kitg]`, `:3400`) | to the dials | leaves | Your kit |
| Any page | "On this page" chips (`[data-jump]`, `:6735`) | to the section | leaves | where you tapped |
| Beans | Top 5 tile (`.t3tile[data-py]`, `beans.js:1915`), Passport rating (`.pp-rt`, `:1912`) | to the card | not found in the seed data, same pattern | same |

Already right, no change: sheets and the coffee page (`showDlg`, pushes a history entry), Beans views (`bvStep`), the Brew log coffee stack (`lstOpen`/`lstBack`), page tabs (`showTab`). The Friends brew is covered by #304.

## The fix: one shared "jump back"
1. **A helper** `jumpMark(el)`, called inside each handler above **right where it scrolls** (only when it actually scrolls):
   - If no jump is pending on this page, save `{tab, el, top: el.getBoundingClientRect().top, y: scrollY}` and `history.pushState({jump:1}, '', location.hash)`.
   - If a jump is already pending on this page (for example a chip tapped on the country card), save nothing: back still returns to the first place.
2. **Popstate**, next to `lstBack()` (`app.js:2448`): if a jump is pending and you're still on its page, scroll back and pulse what you tapped, then return.
   - Scroll to `el`'s current top minus the saved `top`. Restoring the old `scrollY` is not enough: opening a country makes `#info` above the list about 1,000 px taller, so the old `scrollY` lands on the country card. The prototype hit exactly this.
   - Fall back to `y` if `el` is gone.
   - Scroll with `behavior: smooth`, or `auto` under reduced motion.
   - Pulse the tapped card with a one-off accent ring, 900 ms, starting 250 ms in. Skip it under reduced motion.
3. **Changing tab** forgets the pending jump. Its entry stays under the new tab's, so back still returns to the right tab. If popstate lands on a `{jump:1}` entry with no jump pending and the page is unchanged, call `history.back()` once more so no back press is wasted.

Prototype: `back-mock.js` (capture-phase clicks on the selectors above, inject-only). In the app, call the helper inside the handlers so a tap that doesn't move the page adds no entry.

Image: `mapback-ba.jpg`. Before: back from China lands on Explore. After: back lands on the list with China where you tapped it.
