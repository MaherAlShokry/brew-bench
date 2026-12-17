# Create a recipe: match the Brew page

Owner request (17 Dec): "Create a recipe needs a fix and a better design. The foundation is nice but it needs to look neater and to match the brew section."

Mocked on 8151d98: `mock.css` plus `mock.js` (the markup changes) on top of `openRecipeEditor` (src/app.js:2985). Checked in light winter 360, dark winter 360, light summer 412, dark autumn 320, light spring 320 and dark Roastery 360, with no page errors.

## What's wrong now
1. **The header is doubled and tall.** The "New recipe" pill and "Create a recipe" say the same thing. The sticky header takes about 110 px, and the step rows slide under it.
2. **The section look doesn't match Brew.** Here: blue number discs, with the heading inside a bordered card. On the Brew page ("1 Your setup", "2 Tune it"): a dark disc (`--pop`), with the heading on the page and the content in a white box below it.
3. **The Brewer field is bare text with a chevron,** while Name is a filled field.
4. **The coffee, water and temp tiles** show the number in a white capsule, with − and + joined in one bar. The Brew page's Tune it tiles use a small label, a big bold number and two separate rounded buttons.
5. **Grind** has a bare slider with "Brewer baseline" squeezed between Finer and Coarser. The Brew page's Days since roast row puts the label and value on top, with round − and + at the ends of the slider.
6. **The add-step chips run off the card** ("W…"). Valve, Press and Finish are hidden, and nothing shows that the row scrolls.
7. **"Why it works" has no fill,** while Tip and Credit do.
8. **Save** is a light blue bar with dark text, unlike the Brew page's dark pill with an icon disc ("Log this brew").

## The design
1. **Header:** one title, "New recipe" (when editing, the recipe's name, keeping the "Edit recipe" pill). 1.6rem Bricolage 800. Padding 14px 16px 10px. Close is a 44 px round button in `--surface`, like the Brew page's top buttons.
2. **Sections:** the heading sits on the page, 1.3rem/800, with a 28 px disc in `var(--pop,var(--esp))` and digit `var(--pop-ink,var(--crm))`, the same as `#dial .dsec h3 .dsn`. Below it, the content goes in a white box (`--surface`, 24 px corners, 14 px padding). 22 px between sections.
   - Markup: wrap each `.re-card`'s body (everything after `h3.re-h`) in `<div class="re-box">`, except "Coffee and water" (see 4).
3. **Fields:** Name, Brewer, Why it works, Tip and Credit share one shape: `--surface2` fill, no border, 16 px corners, 50 px tall (the text area is 84 px), 600 1rem text. The select gets a drawn chevron on the right. Labels are 700 .86rem in ink, with "optional" right-aligned in muted.
4. **Coffee and water:** three white tiles straight on the page, like Tune it (no white box). Each has a muted label, then a big number (Bricolage 800 1.55rem, left-aligned, no capsule) with its unit right beside it (`field-sizing:content` replaces the ch-width JS). Below, two separate 36 px buttons with 12 px corners in `--surface2`, 6 px apart. "Ratio 1:16.7" sits under the tiles.
5. **Grind:** a top row with "Grind setting" on the left and the current value on the right ("Brewer baseline" or "1.5 steps finer"). Then the slider, with round `.rng-b` buttons (the Brew page's) at each end: − is finer and + is coarser, ±0.5 per press. Then the small Finer and Coarser labels, then the grinder chips (`--surface2` pills, ink text).
   - Markup: add the top row and the two `.rng-b` buttons around `#re-off`. Hide `#re-offl` in `.rangeends`, since its text moves to the top row.
6. **Steps:** `.se-add{flex-wrap:wrap;overflow:visible}`, so all eight chips show on two rows (Bloom, Pour, Swirl, Stir / Wait, Valve, Press, Finish). The graph and step rows stay as they are.
7. **Save:** full width, 58 px, a pill in `var(--pop,var(--esp))` with text in `var(--pop-ink,var(--crm))`, 800 1.05rem, and a 34 px accent disc holding the bookmark icon, the same as "Log this brew". In dark mode `--pop` is light, so the button is light, as on the Brew page.

Motion: no new motion. Reduced motion: no change.

## Images
- `ba-lightwinter360.jpg`, `ba-darkwinter360.jpg`: before above, after below, at three scroll positions.
- `matrix-top/middle/bottom.jpg`: after, in six looks and widths.
- `brew-reference.jpg`: the Brew page this matches.
