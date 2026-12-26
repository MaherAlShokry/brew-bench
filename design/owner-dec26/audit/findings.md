# Brew Bench design audit, build e6be3bb (Dec 26)

Matrix run with `aud6/audit4.cjs` (a copy of m/audit4.cjs that writes to aud6/aud4/): winter light and dark at 320, 360 and 412, plus all four seasons light and dark at 360. That is 12 runs, 30 screens and sheets each. Top-bar checks were run with `--cut-top:32px` (aud6/cut.cjs). Every finding below was shot twice by aud6/ev.cjs (RUN=1 and RUN=2 in aud6/ev/) and came out the same both times. Evidence crops are at deviceScaleFactor 1 in aud6/ (f01…f21).

I left out everything on the skip list: #452, #453, #454, #455, #471, #336 and the tab labels.

Common setup for the repro lines: `require('/tmp/claude-0/s/938819426333/scratchpad/m/q.cjs')(async p=>{ … },{th:'light'|'dark',w:360})`. Use `UI.season='…';applyUI()` to change season.

---

## High

### F01. New recipe sheet header ignores the status-bar inset
- **Screen:** New recipe and Edit recipe (the `re-pg` page sheet). Seen in every season, both themes, all widths.
- **What's wrong:** With `--cut-top:32px` set, the "New recipe" title and the × stay at 12/18 px. On a phone they would sit under the clock. Every other sheet moves down to 44 px (Log a brew, Edit brew, Coffee, Tips, Add a coffee).
- **Repro:** `document.documentElement.style.setProperty('--cut-top','32px'); openRecipeEditor(null)`. Then read the top of `#vd-x`: it is 12, and it should be 44.
- **Evidence:** f01-newrecipe-statusbar.png (red line = 32 px status bar; panels left to right: New recipe light, Log a brew light for comparison, New recipe dark).
- **Fix:** In template.html at about lines 18144 and 18147 (`dialog#vd#vd.re-pg .vd-head` / `.vd-head>.vd-close`), change `padding:14px…` to `calc(14px + var(--cut-top,0px))` and `top:12px!important` to `top:calc(12px + var(--cut-top,0px))!important`.

### F02. "Got it" tick almost invisible in dark theme
- **Screen:** Good to know sheet (Settings → Good to know). Seen in all four seasons in dark.
- **What's wrong:** The tick is cream on a pale accent disc, so contrast is only 1.36 to 1.63:1 (winter 1.40, spring 1.38, summer 1.36, autumn 1.63). Other primary buttons in dark use a dark glyph on the disc ("Save to my log", "Add to the gallery").
- **Repro:** `showTab('settings'); document.querySelector('#st-tips').click()` in dark.
- **Evidence:** f02-gotit-tick-dark.png (winter, spring, summer, autumn dark).
- **Fix:** In dark, give the `.btn > i.bbi` tick the same ink colour the other primary-button discs use (`var(--esp)`/ink), not cream.

## Medium

### F03. Winter season pill on Brew shows a dark icon on a dark disc (dark theme)
- **Screen:** Brew page, the season pill under "What are we brewing today?". Winter dark only.
- **What's wrong:** The winter glyph is a filled disc with the snowflake drawn in `--icl`. In dark both come out navy, so the pill shows a plain black dot. Light winter shows a white snowflake. Spring, summer and autumn have no disc and look fine.
- **Repro:** dark, `UI.season='winter';applyUI();showTab('dial')`. Look at `#dial .ssn-h`.
- **Evidence:** f03-winter-pill-dark.png (dark, then light).
- **Fix:** In dark, set `--icl` to the pill's background colour on `.ssn-h` (or drop the disc from the winter glyph so it matches the other three seasons).

### F04. Add menu mixes line and solid icons
- **Screen:** Beans → + menu. Both themes, all seasons.
- **What's wrong:** "Scan a bag", "Add an advent calendar" and "Add a roastery" use stroke-only icons. "Add a coffee" uses a solid bag. All four sit in one list.
- **Repro:** `showTab('beans'); document.querySelector('#b-fab-add').click()`.
- **Evidence:** f04-addmenu-mixed-icons.png (light, dark).
- **Fix:** Swap the three `.fab-mi` icons for the solid scan, gift and shop glyphs already used elsewhere (the Roastery tab icon, for example).

### F05. Recipe editor step icons are line icons
- **Screen:** New recipe / Edit recipe → 4 Steps, both the step rows and the add-step chips (Bloom, Pour, Swirl, Stir, Wait, Valve, Press, Finish). Both themes.
- **What's wrong:** Every step glyph is stroke-only. The recipe sheet's own step chart uses the solid Finish flag, and the house rule is solid icons.
- **Repro:** `openRecipeEditor(null)`, then `document.querySelector('dialog[open] .se-add').scrollIntoView()`.
- **Evidence:** f05-recipe-editor-line-icons.png (editor, then the recipe sheet's steps).
- **Fix:** Use filled versions of the step glyphs in `.se-dot` and `.se-chip` (the same set the timer and recipe sheet use).

### F06. More line icons among solid ones
- **Screens:**
  - Beans → Passport: the facts strip (globe "Regions", pin "Most from"), next to a solid flag.
  - Beans → Top 5: the "Honourable mentions" ribbon.
  - Settings → About: the external-link marks on "Privacy policy" and "Delete your account".
- **Seen in:** both themes.
- **What's wrong:** Outline glyphs next to solid neighbours.
- **Repro:** the Passport and Top 5 views via `.bviews` buttons; `showTab('settings')` then scroll to About.
- **Evidence:** f06-line-icons-passport-top5-settings.png.
- **Fix:** Use solid globe, pin and ribbon glyphs. Use a filled "open outside" glyph, or the plain chevron the other About rows use.

### F07. Rating badges change colour between pages
- **Screen:** Beans → Coffees list vs Brew log and Roastery tiles. All seasons.
- **What's wrong:** The coffee list shows the bean rating in a honey pill. The brew log and roastery tiles show the same badge in the season accent: blue in winter, green in spring. The same component looks different on two tabs a tap apart.
- **Repro:** `showTab('beans')`, Coffees view: scroll to the list. Brew log view: "This week" cards.
- **Evidence:** f07-rating-badge-colours.png (Coffees list, then Brew log, winter light).
- **Fix:** Pick one. Per the share-card rule ("honey rating badge"), point `.lg-rt`/`.bcc-rate` at the honey token everywhere, or point all three at the accent.

### F08. Sheet close buttons come in three styles
- **Screen:** Good to know and Coffee use a 40 px tinted glass disc with a cream × at x=337. Log a brew, Edit brew and New recipe use a 46/44 px white disc with an ink × at x=329.
- **Seen in:** light (all seasons). In dark the white ones turn dark but keep the larger size and the offset.
- **What's wrong:** The × moves 8 px and changes size and colour depending on which sheet is open.
- **Repro:** open Settings → Good to know, then Brew log → Log a brew. Read the `.vd-close` rect and background.
- **Evidence:** f08-close-buttons.png (Tips, Log a brew, Coffee).
- **Fix:** Give every sheet the shared glass-disc close (40 px, `top/right` from the one rule). Drop the `re-pg` and `lsh-head` white overrides.

## Minor

### F09. Explore hub icons lose the season colour in dark
- **Screen:** Explore → Origins map, Varieties, Techniques, Flavour wheel, History, World championships tiles.
- **What's wrong:** In light the icons follow the season (blue, green, orange, rust). In dark they are espresso brown in every season.
- **Repro:** dark, `showTab('explore')`, scroll to the tiles. Try any season.
- **Evidence:** f09-explore-hub-icons-dark.png (winter light, winter dark).
- **Fix:** Use the accent token for the hub-tile icon colour in the dark rule as well.

### F10. Gear "Edit" button shows a plus and is short
- **Screen:** Settings → Gear and dials, "Your kit" card. Both themes.
- **What's wrong:** The Edit button carries a + icon, which reads as "add". It is 38 px tall, under the 44 px target.
- **Repro:** `showTab('gear')`.
- **Evidence:** f10-gear-edit-plus.png.
- **Fix:** Use the pencil glyph, and make the button 44 px tall (or a `--chip-h` chip).

### F11. Gear dial Finer and Coarser buttons don't match
- **Screen:** Gear and dials → Grind dial.
- **What's wrong:** Finer (−) is a navy disc and Coarser (+) is an accent disc, side by side for opposite moves of the same control. Steppers elsewhere (Brew's Days since roast, the ratio calculator, the New recipe −/+) use one colour for both.
- **Repro:** `showTab('gear')`, scroll to "Finer".
- **Evidence:** f11-gear-dial-buttons.png.
- **Fix:** Give both the same disc (the shared stepper rule).

### F12. Recipe editor step row: the time pill is taller than the text field
- **Screen:** New recipe → Steps rows.
- **What's wrong:** The time box (`.se-t`) is 46 px and the step text field next to it is 38 px, so the row looks ragged.
- **Repro:** `openRecipeEditor(null)`, Steps.
- **Evidence:** f12-step-row-heights.png.
- **Fix:** Give both the same height (46 px) in the `.se-row` rule.

### F13. Brew log: two different buttons with near-identical people icons
- **Screen:** Beans → Brew log. "Shared log" (next to Log a brew) and "Friends" (next to History) sit in two rows one above the other.
- **What's wrong:** Both use a two-people glyph, so there is no visual hint which is which.
- **Repro:** the Brew log view via `.bviews`.
- **Evidence:** f13-brewlog-people-icons.png.
- **Fix:** Give "Shared log" a shared-book or link glyph and keep the people glyph for Friends.

### F14. Coffee words initials are faint on honey discs
- **Screen:** Explore → Coffee words, the Harvest and processing group (honey discs) and the plant group (green discs).
- **What's wrong:** The cream letter on the honey disc is 2.4:1 and on the green disc 3.4:1.
- **Repro:** `showTab('words')`, scroll to "Alchemy".
- **Evidence:** f14-words-initials-contrast.png.
- **Fix:** Use the espresso ink for the letter on the honey disc (as the honey rating badge does), or darken the disc.

### F15. Championships page title is in Title Case and doesn't match its tile
- **Screen:** Explore → World championships.
- **What's wrong:** The page H1 reads "Coffee World Championships" in Title Case. The Explore tile says "World championships". The official event name is "World Coffee Championships", so the H1 is neither the house sentence case nor the real name.
- **Repro:** `showTab('champs')`.
- **Evidence:** f15-champs-title-case.png.
- **Fix:** Title the page "World championships" to match the tile.

### F16. Trophy names wrap to five lines at 320 px
- **Screen:** Beans → Coffees → This season → This season's trophies. Seen at 320; at 360 it is 3 lines.
- **What's wrong:** "Final watch: World AeroPress Championship 2026" wraps to 5 short lines because the right column (0/1, days left) takes a fixed width.
- **Repro:** w:320, the Coffees view, scroll to "This season".
- **Evidence:** f16-trophies-320-wrap.png.
- **Fix:** At 320 px, move the "x days left" tag under the title (row wrap), or clamp the title at 2 lines and shrink the font before wrapping.

## Taste / polish

### F17. Variety sub-lines break after the dot (taste)
- **Screen:** Explore → Varieties cards, for example Typica.
- **What's wrong:** The line ends "Java ·" and "1690s onward" drops to the next line, leaving a trailing dot. The gap around the dot is also uneven ("Jamaica ·  1728").
- **Repro:** `showTab('variety')`, scroll to Typica.
- **Evidence:** f17-variety-trailing-dot.png.
- **Fix:** Put the parts in nowrap spans and draw the dot as their separator, so a break drops the dot with it.

### F18. Lone last words in titles (taste)
- **Screens:** Recipe sheet at 320 ("Single continuous / pour"); Settings → Reminders tile ("Coffee fact of the / day", at 360 and 320).
- **Repro:** w:320, `showTab('recipes')`, tap the first recipe card. `showTab('settings')`, scroll to Reminders.
- **Evidence:** f18-orphan-words.png.
- **Fix:** Add `text-wrap:balance` to sheet titles and tile titles.

### F19. Passport facts: a decorative bubble sits behind "4/5" (taste)
- **Screen:** Beans → Passport facts strip. Seen at 320, 360 and 412.
- **What's wrong:** A faint background circle overlaps the "4/5 Regions" figure and looks like a smudge.
- **Repro:** the Passport view, scroll to "Most from".
- **Evidence:** f19-passport-bubble-behind-number.png.
- **Fix:** Keep the background bubbles out of the facts strip (clip them, or put the strip on z-index above them with a solid fill).

### F20. "4 processes" button carries a subtitle (taste)
- **Screen:** Explore → From seed to cup → Processing step.
- **What's wrong:** The button shows "Open to see them" under the label. The house rule is no subtitles on buttons unless they carry real information, and the chevron already says it opens.
- **Repro:** `showTab('flow')`.
- **Evidence:** f20-flow-button-subtitle.png.
- **Fix:** Drop the subtitle line.

### F21. "Winter warmers" collection title has loose wrapping next to its icon (taste)
- **Screen:** Recipes → Collections, first card. Seen at 320, 360 and 412.
- **What's wrong:** The snowflake sits inline and the title wraps with a big line gap ("Winter" / "warmers"). The other collection cards have no icon, so this one looks out of step.
- **Repro:** `showTab('recipes')`, Collections.
- **Evidence:** f21-collection-title-indent.png.
- **Fix:** Put the icon on its own line above the title (like the card's other text), or drop it to match the other cards.

---

## Checked and dropped
- **Beans hero season pill showed "Winter" on a summer card.** This only happens when the season is changed with `applyUI()` from script. Tapping Summer in Settings updates it correctly, so it is not a user bug.
- **Blank cards and blank lower sections in full-page shots** (Recipes groups, Coffees list in dark, 412 recipes). These come from lazy rendering in screenshots. Scrolling there in the viewport draws them.
- **Automatic gradient hits:**
  - timer/taste-pad crosshair: drawn with solid-colour linear-gradients, not a visible gradient;
  - Explore `.hubgrid::before`: it has `display:none`;
  - passport dot pattern and barcode: patterns, not gradients.
- **Automatic contrast hits** ("Normal", "0 as set", "Light", 🌺): these are mismeasured backgrounds or hidden text. Borderline but real: the "g" unit on Log a brew's coffee stepper (4.37:1) and "Malaysia" on the selected champion row in dark (4.43:1). Both are below the bar to file.
- **Title Case hits** (CAFEC, names, "Fair Trade", "World Brewers Cup"): proper nouns.
- **Line-icon hits** on chevrons, ×, + and progress rings: these are glyph strokes, not icons.
- **Add a coffee Origin card's coloured bottom edge:** intentional region colour (`--rc`).
