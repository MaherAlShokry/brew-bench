# Already tried: don't do these again

Read this before starting on a complaint, a new animation or a redesign. If your idea is here, it's not a new idea, even under
another name. Add a line whenever something didn't work, or the owner had it removed: what it was, and why it went.

## Animations taken out

36 were removed between Nov 14 and Dec 23. They were five ideas with 36 names, which is why each "new" one looked like the last:

| Idea | Names it went by |
|---|---|
| Fade in or out | zoom-fade, pmfly, imgin, page-back, vt-show, vt-fade, vt-push-old, vt-pop-new |
| Rise a little | bdpane, bin, sec-rise, tab-in-l, tab-in-r, bf-scene-in, bb-push |
| Slide sideways | bvin, bb-tab, adv-fwd, adv-bwd, sec-in-l/r, vt-in-l/r, vt-out-l/r, vt-t-in-l/r, vt-t-out-l/r |
| Zoom a little | bdzoom, sec-surface, vt-surface, vt-sink, vt-rise, vt-drop |
| Drop from above | bb-pop |

**Shaking things as a page opens** (Dec 24, out the same day). A dripper tipped, bags fanned, a branch swayed, a sign or medal swung,
a dial, plate or coin turned: `g-tip`, `g-fan`, `g-sway`, `g-swing`, `g-turn`, `g-roll`, `g-stir`, `g-page`. The owner: "Remove the shaking
animation, I did not like it. I wanted a better transition animation and not the shaking of elemnts". When they ask for animation between
pages they mean the change of page itself, never something on the page that moves by itself. The bottom bar's icons (the "jelly") were
the same mistake.

Also gone: the block wave (`czWave`, a page's blocks moving in one by one), the page dimmed while the next one got ready
(`navWait`), the whole page rising after a hold at 1%.

**The pour** (Dec 24 to 31: the new page ran down over the old one behind a front of coffee). The owner asked for the old app's slides instead,
so whole pages slide sideways again. That's their own request, not one of the "new" animations above: `slide()`, `bb-page`, `bvSlide()`.

101 of the 158 animations in the app on Dec 23 are still one of those five. They stay (small things, already approved), but a
request for a **new** animation is never answered with a sixth-name version of them. `tests/e2e/oldmotion.cjs` checks what
an animation does and fails on it. Start from what the thing is: coffee pours, fills, drips, blooms, steams and settles; a stamp
is pressed; a ring or a line is drawn; a bag opens; a dial turns; a page of a book turns.

## Speed work that led nowhere

| Tried | Why it didn't help |
|---|---|
| Making the app's own code faster, round after round (Dec 10-23) | The time was in drawing, not in code. The owner felt no change. |
| Hiding the wait: a dimmed page, a fade, a hold before moving | Each made the wait longer (599 ms lost a tab change with them, 87 without). |
| Shorter or gentler page animations | A whole page moving is the cost, not its length. (Dec 31: true only while the app draws during it. Held until drawn and on a layer it keeps, a slide needs no drawing.) |
| Removing shadows, masks and blurs from cards | Measured on Android's web view and with a drawn-by-chip browser: hardly any difference. |
| Thinning the map's outlines | Still froze 0.6 s. A picture of the map doesn't. |
| Holding a strip's later cards with `display:none` | 317 vs 300 ms: nothing gained. |
| Light/dark: recolouring only the screen in the tap's frame and the rest of the page after it | Setting blocks aside and bringing them back cost more than it saved (110 → 260 ms of styling). Tried again without the containment toll: no gain either (204/182 → 215/205). |
| Drawing a page ahead over the whole screen, marked `inert` | Marking it restyled every part of it twice, as the next tap came. |
| Drawing it ahead under your page (`z-index:-1`) | The chip then draws your page again too. |
| Drawing a page ahead with one pixel of it showing | Fewer programs left to build, so it looked as good; but the chip never put the page together, and the map froze 1 s again (0.35 s drawn whole). Count time, not programs. |
| Getting the hidden sheets ready on every opening | The first one opens 15-35 ms sooner at 4x, but each took 130-240 ms at once, often right under a tap. |
| Drawing all 45 screens ahead on every opening | Half a minute of background work; nine of them leave the taps no more to do (110 programs against 113). |
| Keeping the map's drawing alive, unseen, while you're on Explore | Slower to open (316 → 700-780 ms): the chip has both pages to put together. |
| Starting a page's small move three frames after the page, so the tap's own frame stays free | More frozen time here (1,878 → 2,393 ms over 15 taps), and no better on Android (tabs: 441 ms lost, 381 with the page's first frame). |
| Letting a sliding page drop its layer as it lands (the timer, a tab) | The phone draws all of it again: 50 ms after the timer landed. It keeps the layer (`will-change:opacity`). |
| Dimming the page underneath as another slides over it (its `opacity`, then a veil of paper over it) | A see-through page is drawn in two passes, a third of every frame; the veil is one more full screen (lost: Gear 119 → 84 ms, Varieties 165-247 → 114-142). On a cream page nobody saw the difference. |
| Starting a slide at once, without waiting for the new page to be drawn (as the old app did) | The same time lost, but in the middle of the move instead of before it; on a phone the page then comes in with parts missing. |
| Hiding parts of a page to find what makes its slide slow (Varieties: pictures, strips, layers, foot) | 80-110 ms whichever part went: it's one full page to draw, not one culprit. |
| A custom property on a sliding page, for the width of its margin | Inherited, so all 2,351 elements in it were restyled as it landed (33 ms). A fixed-width `::before` does it for nothing. |
| A page transition with the new page's own colour covering the rest (the pour, first version) | Cheap, but the screen is blank for 80 ms: a flash on a cream page. The page you leave has to stay on show. |
| `#pg-paper` shown at full strength while a page opened inside a section waits to be drawn (Dec 31) | The same flash again: it covered the page you were leaving, 33 ms on a fast phone, 100-300 ms on a slow one, on every opening. It waits at `opacity:.01`, like the page it carries. Look for an empty frame, not only for a pause (`qa-xslide2` does both). |
| The page you leave kept on show with a style rule for its blocks (`.going>*`) | The rule restyled all 1,000-2,800 elements in it, twice a tap: 2-3 times the work of a tab. Move the blocks you can see from code instead (95-215 elements). An inherited property on it (`pointer-events`, a custom property) does the same. |
| The browser's own page transitions (`startViewTransition`) for tabs | The change happens a frame or two later, and too much of the app expects a page to be there as soon as it's asked for. |
| Moving one drawing a page, not two to five | The same on Android (tabs: 367 against 381 ms): the cost is the frames, not what's in them. |
| A half-size map picture; no flags; no shadows on the map | 345 ms → 333-352, 345, 304. What's left is drawing a full page. |
| Android 12's freeze on opening (#476): stopping the opening scene's safety exit, or splitting the scene's own first frame | The scene isn't the cause: the same stall without it. |
| Hiding the whole page under the opening scene and showing it in one step | The same burst, only later. |
| Letting the parts join one frame apart | The old web view draws a few frames ahead, so they landed together in half the rounds (0.5-2.6 s). They join eight frames apart now. |
| Counting those steps from the first frame on the screen; making the scene a hair see-through; no scene at all | No better than counting from the start (0.9-1.5 s against 0.9-1.7). |
| Casting the bottom bar's shadow from a plain rectangle | Worse: 30 programs to build instead of 26. |
| Letting go of a coffee's held-back sections after the slide instead of during it | Worse: while they're held, the browser lays them out again on every frame (21 of 21, against 9 with nothing held). `display:none` and other sizes for them: the same. |
| Keeping the page's header and body as separate layers after the slide, to save the redraw as it ends | 164 against 168 ms lost through a graphics chip: nothing. |
| A box as tall as the page behind it (its paper, Dec 31), with or without a shadow, or the page's own background | The phone draws the whole screen again each time the page grows or shrinks by a pixel: rows filled in below, a card opening (every frame). One plain sheet the size of the screen (`#pg-paper`) moves under the page on top instead: a slide's repeat visits lose a third less, opening a brew 1-7 ms instead of 30-74. |
| That paper as the shadow of a box parked 6,000-30,000 px above the page | No redraws, but the page's surface became huge: repeat visits lost more (Processes 105 to 180 ms). |
| Switching off the drawing of rows below the screen (`cvDrawIdle`) | The same redraws: it only made the page change size. |
| Leaving out the cut-out of a section whose foot is off the screen, as a card in it opens | Under a finger the card's text then simply appeared. |
| Judging speed with the browser's CPU slowdown, plain headless Chromium, or a browser kept open between runs | None of them shows what a phone's graphics chip has to do, so everything looked fixed. |
| Brew page (Dec 30): rebuilding a whole block when one number in it changes | 324 parts swapped per dial step, scenes and buttons included. `drawParts` changes only what differs (8-14). |
| Brew page: sliding a marker with `transform` or `translate` | Each slide splits the page into separate surfaces and joins them again: longer frames at its start and end. It moves with `left`, on a surface of its own (`will-change`, `contain`). |
| Brew page: dropping the small dip of a pressed button | It does make 14 surfaces come and go, but without it a tap lost the same (55 against 61 ms). The dip stays. |
| Closing a picker first and drawing the page after (or both at once) | The slide skipped (up to 136 ms). Draw first, then slide: `closeDrawn` (58 ms). |
| Opening scene: getting the app ready while the logo builds | 62% of its frames lost. The logo has the chip to itself (`sp-alone`), then the ring takes one step between two jobs (`bbBeat`). |
| Opening scene: the ring's first step together with the page being shown under it | That step always skipped (110-167 ms). The step comes first, then the page (18-41 ms). |
| Opening scene: waiting for a dozen calm-or-not frames between jobs | On a slow phone that's seconds each. The wait ends after 0.6 s. |
| Opening scene: the ring's moves taken out of the 600 ms for getting pages ready | On a slow phone Explore's third page was left for the second tap (`inkahead` failed on GitHub). Only the work counts now (`rung` in `inkHold`). |
| Opening scene: one 0.6 s limit for the bottom-bar pages and Explore's three together | A phone (or GitHub) that got the tabs ready at 0.57-0.61 s built none of the three, and did it on the second tap. The three have 0.4 s of their own, and the ring rests for them: a ring move there kept the scene up 0.35 s longer. |
| Words on top of a ring or picture that has a layer of its own (`will-change`) | Each word became a layer too, up to 400 x 590 px (`layersane` 15 to 19). Put the ring over the words (`z-index:1;pointer-events:none`): same look, no extra layer. |
| Measuring two builds in the lab with one saved browser state | The state belongs to one address and one build: the other opened with no coffees, or as a first opening. One each (`port` + `BUILD_ID`), and warm the graphics side first (a phone keeps its programs). |
| A button that is a direct part of a coffee's page styled with `all:unset` | It also drops `contain` and the hold on lower sections, so it was drawn while the page slid in. Reset only its look. |
| Two vibrations for one −/+ (a dial's slider and its button) | On Android the second cancels the first, and under 20 ms many motors don't move: nothing was felt. One tick per press, from one list (`STEP` in select.js), with the phone's own click effect. A new −/+ goes in that list; `brewcalm` checks each. |
| "A whole section is simply there": anything new over half the screen shown at once, to save the phone work | The owner saw every one of them: "some sections, they just appear out of a sudden" (Dec 31). Hold it on its first frame until the phone has drawn it, then move it. The wait isn't noticed; a jump is. |
| Heights eased open (`[aria-expanded]`, `details`, notes, the dial's steps) | The page was laid out on every frame, and it fought the shared movement: the card flashed. Uncover with `clip-path`, glide what's below. |
| A page turned in a sheet that fades up from pale | Held on its first frame while it was drawn, it looked washed out. Solid from the start. |
| Comparing words to tell whether a box changed | A box holding two cards, one hidden, reads the same whichever shows (Gear's dials just swapped). What the app touched is looked into. |

## Looks the owner had removed

Gradients anywhere. The circle behind country flags. The strip of sections on Explore's pages and Championships. Subtitles on
buttons and tabs. Season drawings outside cards and the Brew page. Neon tiles. Line icons. Android's own clock for the reminder
time. Coffee cards on the profile (milestone badges instead). Reset grind and Pin to widget at the foot of a coffee. The map
opening from a coffee's photo. The Start brewing panel as a row of
small tags with a cup stepper squeezed beside the button, and then as a dark box inside the card with a − 1 cup + capsule in it;
Agitation in a grey track with a full-width Grind settings button under it; two links (Grinder scales, Grind settings) to one page. On a coffee's
page, lower half: capsules with − and + at each end, square tiles, and a plain list with its icons in discs away from the words.

A form at the foot of a coffee's page (label, number, − +, wide button, dividers), however well aligned; flavour notes as a two-column
list with filled dots (both Dec 30, turned down twice). The upper half of that page is what the owner likes: build from its parts (`.bf` tiles
through `factCard`, the `--fr`/`--frs` surface, the `.vx-nt` flavour cards) and set an amount in `askSheet`, not on the page.

A redesign that keeps every part where it was reads as "the old design, just reskinned" (Dec 30). Ask first where each thing belongs
(cups beside the numbers they change, a settings button beside the heading it's about, Start as the foot of its card), reuse the
page's own controls and columns, and only then colour it. Measure the left and right edges of every part against its neighbours.

A tile that holds one thing with its words at the left: its right half is bare and it "feels empty" (Dec 30, "I said this numerous times").
One icon, number or name per tile sits in the middle of it, stacked (picture, number, name), and a number that has a ring goes inside the ring.
A strip of cards is as tall as its longest text, so one long text leaves a hole in every other card: fold the long one ("Read more") and share
the spare room out. Photo cards, cards of sentences and list rows stay left. `tilecentre` checks all of it.

`clip-path` is drawn by the app, a `transform` glide by the graphics chip, so on a busy phone a card's edge falls behind what glides under it (Dec 31).
Give the two or three things that must keep pace with the edge a do-nothing clip of their own; on a whole grid (17 word tiles) it cost 50 ms of frames.
Something small can vanish in one frame too: the greeting beside your picture did, on every page opened inside a section, and only an unbroken video
of real taps showed it. Watch one after every motion change, from the first page to the last.
- **A pause only counts if it comes back (Jan 1):** on a slow machine the tapped card's dip and the wait for the page to be drawn look like a slide
  that stops, and six frames go missing now and then with nothing running in the app. Start the clock at the page's own first step, and do a paused
  move over before blaming the app. Plant a real pause once to see that the check still catches it.
- **Measuring inside a slide (Dec 31):** `getBoundingClientRect` gives the size on screen, scaled by any slide in progress. The origins map
  resizes as it zooms, so its touch areas were set from the half-way size, one zoom behind. Use `clientWidth` for an element that may be moving.
- **A new font's digits (Dec 31):** check their widths before swapping. Albert Sans has no fixed-width digits (the "1" is half a "4"), so the clock
  would twitch; `tools/tnum.py` adds them. Use them only where a number changes in place: on a still number they leave a gap ("1 2 origins").
- **Fails on GitHub, passes here (Dec 31):** not noise when it fails twice there. A tip fitted on one line on GitHub's machine and on two here, and
  only the one-line tip popped in. Change the width (320 to 430) before the speed: a slower computer never showed it.
- **A thinner font lowers contrast (Dec 31):** same colours, same size, but small text on a coloured card fell from 4.72 to 4.50. Use weight 500 there.
- **A box that scrolls up and down inside a page (Dec 31):** the Family tree was a 460px window you panned both ways, and a finger that landed on
  it moved the tree, not the page. Show the whole thing and let it move sideways only. `dec31.cjs` swipes on it for real.
- **Buttons floating with nothing behind them (Dec 31):** fine over a picture, a mess over what scrolls under them later. Such a page uses
  `.bf3-head`, which turns into a bar with the page's name once the picture has gone.
- **Splitting the coffee page's card in two (Dec 31, out within the hour):** asked to use the roastery's award card as inspiration, I moved the
  place and rating to a second card under the name. The owner: "I don't want two separate things... the same card like before, but just make it
  prettier." "Use this design" means bring its look into the card that's there, not add a card. `dec31.cjs` checks there is only one.
- **A season scene shorter than its card (Dec 31):** `max-height:62%` (and strips of 34, 42 and 64 px) sliced the mountains off in a straight line.
  The owner: "Why the graphic is cut and not covering the full card". A scene is as tall as it's drawn, up to the whole card; only the card's own
  edge may crop it. `dec31.cjs` checks it.
A card is a few pixels smaller while a finger presses it: what compares places before and after a tap must not take that for a move (Dec 31).
The build reads a comment right before a rule with several selectors as part of it: no `:root` and no commas in one (Dec 31).
Measure two builds one after the other, several times over: side by side they fight over the processor and both read slow (Dec 31).
A sheet that opens a page (map, log, recipes) goes through `sheetTo`, so Back brings the sheet back where it was; closing it first and then
showing the page made Back skip it (#551). "Brew it" and "Save" still just close their sheet: those are actions, not links (Jan 1).
Signing out keeps the record of what was last synced (`bb-syncshadow`): forgetting it let the account's old copy win on the way back in (#529).
Tests use `seed-clock.cjs` (15 December of last year, until November): the sample coffees are from October of "this year" (Jan 1).
A button that changes its meaning by itself (Next becomes Start again when a brew ends) ignores taps for its first 0.8 s: a finger already
on its way would otherwise throw the brew away (Jan 1).
- **Cream written in by hand (Jan 1):** "Why is the cream color back. I think we removed it, it is back everywhere in the app." Fixed creams and
  honeys (`#F3E8D2`, `#E0B15E`…) in the stylesheet, the share pictures and the Android widgets never followed the season. Use `--crm`, `--crm2`,
  `--gold`, `--n0` to `--n2` (pictures: `bcTint`; widgets: `tint()` and `ground()`). `owners-jan1.cjs` looks for cream on 14 pages in winter and spring.
- **The timer's sheet swaps its inks in dark (Jan 1):** in there `--crm` is the dark ink and `--esp` the light one, so a cream turned into `--crm`
  came out dark on dark. Use `--t-crm` and `--t-esp` in `#timer`.
- **A page redesigned by recolouring it (Jan 1):** Edit coffee was a stack of form rows with native pickers long after the rest had moved on ("It
  looks way outdated than the rest of the app"). When one page gets a new look, walk the forms and pickers behind it as well.
- **The keyboard cutting the page short (Jan 1):** Android's resize redrew the whole page twice per opening. The keyboard now slides over the page
  and MainActivity tells the page how high it will stand (`bbKb`); the sheet or the field moves with it. Don't go back to `adjustResize` alone.
- **Back leaving the page with something open on it (Jan 1):** an opened stack or group counts as a step: back closes it first. Anything new that
  opens in place registers in `OPENED` (`backcloses.cjs`).
- **Saying what was done before (Jan 1):** no "changed from", "was" or green lines on Tune it: "this is just a tuning page".
- **A button that does nothing any more (Jan 1):** when a picture, page or feature goes, its button goes in the same change.
`--accent-ink` is the accent as a text colour on a light ground, not ink for on top of the accent: there use `--esp`/`--esp2` (Jan 1).
`!important` on `transform` in a rule stops every animation of that element from showing (Jan 1).
Nine tests at once on this computer's four cores made several fail on waits alone: four at a time (Jan 1).
An Android web view of a year or so ago (133, on the Android 16 emulator) doesn't lift a dialog marked `open` into the top layer with `showPopover()`: sheets also need the page's highest `z-index` (Jan 1). That browser can be fetched from `storage.googleapis.com/chrome-for-testing-public/133.0.6943.141/linux64/chrome-headless-shell-linux64.zip`: look there first when only an emulator shows a fault.
