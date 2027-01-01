---
name: brew-bench
description: House rules, design language and workflow for the Brew Bench coffee app (PWA + Capacitor Android test APK). Use this skill for any change in this repo — UI, styles, animation, content, performance, tests, commits, pushes, APK builds — and whenever the user reports a visual bug, asks for a redesign, a new section, an audit ("check everything"), or asks for the APK, even if they don't say "design" or "rules".
---

# Brew Bench

The owner reviews every change on their Android phone from the test APK and from screenshots. They care most about
three things: the app looks like one designed product, every interaction feels smooth and alive, and nothing they did
not ask to change gets changed. Work so that each round can be judged from screenshots and the APK alone.

## Finish the task (the owner's rule, read first)

When the owner gives a task (for example "make the app as smooth as possible"), keep working until it is done: every
item measured at or better than the target (for speed: the old app, main). Don't stop at a status report with a list
of what is "still behind", "still open" or "still slower", and don't ask the owner the same questions again. Push each
finished, tested batch as you go (with the APK link), then carry straight on to the next gap. Only stop when the goal
is met, or when something truly needs the owner (a look they must approve, or only their phone can show it), and then
say exactly what you need.

## Don't repeat what didn't work (the owner's rule, read first)

The owner, Dec 23: "Do not repeat the same process if it doesn't fix anything, and do not repeat the same concepts if it doesn't
lead anywhere. Always look for new ways to improve. Implement this not only in performance, in every section in the app, even
the animations. When I tell you to add a new animation, you bring back the same old animation that we removed. Don't do that."

This holds for everything: speed, bugs, layout, looks, animations, wording.

1. **Before starting, read [tried.md](tried.md)**: what was tried and led nowhere, and what the owner had removed. If your idea
   is there, it isn't new, even under another name.
2. **A complaint that comes back means the idea was wrong, not that it needs more of the same.** Don't tune it. Drop it and look for a
   different cause, somewhere you haven't looked yet. Say in one line how the new idea differs from the last one.
3. **If your numbers say it's fixed and the owner says it isn't, the measurement is wrong.** Find one that shows what they see
   before changing any more code. (A week of speed work went into code the tools could see; the freeze was in drawing, which
   they couldn't.)
4. **A new animation, look or layout is a new idea.** Not a removed one, nor the same movement with another name, distance or
   length. Compare it with the ones already there, frame by frame, before showing it.
5. **Write down what didn't work** in tried.md in the same commit, so the next session doesn't try it again.

This is about ideas that failed. What works and is approved stays as it is (see "Don't touch what's done").

## Team and workflow (read first)

Several Claude sessions work on this app. They can't message each other; GitHub Issues on MaherAlShokry/brew-bench is
the shared board. Read your issues with `gh api "repos/MaherAlShokry/brew-bench/issues?labels=<role>&state=open"`
(REST only) and write everything on the issue, never only in your own chat.

Roles (the owner tells each session its role):
- **dev** (the "Main code" session): the only session that changes app code or pushes to the working branch
  `claude/fervent-brown-l3j4y9`. Builds, runs the full suite, pushes, confirms the APK, and comments on the issue
  with what changed, screenshots, the commit and the APK link, then labels it `needs-owner`.
- **design**: mockups and before/after proposals, checked in light/dark, all four seasons and 320/360/412 px, with a
  short spec, posted as a comment. No changes to `src/`. When done, relabel `design` → `dev`.
- **qa**: finds and reproduces bugs. Each bug is its own issue with steps, what was expected, and a failing test in
  `tests/e2e/` on its own branch made from the working branch (never from `main`). When done, relabel `qa` → `dev`
  and name the branch in a comment.
- **needs-owner**: waiting for the owner to decide, approve or check on the phone. Nobody acts on it until the owner
  replies.

Triage (dev is the team lead): when the owner raises a problem, dev decides first where it starts.
- It needs a look, layout or motion decision → open a `design` issue and tell the owner it's waiting on design.
- It needs reproducing, or it's unclear when it happens → open a `qa` issue and tell the owner it's waiting on QA.
- It's clear and needs neither → dev does it straight away.
Dev never does design or QA work itself. A `design`/`qa` issue is implemented only after that session has finished
and relabelled it `dev`, and the build follows the mockup or test as handed over.

Rules for everyone:
- Start from `claude/fervent-brown-l3j4y9`, never `main`. Never push to it unless you are dev.
- One issue per problem or request. Title in plain words ("Timer opens slowly"), body with steps, screenshots or
  frames, and where it happens.
- When the owner says "check your issues", read your open issues, work the oldest first, and comment when done.
- Close an issue only when the owner approves.
- Design hands over mock CSS/JS as override layers (`:root` ×5-13, `!important`, MutationObservers). Dev folds each
  rule into the rule that already sets that property (or the late-override group for that part), never pastes the
  layer: every override layer costs style time on every element it reaches. Then prove the fold matches: load the
  current build with the design's CSS/JS injected next to the new build, and diff the computed styles of every element
  in the changed part (background, colour, fill, stroke, shadow, opacity, size) plus screenshots, light and dark, two
  seasons. A dark-theme rule with fewer `:root`s than its light twin silently loses (#429): check both themes.
- When a mock has a side effect the issue didn't ask for (an `!important` that also hits a sibling rule, e.g. the
  "To" icon turning honey on honey), keep the readable version and say so on the issue.

## Release safety (read first)

This work must never reach the main app.

- Push only to the session's working branch (currently `claude/fervent-brown-l3j4y9`). Never push to `main`.
- Never merge, close or mark ready the draft PR (maheralshokry/brew-bench#204), and don't open new PRs unless asked.
- `site.yml` deploys the public site from `main` only, so staying off `main` keeps the live app untouched.
- `android.yml` builds on every branch; only dev's working branch publishes `brew-bench-test.apk` to the `test-build` release (other branches' APKs are the `brew-bench-apk` artifact). That is the
  separate "Brew Bench Test" app, which is fine to update. Never create or edit any other release.

### Before a release (only when the owner asks to prepare one; publishing still needs their yes)

The test app starts with demo data and no account, so it never shows what an update does to someone's own data. Check
that with release builds (`tools/build.py --app`, without `--test`), main's and ours, served in turn at one address:

- fill main with a year of data and photos, swap ours in, and compare every `bb-*` key and photo; then swap main back;
- the same signed in, with a second phone still on main, in a shared log, and after a change of name: nothing in the
  account may turn into a deletion (`del`). Leaving something out of the sync is not deleting it (Dec 29: friends'
  recipes an older version had uploaded were being deleted from the account);
- when a shared record moves to a new key, take the old one down (Dec 29: the shelf shared by an older version stayed up
  under the person's name, even with sharing off);
- links, backups and `#tab` addresses made by main still open; a new install is empty; the website's update offer works.

## Design language

Keep every screen in one visual system. When something "doesn't look like the design language", it usually broke one
of these rules:

- **Font:** Albert Sans everywhere (Dec 31: the owner asked for the look of Aperçu, a paid font, and picked this one). Its digits
  differ in width, so a number that changes in place needs `font-variant-numeric: tabular-nums` (`tools/tnum.py` adds them).
- **Palette:** espresso, cream and honey. Use the CSS tokens in `src/template.html` (`--honey`, `--honey-ink`,
  `--line`, …); don't hard-code colours.
- **Buttons follow the season colours.** Use the accent tokens; never hard-coded caramel or honey on a button.
- **Icons:** solid (filled), never line icons.
  - Kept as strokes on purpose: arrows, chevrons, ×, tick, +, −, search, progress rings, sort and filter lines, and the
    five measures in "In the cup" with its Target cup twin (design's set, #336).
  - The solid set is `SXI` in `app.js`. A line drawing left anywhere is swapped by adding one row to `SX_D` (keyed by the
    drawing's own path), which covers every page that draws it; don't swap it on one screen.
- **An icon on a coloured disc:** on an accent disc it is `--esp2`, in both themes. On a disc that is espresso in light
  and the pale accent in dark it is `--disc-ink`. Cream on those discs vanished in dark (#478, #482, #483, #490).
- **No gradients**, anywhere.
- **Sentence case** for every label, title and button.
- No subtitles on buttons or tabs unless they carry real information.
- Photos fill their card or slot: no squashing, no letterboxing, no blur.
- Cards, pills and chips reuse the shared components already in the app; don't invent one-off styles.
- **Three heading tiers, all weight 800:** section 1.3rem, group 1.1rem, card title 1rem (tokens `--h-sec`, `--h-grp`,
  `--h-card` in `src/template.html`). A new heading joins a tier's selector list; it never gets a size of its own.
- **One tappable chip, one static tag:** a chip you can tap is at least 40px tall, `.82rem/700`, pill corners
  (`--chip-h`); a label that isn't a button is 24px, `.75rem/800` (`--tag-h`). Each keeps its own colours and icon.
  If a stronger rule sets its own size, point that rule at the token instead of adding an override.
  `tests/e2e/consist3.cjs` measures every listed heading, chip and tag.
- **One keyboard focus ring:** a dark ring around a cream halo (light), cream around espresso (dark), from one late rule.
  Don't give a control its own ring colour. A control that fills a clipping card or sits in a sideways strip joins the
  inset-ring list instead of losing its ring.
- **Field hints** come from one rule (the field's text colour at 70%); don't set a faint placeholder of your own.
- **An error never shows the done tick.** `toast(m,'err')` gives it the info mark; failures worded the house way
  ("Couldn’t…", "…looks broken", "too big", "full") get it on their own (`TOAST_ERR`). A new error that says
  "…first" or similar passes `'err'` (#440).
- **A button's spoken name starts with the words it shows** (WCAG 2.5.3, voice control, `qa-labelname`). Don't put an
  `aria-label` on a button with visible text unless the label begins with those words. To add a hint ("Show its
  stamps") or a clearer reading ("3 of 16" for "3/16"), put it in `<span class="vh">` inside the button and hide the
  visual piece with `aria-hidden` (#449). Check the hidden span leaves the look pixel-identical.
  Newer checkers (axe 4.14, `qa-labelname-more`) match whole words in order: no extra word between the visible ones
  ("5th place: crown a coffee" fails for "5th Crown a coffee") and no other form of a word ("Spices" for "Spice").
- **Text colours on a card that sits on a different surface** (the Advent Ratings card on `--surface`) are set on the
  card's own selector with enough weight to beat the hero rules it also matches (#439, #444).
- **A chart that stands for the steps uses the steps' own glyphs:** the pour chart ends in the Finish flag (the goal),
  not a done tick (#450, `stepflag`).
- **Every screen still works at the phone's largest display size** (about 195 px wide) and at 200% text: rows wrap
  or stack instead of pushing buttons off screen (`qa-zoom200-reach`, `qa-text200`).
- **Dark theme uses dark cards.** The `.pop` panel is inverted (dark on light, light on dark). A card that sits in a
  sheet among other cards (the bag card, the Year in coffee tiles) takes the dark card surface in dark theme: set
  `--pop:var(--surface);--pop-ink:var(--ink)` and a `--line` ring on it rather than restyling each child, and delete
  the old dark-only rules that inverted its children (they fight the new surface).
- **Light theme uses light pieces.** A control drawn for dark (the taste pad's blob) gets a light tinted fill, ink
  crosshair and ink handle by default, and its dark look moves into the dark twins.
- **Shared components change in their shared rule.** Idle tab circles, the stepper, the rating pill: change the one
  rule that styles every row of that kind (`:is(#bg-views,…).ntab…>button`), and check each row it reaches.
- **Two numbers side by side get captions** (place in the year vs your rating); one icon per action (Back up, Restore and
  Download each their own); an icon-only button whose meaning isn't obvious (Compare) gets a clearer picture.
- **`--body` and `--display` are the same font** (Albert Sans). Swapping one for the other changes nothing; a glyph
  problem (the "Q" tail) is the font's and goes to the owner/design, not a font-variable swap.
- **Share cards are one family** (`src/brewcard.js`, Dec 21 round #436–#438). Every card, the flavour wheel and
  profile images included (`fwCardImg`), is a `bcHeroCard` hero + body + `bcFoot` footer (divider, credit, season).
  Don't draw a card's own footer or header.
  - A coffee's card leads with its **bag photo** (`bcThumb(beanId)`; it returns null without a photo, and the card
    keeps its brewer art). The brewer or flag goes on the photo as a badge (`pic.badge`), never instead of it. Lists of
    cups show bag plates with a honey rating badge.
  - A card that loads a photo or flag before drawing goes through `bcLater(load, makeModel)`, not `load.then(bcBlob)`:
    `bcBlob` reads the drawn-ahead flag `BC_BG` when it starts, and after a wait the caller has already reset it, so
    the pre-drawn brew card would draw in the middle of your taps (`layersane` catches it).
  - The season's big moon/sun is taken out of the card's wide scene (`bcSeason` → `SS.disc`) and drawn in the hero's
    top-right corner, for cards only; the app's own scene keeps it. No per-origin colour wash on tiles.
  - Text: hero sub-lines break between their `·` parts (`bcWrapSeg`), long stories end at the last whole sentence
    (`bcSentences`), names may take 2 lines; shrink a label's font before cutting it with "…".
  - A row never holds one lone tile: when a log has under 3 numbers, the coffee's facts join the row.
  - A part of a sub-line with its own dot ("#2 · Silver of 2026") uses no-break spaces around that dot, so the line
    never breaks inside it (#445). Numbers the dial clamps (roast age 3–60) are shown as they really are (`realAge()`, #447).
  - Check with `cardlogic` and `cardfit`, plus a before/after contact sheet of every card in winter dark and summer
    light.

Every change must look right in:

- light and dark,
- all four seasons (spring, summer, autumn, winter),
- widths 320, 360 and 412 px, with no clipped text, no cut-off names, and no overlaps. The page is scaled to 0.92, so a
  320 px phone is about 347 CSS px and a 360 px one about 391: a rule meant for 320 phones needs `max-width:360px`.

Things learned on Dec 22:
- Focus rings show only while a keyboard drives (`html.kbd`, set by Tab and cleared by a tap; it mirrors `KEYNAV`).
  A picker sheet closing hands focus back to the row a finger tapped and the browser drew the keyboard ring there (the
  dark band on Brew's Recipe row). Text fields keep their ring. Test a finger pick, then Tab (`touchring`).
- A sheet's round top buttons in a season are a dark glass disc with a cream icon everywhere: the shared rule sets both
  the disc and the icon. A rule that sets only a background leaves some pages with a dark icon on a dark disc. Scan every
  sheet's buttons for contrast (icon vs disc ≥ 4.5) in light, dark and two seasons (`headbtns`).
- Seasons rules are written `:root[data-vibe] …` with no space (the attribute is on `<html>`); with a space the rule never
  matches.
- Anything at the top of a sheet sits below the phone's status bar like the header buttons:
  `top:calc(12px + var(--cut-top,0px))`. Check with `--cut-top:32px` set on `<html>`; the browser has no status bar, so
  a pill placed at a plain `top:12px` looks aligned here and sits 32px above the buttons on the phone.
- A card laid out as a two-column grid: a row that only some recipes have (Steep) takes a full row
  (`grid-column:1/-1`), so the pairs around it stay pairs. Its −/+ reuse the knob tiles' −/+.
- Small favourite/toggle buttons on photo or logo tiles reuse the pill in the other corner (its disc and mark); a faint
  grey mark on a white disc disappears on white logos.
- When the owner says a design round made something worse, restore the earlier look from git (`git show <commit> --
  src/template.html`) rather than designing a third version.
- A brew can land in Edit brew straight after logging (the timer's tick → Open): Share is in its header too.


## Motion

Every action answers with motion: taps, the bottom bar's highlight, small sheets, expanding rows, values changing, items
arriving. Motion should be quick, calm and consistent (roughly 200–300 ms, ease-out) and never janky.

**Pages slide, as in the old app (Dec 31).** The owner sent a recording of main: "I love this animation and transition from the old app. Can we
use these instead of the ones that are here now? But with the amazing performance and no stuttering." It replaced the pour (Dec 24). Don't bring
the pour back, and don't "improve" these:
- A tab: the new page glides the last 14% in from the side of the tab you tapped, 0.36 s. A page inside a section slides in from the right over
  the one it came from, which eases 18% to the left, 0.34 s; back, it slides away to the right, 0.28 s. A sheet that fills the screen does the
  same (`bb-page`, `bb-page-out`). A view of Beans comes from 14px. Smaller sheets still rise from the foot of the screen.
- **A new page or full sheet needs nothing**: a page goes through `showTab` (`slide()` in `src/app.js`), a sheet through `showDlg`. A new view of
  Beans calls `bvSlide`.
- **Why it doesn't stutter like the old one** (which laid out or painted on nearly every frame): only whole pages move, by `transform`, on the
  graphics chip. The move is held on its first frame until the phone has drawn what moves (`afterShown`), then let go. The page on show keeps a
  layer of its own (`will-change:opacity` on `.pgon`), as does an open full sheet (`dialog.dlg-now[open]`): dropping it as they landed made the
  phone draw the whole page again (the timer: 50 ms, now 0). Never set an inherited property on a moving page: a custom property on it
  restyled all 2,351 elements inside.
- **How the two pages sit** (`slide()`): the one you leave is lifted out of the layout before the change (`.going`, placed from `main`, which clips
  it) and stays exactly as drawn. Note where it was scrolled to before that: the document gets shorter, and Back came to a spot 180 px higher.
  The page's paper is on its `::before`, never on the page: Chrome lays a moving page with a drop-down in it out again on every frame the app
  runs, and a page that paints anything itself is then redrawn whole (Brew: 275 ms lost, 44 with the paper apart).
  The old app dimmed the page underneath; ours doesn't: one more full screen for the chip on every frame.
- Nothing else on a page moves by itself as it opens (see tried.md), and nothing may land during the slide.
- `tests/e2e/slides.cjs` holds every page and sheet part way: the right way, in one piece, solid, nothing left behind.

**The opening plays until the app is ready (Dec 24).** The scene used to end after 1.3 s and stand still for up to 8 s while pages were drawn
underneath ("the animation stucks. Let it play until the app is ready to be open"). Its ring now goes round and the season goes on
drifting, on the chip, until then; the ring closes as the app opens. Anything that waits shows something moving that the app's own
work can't stop. `tests/e2e/splashplay.cjs` watches the real screen.

- Respect reduced motion with `RM()` (OS setting or `data-motion="reduced"`).
- **Everything a tap changes moves, by one shared rule (Dec 31).** "Make sure the animations are including everything. I don't want those sudden
  appears... make sure it is including every section in the app." `watch` / `look` in `src/app.js` note what's on the screen at the tap and
  compare as the app changes it, before it's drawn: what's new slides in from the side, what it pushed glides to its new place, a card that
  opens is uncovered downward, a list filtered or sorted anew slides in whole. **A new section, filter, tab or card needs nothing for it.**
  Don't give one an entrance of its own: two at once on the same thing was the flash when a brew was opened.
- A − or + slides nothing in: only what it opens or pushes down moves (`window.STEPS` in `src/select.js` lists those buttons; add a new one there,
  it's the vibration's list too). Closing a tall card lifts what was under it, even from below the screen.
- Change the page inside the tap itself. A `setTimeout` or `requestAnimationFrame` before the change, or before a scroll that goes with it, shows
  as a second jump (Explore's word of the day was blank for 0.1 s). Closing a sheet to go to a page: close it, then change the page at once.
- Never animate a height. It lays the page out on every frame. Use `clip-path` on what opens and `transform` on what's below (the shared rule does).
- `tests/e2e/nopop.cjs` holds each movement on its first frame: nothing may have jumped or appeared. Add a line to its list for a new section.
- When the owner asks for a **new** animation, that needs an idea the app doesn't have yet (see tried.md; `oldmotion.cjs` fails on a removed
  animation or one of the same five movements under a new name).
- Prefer transform and opacity. Avoid `:has()` on big containers such as `#vd`; it restyles the whole page on Blink.
  Toggle a class instead.
- Speed target: no tap freezes for more than about 100 ms at 4× CPU slowdown.
- Smaller sheets slide up from the foot of the screen, and a page turned inside a sheet glides its last 14% in from the side,
  as a tab does, each as one piece and never pale.
- After something has opened, leave it alone. A coffee page ran a 1.1 s zoom on its photo, faded the full photo in at
  0.6 s, laid out its lower sections in the middle of the slide and dropped the old photo at 0.9 s; each redrew the page,
  so it took a second to settle (now 0.4). Swap a picture in place, already decoded, with no fade; draw what's below the
  screen one section at a time in idle moments. List what runs with `document.getAnimations()` on every frame plus a
  MutationObserver for 1.5 s after the tap.
- Never move a page's or sheet's blocks one by one on the way in (the old block wave, `czWave`). Each moving block makes
  the phone split everything painted after it into extra layers, often as tall as the page: three times the area to
  draw. The phone then runs out of room for tiles ("tile memory limits exceeded" in the Android 12 emulator log), and
  content it hasn't drawn shows blank and pops in. Check the emulator job's log for that warning after motion changes.
- A sheet is its own layer (`dlg-mv`, will-change) only while it moves. Kept that way while open, every open sheet was
  an extra full-screen layer.
- What moves must be on screen, drawn, before its motion starts. On the owner's phone new content reaches the screen
  ~100 ms after the code sees it laid out, because the phone draws it first. A motion started sooner ran on unseen:
  two frames held, then a jump (#381). So:
  - Show new content solid, in view and at its starting pose, held (`dlg-pre`, a paused animation via
    `onDrawn()`), and let it go three frames later with `afterShown()`, so the phone draws it in place.
  - Let held motion go with a bare `.play()` or by removing the hold class. Never set `startTime` yourself (the old
    `playNow`): the phone starts a motion on the first frame it really draws, and a start time from the code's clock
    began it while the phone was still drawing.
  - A sheet waits in place at 1% opacity (`dlg-pre`). Hidden outright or off the screen, it isn't drawn until it moves.
    From its first frame until it lands the sheet keeps `will-change: translate, opacity` (`.dlg-mv`; with `transform`
    for `#vd`). Without it the phone drew the sheet once faint and again solid, or again as a moving layer, as it set
    off. A rule that sets `will-change` on a moving sheet must keep all three.
  - Check with `tests/e2e/slowdraw.cjs`. It adds a layer that is slow to draw, records the real screen frames, and
    tracks a marker on what moves. Desktop Chromium draws too fast to show this otherwise. `navclock.cjs` covers
    main-thread timing.
- Never clip a page or sheet to its own box while it moves (a `clip-path` or `overflow` that comes off when the motion
  ends), and never give it a cover-up shadow. Whatever the clip cuts (the next card peeking in from a sideways strip,
  card shadows at the screen's edges) comes in at once as the motion ends: a pop at the sides on every page change
  (#381; the old `nav-in` clip and screen-tall shadow). The last frame of every motion must look like the page at rest:
  `tests/e2e/navendpop.cjs` freezes each entrance a moment before its end and compares it with the page at rest.
- Anything a page or sheet shows on its first screen is drawn with the tap, not left to idle drawing behind a placeholder
  (the origin page's stamp showed its waiting ring and popped in a second later: `ogStamp`, `tests/e2e/ogstamp.cjs`).
  Idle drawing is for what's off screen or further down.
- Timings: a sheet slides up in 0.30 s (`bb-sheet`). Don't shorten the sheet: at
  0.26 s a busy phone showed its first frame already part-way up (the sheet pop), which `tests/e2e/navclock.cjs` catches.
- Never run a frame loop (`requestAnimationFrame` calling itself) while something moves, not even to measure it. Each
  loop frame makes the phone work through a full main-thread frame, so the motion stutters: the speed log's slide
  meter did that on every page change. Read slow frames from a `long-animation-frame` PerformanceObserver instead.
- Never read layout inside a loop that also changes classes (measure all, then change all): each change made the next
  read lay the page out again (Varieties' first open went from 65 to 269 ms that way).
- Never start an entrance from opacity 0 or a faded first frame, and never fade a page, a sheet or a floating bar while
  it moves: for those frames the content behind shows through (a ghost or a double image). Floating bars (tab bar,
  +, result band) come and go by sliding solid, all the way off the screen. Reduced motion may fade instead.
- Nothing is hidden until it scrolls into view (no reveal-on-scroll from transparent), and no fade strip stays on
  screen after the bar it sits behind has gone: both make content look like it pops in.
- Press feedback (the dip on tap) must wait about 90 ms for a resting finger and let go silently on a swipe or scroll.
  Starting it at once made every swipe of a sideways strip dip and spring back a card (the "pop" the owner saw).
- Mask what can't be made faster yet (Dec 23, owner: "mask the stuttering with an animation or a transition"). A tap
  starts motion the graphics chip runs by itself (opacity, transform or `scale`; a `composite:'add'` transform got 0
  frames) before the app starts building, so the screen keeps moving while it builds:
  - Never by dimming or moving the page itself: that cost more than what it hid (see the top of this section).
  - Cards opened with `tapOpen` stay pressed (`scale` .97) while their page or sheet builds, then let go (at once, unseen,
    behind a full page: no frames drawn for it).
  - A sheet's dim background starts while the sheet waits to be drawn (`dlg-pre`), with the same `bb-dim` animation, so
    it carries on when the sheet moves.
  - Prove it with `node tools/maskproof.cjs PORT "<setup js>" "<selector>"`: a frame shown while BUSY means the motion
    kept going.
- Inside sideways strips, don't use `content-visibility:auto` and don't lazy-load each photo on its own: the strip
  cuts off what's past its edge, so each card or photo appears late as it slides in. Load a strip's photos together.
  To save drawing, a whole strip may skip while it's off screen vertically (`cvRows` does this per row), never the
  cards inside it one by one.
- A sideways strip that snaps and has side padding needs the same `scroll-padding-inline`, or its first card snaps to
  the screen edge instead of lining up with the page title (the "pushed to the left" Drinking now strip).
- A header that changes height when a scroll-linked class goes on (a smaller title once the name scrolls under it)
  needs a margin before the class comes off again; without it the class flips every frame at one scroll spot (the
  advent calendar flicker). Check with a 1 px scroll sweep that compares consecutive frames.
- Background jobs (warming pages, rebuilding lists) wait until the user has stopped touching the screen (`USER_AT`),
  and never run a whole-document `querySelectorAll` with an `:is()` subject on a timer.

- What a visit starts drawing in quiet moments it finishes after you leave (`cvDrawIdle`, Dec 24). Dropped when the page was left, the
  rest was all worked out in the second frame of the next visit: Processes 682 elements on coming back, now 259; Varieties 504, now 264;
  the Origins map 523, now 189. `idledraw.cjs`, `speedgate.cjs`.

## Lists that stay open

- A list the user is reading is never rebuilt under them by a timer. At midnight the Brew log moves on in place
  (`LOG_DAYS`: headings relabelled, merged or added, times updated); rebuilding it dropped the drawn rows and their
  remembered sizes, so the page jumped by thousands of pixels (#441).
  Moving on in place still shifts the rows when a heading above the screen is merged or added (44 px), and the
  browser doesn't make up for it, so the brew at the top is measured before and scrolled back after. Check it by
  position (within 2 px), not just "same brew at the top": CI's fonts put that line elsewhere.
- Removing something lets go of it everywhere that holds it once the removal is final (after Undo): the Brew page's
  coffee (`S.bean`) kept a removed coffee and the next logged brew was saved under it (#451).
- Anything cached by a signature (`beansSig`) must include every value it shows: the passport showed an old nickname
  because the profile name wasn't in it (#443).
- Something placed under the sticky bars measures what is actually stuck there (the bar's sticky `top` + its height),
  not a variable read from `<html>`: `--ab-b` lives on `#beans` since setting it on the root restyled every page (#442).

## Cards

A card that stands for one thing opens it from anywhere on it: the picture, the tag, the empty colour, the numbers. Put the
handler's attribute on the card, keep the button inside for the keyboard and screen readers, and make the whole card dip (`.rsh`
and `.cd-tro` in the press code). On the Recipes shelf only the title's words worked, 82% of the card did nothing, and to the owner
it was "not registered" (Dec 24). A drawing that hangs over the card's edge counts too: no `pointer-events:none` on it.
`tests/e2e/cardtap.cjs` taps seven spots for real.

A flag in a tile much wider than a flag goes through `wideFlag()`: the whole flag at its own shape, its stripes carried on to both
edges. Cropped to fill, Colombia lost its red. `tests/e2e/wideflag.cjs` counts the colours of every origin's flag.
- Every − and + ticks once under the finger (the owner asked, Dec 30). A new one goes in the `STEP` list in `src/select.js`, never
  with a vibration of its own; `tests/e2e/brewcalm.cjs` checks each.
- A picker draws the page first and slides away after (`closeDrawn`). A block that changes with a dial goes through `drawParts`.

## Back button

Back on a main tab goes to the top of the page, then stays there. The owner wants it this way; don't change it.
Inside pages and sheets, back retraces one step at a time and returns to where you were.

One back is always one step (Dec 22 recordings):
- Every page drawn into the page sheet (`#vd`) needs its own back step. They come from the opener list in `app.js`
  (`const names=['openTips',…]`): a new page opener goes on that list, or back from it shuts the whole sheet (a coffee's
  Compare with… dropped you on Beans). Add the outer opener only (`openX`, not `openXNow`): an opener that calls another
  listed one would count two steps. An in-page back chip uses `vdBack(()=>openX(…))`, not `openX` (a forward step).
- A tap outside a sheet runs the sheet's own backdrop handler and the app's outside-tap closer together, so a back can
  arrive after the sheet has started closing. That back is the closing sheet's step (the popstate guard for
  `openDialogs(true)` with `.closing`), never the page's: it dropped you from Brew log to Coffees.
- × on a page opened inside a sheet steps back one page, like back does; it doesn't shut the sheet under it (#499).
- A tap that lands while a sheet is still pouring in isn't a tap outside it: a quick second tap closed what the first
  one opened (#487).
- Test with a real tap outside (`page.touchscreen.tap` on the dimmed area), the app's back (`bbBack()`) and
  `history.back()`; `tests/e2e/backstep2.cjs` does all three.

## Cover it everywhere (the owner's rule)

Don't leave things behind. When you change how one thing looks, moves or behaves, make the same change everywhere of
the same kind in the same round, and check each of them before reporting:

- a page entrance → every page and every sheet (coffee, recipe, origin, variety, roastery, profile, Advent calendar,
  timer, Log a brew, pickers, share) and a page turned inside a sheet;
- a floating bar's motion → the tab bar, the + button, the Brew page's result band, sheet docks;
- a fix to one tile, card or row layout → every screen that uses the same component.

Before saying something is done, list the places it applies to and say that each was checked.

When a design audit item would undo something the owner asked for earlier (the icon-only tab rows with a labelled
active pill; the laurel for a top-five place), don't change it on your own: do the rest of the issue, then say on the
issue which earlier ask it conflicts with and label it `needs-owner`.

## Don't touch what's done

If the owner said something is perfect, or didn't ask about it, leave it alone. Make changes narrowly and check
the screenshot after them against the screenshot before.

## Build

- Edit sources in `src/` (`template.html`, `app.js`, `beans.js`, `advent.js`, `wheel.js`, `data/…`).
- Never hand-edit `index.html`. Rebuild with `python3 tools/build.py`, which also runs `tools/cssbucket.py`.
- Late CSS overrides go just before the **last** `</style>` in `src/template.html`. They gain specificity through
  `:root` chains, matching the existing overrides.
- Never define a `@keyframes` name twice; `tests/e2e/keyframes.cjs` fails on duplicates. Check with `grep` first.
- Screen-reader text (`.vh`) inside a sideways strip needs the strip (or its button) to be `position:relative`. Without
  it the strip can't cut the text off, and it widens the whole page (Processes at 320 px slid sideways by 22 px).
- Before adding a top-level function, `let` or class name, grep it in `src/`. A second `function navBack` silently replaced
  the Back button's own (Back threw "Maximum call stack size exceeded"); `navOut` and the class `nav-out` were taken
  too. A `let` that `swap` reads is declared before start-up first shows a page (`NAV_WAIT` sits with `NAV_AT`).
- Light-theme highlights set in the accessibility layer (`:is(#bb-a11y,html)…:not(.zdk)`) beat the ordinary dark twins;
  give such a rule its own `.zdk` twin in the same layer, or the dark change never shows.
- Changing a map or chart `viewBox` changes the size of every label drawn in its units; re-check label size tests
  (`qa-maptropics` wants 9 px at 320 px) and any test that hard-codes the view (`rounds.cjs`).
- While the full suite runs on the repo, edit and screenshot in the scratch copy (`$S/dev`, port 8094); never rebuild
  the repo's `index.html` mid-run. Copy the sources back before committing, and run the tests that cover anything
  changed after the suite started.
- The accessibility layer also holds shared shape lists (one long `:is(#bb-a11y,html)…{border-radius:var(--r-sm)!important}`
  rule names many buttons). Before changing a shape or size, find the rule that actually wins
  (`$S/rulefind.cjs PORT setup selector prop`) and take the element out of that list instead of adding a stronger
  override. A screenshot alone can hide it: a 44 px button with a 16 px radius still looks nearly round.
- Small labels on a tinted cell over a mid-tone season panel lose contrast fast. In dark, tint highlight cells darker
  (an espresso mix) and keep their small text near full cream; `qa-yearcard` checks every look, not just the default.

## Tests

- `tests/run.sh name1 name2` runs the Playwright tests in `tests/e2e/*.cjs` against `http://localhost:8099`.
  - It starts the server if needed. If the server died, restart it with
    `setsid nohup python3 -m http.server 8099 &`.
  - Output arrives at the end. Passing tests are listed in `tests/e2e/out/timings.txt`.
- Run the tests related to what you changed, plus `keyframes`, before every commit.
  - A test that fails runs once more on its own automatically; the run fails only if it fails again, and a pass on
    the second try is printed as "Flaky". Treat every flaky test as a bug in the test or the app: make it wait for
    what it checks instead of a fixed pause.
  - Never skip or weaken a test to get green.
  - An axe contrast failure whose related node is on the page behind a sheet (`#bg-hero` and so on) means axe has the
    stacking wrong, not the colours: sheets sit in the browser's top layer, which axe doesn't model. Dialogs carry a
    `z-index` that changes nothing on screen but lets axe see them on top; keep it. Print `n.any[0].data` and
    `relatedNodes` before changing a colour.
  - When a test pins a design value that the owner or design changed (a shape, a size), update the test to the new
    spec and say so in the commit; never loosen it to accept both.
- Run the full suite on a frozen copy of the build (copy the tree, serve the copy on 8099), so `src/` stays free to work
  in for the half hour it takes. Keep other servers off 8097: `swoff` starts its own there and fails if it's taken.
- For a new behaviour, add or extend a test in `tests/e2e/`. Copy the `ok(name, cond, extra)` style that prints `ok`
  or `FAIL`.

## Screenshots: always show them

After any visual change, take screenshots and send them to the owner:

- before and after;
- the affected screen in light and dark, plus any season that matters;
- at 320 px whenever text could clip.

Use Playwright with `deviceScaleFactor: 2` and tile several shots into one contact sheet. For motion, record the
sequence frame by frame (or as a short video) and check it yourself before sending.

## Speed work: measure, prove, then ship

- **A number from this computer says nothing about a phone.** "About 2 ms a tap, you won't notice" (Dec 24) was told to the owner
  before the lab had run; there a tab tap went from 87 to 381 ms lost. Give no speed claim before the lab's numbers are in.
- **Read the lab for what it is.** Its emulator has no graphics chip: every frame it draws takes 85-115 ms, whatever is in it, so any
  movement counts as lost time for as long as it lasts (tabs: 2 frames a tap without moves, 7 with). It judges freezes and
  builds against each other, not whether a small movement is smooth. For that, read the owner's own recordings: `ffprobe
  -show_entries frame=pts_time` gives each frame's time. On Dec 24 a whole page slid away at a steady 8.3 ms a frame (120 a second).
- **Compare variants warm and in both orders.** The first one timed opens everything cold. And a flag from CI's `compare` is checked by
  counting work in a trace (it doesn't swing), not by timing here (the same build gave 55-283 ms for one tap).

- **First, two measures that see what the owner feels (Dec 23).** Everything below that slows only the app's code
  (`CPU 4×`, tasks, style time) can say "faster than main" while the phone stutters; it did for a week.
  - `node tools/slowphone.cjs PORT` holds the whole browser, drawing included, to a share of one processor and times the
    frames that reach the screen. Run main's build beside it (`GROUP=b`). About a minute.
  - `GPU=1 … xvfb-run -a node tools/slowphone.cjs PORT` draws through a graphics chip, as Android does. **Ordinary headless
    Chromium draws in software and hides this whole kind of cost**: the Origins map froze for 2 s on every visit, Varieties
    for 1 s on its first and the timer for 0.35, and every other tool here called them fast. Run it over all lines after
    any change to drawings, and compare with main.
  - `SpeedLabTest` on the Android 15 emulator (the `-lab` job of "Widget pictures") does the same in Android's own web
    view, with one part of the app switched off at a time and main in the same run. Read its `SpeedLab` lines in the job
    log: "lost" is frame time lost per tap. It fails if this build loses more than main.
- **When a round of speed work changes nothing the owner can feel, stop and switch parts off one at a time** where they
  really use the app, before writing any more fixes. And look at when it started: the emulator's own log lines, build by
  build, named the commit (page transitions) in ten minutes.
- **Drawings are the graphics chip's worst case.** It traces every curve of every shape again on each visit and each frame
  of a zoom. So: big or many drawings ship as pictures (flags, `vendor/var` plants and beans: `node tools/varpics.cjs`
  after adding a variety), or are drawn once in the background into one (`landPic`: both maps). Thinning the outlines
  isn't enough (a fifth of the points still froze for 0.6 s). The live shapes can stay, unseen, for taps and colours.
- **The first time anything is drawn costs far more than the second.** The graphics chip builds a small program for each
  combination of shape, clip, picture and shadow size (~110 over this app, ~55 on main), and Android forgets them all when the app is
  updated, so every new APK the owner tries starts from the worst state. Pages, Beans views and sheets are therefore
  drawn once out of sight (`inkPage`, `warmSheets`) behind the opening scene and in quiet moments. A new page or a new sheet
  goes in `INK_PAGES` / `warmSheets`; an entrance that plays on sight uses `inSight` so it isn't used up unseen
  (`inkahead.cjs`). The bottom-bar pages always go first, then the sheets: on a slow start the time ran out on Varieties and nothing was drawn.
  All of that is for a version's first opening. Later ones draw `INK_FEW`, five screens that between them use most programs the taps
  need (Android's web view saves none itself, `GetGrShaderCache()` returns null). When the look changes a lot, count again which few those are.
  Reuse the shadow sizes, radii and blurs the app has: each new one is another program.
- **Background work lands on the next tap.** People tap again 1-3 s after the last touch, and 0.5 s after the opening scene lifts: just
  when "a quiet moment" begins. Hidden pages are drawn after 3 s without a touch, for three frames over the whole screen, and go at once
  under a finger; the scene's end counts as a touch. Judge speed as a person walks through the
  app from a real opening, one build at a time, four rounds: three builds at once on one machine gave the opposite answer.
- **Measure with real taps, after the app has been used for a while** (`page.tap`, and the whole of `tools/perfguard.cjs` in its own
  order). A tap leaves an unseen text cursor where it landed, and the browser looked for a place to show it on every later frame: every
  sheet was 60-90 ms slower from the first coffee on, for weeks. `.click()`, `openBean()` and a fresh page for each measurement all
  hid it (`tapcursor.cjs`). A few actions measured alone said "level with main" when the full round said twice as slow.
- **Showing a part with `content-visibility` has a toll if its style containment changes with it:** the browser recounts the lists of the
  whole app (12 ms at 4x, whatever the part). Anything switched that way keeps `contain:style` (the rule by `main section`; add new ones
  there). It was on every tab tap and 6-8 times on each coffee. `swapcost.cjs` checks it.
- **Find the most an idea can give before building it.** Switch the suspect off entirely and measure: the light/dark fade looked guilty for weeks
  and cost nothing; the buttons' own colour changes, started and then cancelled, were the wait. And run old and new in turn, three
  times: one bad moment of the machine looked like a 40% win.
- **The last styles come after the app's code.** Anything that reads the stylesheet, or measures, waits for `document.readyState` to leave
  `loading`: a slow phone had read 30 of 107 rules and kept that for good, and only a busy computer showed it. So a test that fails
  only under load is run six at once on this build and the last one before it's called flaky.
- **Measure first visits in a new browser** (`FIRST=1 GPU=1 … slowphone.cjs`). Reloading the page keeps the programs, and hid
  every first-visit freeze for weeks. In the Android lab the build that runs first pays for the one after it.
- **An old web view (Android 12's own is 91) draws every canvas on the graphics chip.** `OLDVIEW` keeps those off background drawing.
  A canvas read back (`toDataURL`, `toBlob`) asks for `willReadFrequently`, or the page waits for the chip.
- **The first frame builds a program for every kind of shape in it, and Android's main thread waits for them.** On web views before
  Chrome 110 that was 3-6 s in one go, and past 5 s Android says the app isn't responding (#476). There the shadows, the icons and the
  other drawings join one after another under the opening scene (the script in the head of `template.html`, `oldview.cjs`). Every new
  shadow size, pill shape and outlined (stroked) drawing on the Brew page adds to that frame, on new phones too: outlines are over half
  of it on today's Chrome. The Android 12 job times each first opening with and without the steps (`tools/coldopens.sh`): the longest
  freeze went from 3.8-5.2 s to 0.9-1.7 s on its emulator (the app itself: 0.9-3 s, from 3.9-5.8).
  - **Time it with Android's animations on.** With them off (CI's default) the web view asks for less motion, the opening scene isn't
    played, and a second 5 s freeze didn't show. And the first page opened after the app was 2-3 s slow to begin: open a blank one before comparing.
  - To see what a first frame spends its time on, take parts out **in the head and with enough weight** (`tools/coldpages.py`). Rules put
    at the end of the page arrived after the first frame and "showed" that drawing cost nothing; a plain `*{…!important}` loses to ours.
  - An Android freeze is explained by the main thread's own stack (`watchMain()` in `AppFlowsTest`), not by guessing from our code.
- **An old web view drops a colour it doesn't know, and the panel with it (#500).** Mixes (`color-mix()`, from Chrome 111) and shades made
  from another colour (`oklch(from …)`, from 119) are put into plain colours as the page starts, by the last script in the head of
  `template.html` (`oldcolours.cjs`). So write them in the stylesheet as usual; one made in code goes through `bbMix(…)`. Any other new
  colour feature needs the same care: look at the main screens in Chromium 91, light and dark, and compare each text's contrast with a
  current browser's. An `<output>` laid over its box needs `width:100%` there too.
- **Nothing loops for ever on an open screen.** A 12 px breathing dot had the phone drawing the whole screen for as long as
  the timer was open. Give a decoration 2 to 5 rounds, then rest.
- **Measure with photos.** The test bench has none; the owner's coffees all do. `lab.photos()` in
  `android/app/src/androidTest/assets/speedlab.js` gives every coffee one.
- Measure against main, not against an older copy of the branch. Serve main's build on its own port and compare:
  - `node tools/realperf.cjs MAINPORT 8099`: work and longest task per common tap.
  - `node tools/brk.cjs 8099 "<setup js>" "<action js>"`: where one tap's time goes (style, layout, script functions).
  - `node tools/cast.cjs 8099 TAG "<setup js>" "<selector or js:code>"`: every frame of a transition at 4× CPU, on one
    contact sheet in `tools-out/cast/`. Use it for any "pops", "flickers" or "comes in late" report.
- Measure as the APK runs: an Android user agent (the app adds `html.droid`, which turns all blur off) and the
  `app` class on `<html>` (the grain overlays drop their blend mode). Desktop Chromium otherwise draws blur and blends
  the phone app never draws, and its numbers mislead (Explore looked 4× main's drawing cost; as the app, it's even).
  Drawing cost per tap (raster, compositing draw) shows best with `--disable-gpu`, the way a slow phone GPU feels it.
- How a tap feels, against main: `node tools/tapfeel.cjs 8098 8099` (first on screen, settled, stutter per tap, as the
  app on Android at 4× CPU). What runs in each slow task after a tap: `node tools/tasks.cjs PORT "<setup>" "<tap>"`
  (env `INJ` js, `CSS` to try a change first).
- The CI emulator job (`widgets.yml`, AppFlowsTest "moves recorded") records every tab, page and sheet on a bench with
  coffee photos, and prints the changed frames into the job log. Read them with `tools/ciframes.sh JOB_ID DIR` and look
  at them like an owner's recording; zoom in before calling anything a pop (a row half under the tab bar while a page
  is still rising isn't one). Use the Android 16 job: Android 12's WebView (Chrome 91) draws some colours faintly and
  isn't what the owner runs. The emulator draws only a few frames a second, so it shows late content, not smoothness.
- Desktop and the emulator both draw faster or differently from a phone, so late-drawn tiles and swipe pops may still
  not show. Reason about what a phone must draw, and ask the owner to check on the phone.
- A speed change that should look the same is proven pixel-identical (light and dark, a few scroll spots) before it
  ships. A speed change that alters the look is shown to the owner as before/after screenshots and waits for a yes.
- What the branch costs, measured Dec 19 (`tools/restyle.cjs`, `tools/selstats.cjs`, `tools/pagecost.cjs`): ~26% more
  elements than main (21.5k vs 17k) and bigger pages (Process 2,034 vs 821, Recipes 1,841 vs 1,204).
  Measured again Dec 20 with a neutral full restyle (`<main>` hidden and shown again, the cost of first showing a page,
  traced): 6.0 µs per element against main's 2.6, and 1.8× main's rule checks on the same taps (1.53M vs 0.86M
  attempts, about the same number of matches). A toggle that changes styles (dark, `droid`) measures what changed, not
  the stylesheet; use the neutral one. What the extra checks are: a `*::before`/`*::after` rule (~17% of style time,
  now gone, see below) and ~4,200 selectors ending in a bare tag (`#vd .x svg`, `.card b`, `small`: every icon and bold
  word is tested against hundreds of them, ~15-20%). `:where(.x)` with one argument is filed under its class by Chrome.
- Time a tap with a finger: measure the target's box first, then `page.touchscreen.tap(x,y)`. `page.tap(selector)` runs
  Playwright's own selector search on the page's main thread before the tap (~70 ms at 4× on this DOM), which lands in
  the numbers and delays the tap. `node tools/fingertap.cjs PORT "<setup>" <tab or selector>`: finger tap → the new
  page's frame, with every task in between (env `WAIT` = ms of reading before the tap, `CSS`/`INJ` to try a change).
- The CI speed check (`tools/perfguard.cjs`, the "Speed and screenshots" check) is the bar: every action within 30% and
  30 ms of main. Check one action quickly with `QUICK=1 ONLY='open the timer,top 5 picker' node tools/perfguard.cjs 2`
  (`UA=droid` measures as the Android app runs). It counts background work that lands after an action too.
- Background jobs (`cvIdle`: warming pages, picture bitmaps, strip rows) wait for 2.5 s after the last touch or the
  last page or sheet change (`NAV_AT`: back, a notification or a widget opens things without a touch), no sheet open,
  no page moving and no input pending. At 1.5 s they kept landing on the next tap of someone moving through the app
  (2.1 s of blocking in a 30 s session; the page tapped came up 300 ms late). Don't also wait for a long idle gap: a
  slow phone rarely has one (see below). Check a tapping session with `node tools/bgtasks.cjs PORT`.
- Every background builder goes through `cvIdle` when it isn't building the page you're on. A
  `requestIdleCallback(fn,{timeout})` with a short timeout runs even while you tap: the Varieties families (`vRelease`)
  and held page parts (`cvRelease`) at 400 ms, and the share-card painter's start-up, landed on the first tab visits
  after opening the app (up to 3.6 s of dropped frames over five tabs at 4×, about half after the fix). On the page
  itself, building at once is right (you may scroll to it). Look for `{timeout:` when adding background work.
- First visits soon after opening (perfguard's "first tab visits") run with a desktop agent, so the frosted-glass blur
  is on and raster dominates; as the Android app runs (`UA=droid`) the gap to main is much smaller. Judge the phone by
  the droid numbers, and don't add blur to big or many elements.
- A sheet's first frame is styled once. Nothing may change inside it after `showDlg` first styles it (the
  `showPopover` in `openTop`), or the browser restyles it again before the first paint:
  - icons are solid when the sheet is styled (`showDlg` runs `sxSwap` on it first; better, emit `SXI` icons);
  - no `:has()` on a big container whose subject is inside it (`.vd-body:has(.x) .y`): any change anywhere inside
    then restyles every element of the page. Use a sibling (`.x~.y`) or a class set when the page is drawn;
  - measurements (`offsetHeight`, `checkVisibility`) are all read first, then all changes made: reading after each
    change restyled the page once per read;
  - the toast is put back above the sheets only when it shows (`raiseToast` on every open restyled it each time).
  `tests/e2e/sheetfirst.cjs` checks these. To see what a frame restyled and why, trace with the
  `disabled-by-default-devtools.timeline.invalidationTracking` category and read `StyleInvalidator`/`StyleRecalc`.
- A kind of sheet opened for the first time is built cold (about twice as long). The coffee page, a recipe and a
  country's page are each built once, out of sight, on a version's first opening (`warmSheets`), leaving nothing behind (no
  sheet open, no page to go back to, `BFROM` as it was). Add a step there for any new sheet people open often.
- `content-visibility:auto` sections in a sheet (`vd-lite`) are dropped as the sheet jumps to the screen's foot to
  slide in and laid out again as they come back; that costs a few ms at the slide's start. Forcing the on-screen ones
  to stay drawn (a class after the hold) cost more (≈28 ms restyle and relayout in the hold), so it was left.
- Light/dark and the other look changes crossfade under a view transition on purpose (the owner wants the motion);
  the extra time against main in the speed check is the snapshot that makes the crossfade.
- Every animation must run on the compositor, or it needs the main thread on every frame and freezes whenever the app
  is busy. `node tools/animcheck.cjs PORT` tours the app and lists the ones that don't, and why (animating
  `border-radius`/`box-shadow`, a property also set `!important`, a target with no layer). Page rise, sheet slide, dim
  and sheet close are composited; keep it that way.
- Press feedback has no exceptions for cards that open a sheet (a coffee card, a passport stamp, a Top 5 place): their
  "lit" colour is hidden under the new cards' own colours, so a quick tap showed nothing at all until the sheet came up.
- A card that opens a sheet or page answers the tap first and builds after: `tapOpen(el,()=>openX(...))` (or `fromTap`
  inside the opener). Built inside the click, the screen showed nothing until the whole sheet was ready (passport stamp
  and Top 5 place: 110-290 ms before any response at 4×, 40-80 ms now). Coffees, recipes, varieties, champions, stamps
  and Top 5 places do this; do it for any new card. For a button, wrap its handler in `tapThen(()=>...)` (Log a brew,
  Surprise me, the coffee picker, flavour notes, the recipe editor, brew compare, the profile editor), or put
  `if(!$('vd').open&&fromTap(openXNow))return` at the top of the opener (Trophies, your profile: 192-280 ms → 48-64 ms).
  Only where nothing runs right after the call: an opener followed by code that fills the sheet stays immediate.
  `tests/e2e/sheetfirst.cjs` checks Trophies, profile and Log a brew. To find openers that build inside the tap,
  list the functions that call `showDlg` without `fromTap`/`tapOpen` and time a finger tap on each.
- Don't defer drawing (`content-visibility:auto`) for sections holding sideways strips: the Trophies badges drawn
  late came out softer (text and card edges rasterised differently, pixel-checked) though nothing moved. The
  Trophies page keeps its sections inside its This season block on purpose (that's the approved look).
- Background jobs must not stall either: `cvIdle` waiting for long idle gaps left the Varieties pictures as drawings
  30 s after opening on a slow phone (bgquiet checks they're bitmaps within 24 s at 4×).
- Every sideways strip (anything that scrolls sideways) is a stacking context: add it to the `isolation:isolate` list
  near the end of `src/template.html`. A strip that isn't one leaves its positioned cards (or a card's positioned
  ::before) to be drawn after the rest of the page; the phone then gives each card a layer and lumps everything after
  the strip into one more layer as tall as the page (Beans had seven card layers and an 8,300 px lump, Recipes a
  13,500 px one: the page drawn about twice). Not a strip that casts its own shadow (pill rows, the log's tabs): a
  stacking context is drawn after the content below it, so its shadow lay over the next row (pixel-checked).
  `tests/e2e/layersane.cjs` checks every other strip on the main screens and
  that no screen has a page-tall lump. Count layers with CDP `LayerTree` (drawing layers, sizes, compositing reasons).
- Never write a `*::before`/`*::after` rule (or `.x ::before`): it makes every element work out two more styles on
  every restyle. Pseudo-elements get `box-sizing:inherit` in their own rules at build time (`tools/csspseudo.py`); one
  that sets its own box-sizing must make it `!important` (the build checks both).
- Never write an `html.droid *` rule (or any rule ending in `*` that applies to every element): the Android no-blur
  rule was the costliest in the stylesheet (10-20% of style time). Each rule that blurs gets an Android twin at build
  time (`tools/cssdroid.py`); `layersane.cjs` checks nothing is blurred on Android.
- A page sheet draws its first four sections before it slides (`vd-lite` holds only `:nth-child(n+5)`): held, a
  coffee's freshness and bag panels were drawn mid-slide as they came into view, with a clip they lost at the end.
  Releasing the held sections in idle chunks after the slide cost more in total (each chunk a frame of style and layer
  work) than the one release at the end; it was tried and reverted.
- Keep `main>section.pgon{will-change:opacity}`: without it the end of each tab's fade repaints the page (tab switches
  measured 225 → 290-365 ms of work at 4×). Isolating the strips, not dropping the page layer, is what removed the lumps.
- `cssprune.provably_unused` reads a selector as dead when any class or id in it is never written, so
  `:is(:root,#zz1,#zz2) X` (a specificity padding) counts as dead though `:root` matches. It's only applied to the
  coverage list (`tools/cssdead.txt`); never widen it to all rules without handling `:is()` alternatives first.
- Background work that awaits something (fonts, pictures, a worker) checks for a quiet moment again right before its
  heavy step: the Brew page's share picture started quiet but drew (~60 ms at 4×) on the next tab tap once its pictures
  had loaded (`BC_BG` in `bcBlob`).
- Something the design hides is deleted, not left running: the bottom bar's moving highlight (`.bn-pill`) was hidden by
  a later rule but still measured the bar and ran a 200 ms animation on every tab tap, a main-thread frame each tick
  while the new page was drawing (8 extra frames, ~20% of a tab switch). `navpill.cjs` checks a tab tap animates nothing
  that isn't drawn; when you hide something with `display:none`, remove the code that drives it too.
- A held part on the page you're on (`cvRelease`, `vRelease`) is let go with `pageIdle`: after the page has slid in
  and 300 ms after the last touch. Let go in the first idle moment, the Recipes list (~60 ms at 4×) landed inside the
  slide. Off the page it still waits for `cvIdle`.
- A class the app toggles must never be followed by a rule target with no class, id or tag (`.x :nth-child(n+5)`,
  `.x *`, `.x>:not(.y)`): Blink can't narrow it, so toggling `.x` restyles everything inside. Keyed on `#vd.vd-lite`,
  every sheet was restyled whole at the end of its slide (~300 elements for a recipe); the held sections now carry
  their own class (`vdh`). `sheetlite.cjs` checks a recipe isn't restyled whole as it finishes sliding in. A class
  shared by many elements counts too: keyed on `#vd.warm`, the rule fired whenever any page got `.warm` while being
  warmed (Varieties restyled 2,243 elements; `speedgate` caught it). `tools/cssinval.py` fails the build on such rules.
- Holding parts just below a sheet's first screen doesn't help: the browser draws `content-visibility:auto` parts
  within about half a screen of view anyway, with extra passes (a recipe page held from its details line down went from
  14 to 19 style passes and more work). Hold only what's well below, as the coffee page's fifth section onwards is.
- Page and sheet entrances run on the GPU (a transform on the page's own layer): a 300 ms main-thread freeze mid-slide
  doesn't stop them (checked with screencast frames). What a phone shows as lag is the work before the first frame and
  any animation `tools/animcheck.cjs` lists as not composited. Throttled (4×) timings swing 2× run to run in this VM;
  compare builds by CPU time at 1× over several tries (median), or by counts (elements styled, frames, layers).
- Touch listeners on the whole app are passive. A blocking (`passive:false`) `touchstart`/`touchend` on `window` makes
  every swipe and scroll start wait for the main thread to answer, so a busy moment (warm-up, GC) stalled the start of
  a scroll. The tap guard behind open sheets adds its blocking listeners only while a sheet is open (`touchGuard`);
  `sheettap.cjs` checks there are none otherwise. Only the sheet's own back-swipe (`#vd` touchmove) stays blocking.
- 120 Hz on Android: the window asks for the fastest mode at the current resolution (`preferHighRefresh` sets
  `preferredDisplayModeId`), and on Android 15+ the page's view votes `REQUESTED_FRAME_RATE_CATEGORY_HIGH`: a
  full-screen view with no vote counts as "normal" (60 Hz), so a page still sliding after the finger lifted dropped to
  60. `AppFlowsTest` checks the mode, and that the page fills the screen (what the WebView's own vote depends on).
  Don't also set `preferredRefreshRate` (the rate by number): with it the Android 16 emulator died a few seconds after
  the app opened, every run, and the mode alone gives 120 Hz on the phone. Recent WebViews cast their own vote on every
  frame (high when the page fills half the screen); the app's vote only stands on WebViews that don't vote.
- When an emulator job hangs or the device "goes away", read the live log the job now keeps on the runner (printed
  after "The emulator went away"), and re-run the last good commit's job (`gh api -X POST .../actions/jobs/ID/rerun`)
  to tell an app regression from a bad emulator day before blaming either.
- Never measure (`getComputedStyle`, `getBoundingClientRect`) an element inside a part that is still skipped
  (`content-visibility:auto` or `hidden` and off screen, a held block, a family not warmed yet): the browser lays out
  that whole part just to answer, once per element. `cvRows` did it per side-swipe row: ~16-25 ms a row on a phone, one
  warming step held the app 0.4 s. Filter with `el.checkVisibility({contentVisibilityAuto:true})` first (cheap) and
  measure later, once the part is drawn; rows left unmeasured just draw with their part (pixel-checked, Explore pages).
- No drawing layer may appear or go away while a page sits still. On the phone (Android WebView) a layer that is
  dropped or rebuilt at rest is redrawn from scratch, and that frame shows parts of the screen blank (the flicker in
  the owner's 18:39 recording, 0.3-0.6 s after each Advent door → coffee → back). What caused it, and the rule now:
  - Animate a page turn inside the sheet on the sheet itself (`#vd`, always its own layer on a phone), never on
    `#vd-in`: a layer made for the turn and dropped as it ended rebuilt the whole sheet. While it turns, the backdrop
    takes the sheet's colour (`vd-turn`), so the sheet settling from a touch smaller shows no page around it.
  - Don't give content a permanent layer with `will-change:opacity` instead: it changed pixels (backdrop root,
    blending; up to 39/255) and broke axe's contrast check. `transform` breaks the recipe page's pinned buttons.
  - A small highlight on a moving thing (the door you came back to) glows, it doesn't scale: a transform animation lifts
    everything around it onto layers (overlap) for its length, and they all drop at once as it ends.
  - Never animate from larger than full size (scale > 1): the phone draws the layer bigger for the animation and again
    at the end.
  - Check with `node tools/layerwatch.cjs 8099` (layers added/removed with times); `tests/e2e/sheetturn.cjs` guards it.
- Every page opened inside the sheet goes through the wrapped openers list in `app.js` (`openSignIn`,
  `openProfileEditor`, … ): that gives it a back step and the page turn. Opened directly, the Sign in page swapped in
  with no motion and Back closed everything. Steps inside one page (email → password) call `vdTurn` themselves.
- A page's look keyed on a class of the sheet (`au-pg`, `me-pg`, `re-pg`, `gl-pg`) is set at once (`vdPg()` in
  `showDlg`, `fitHead` and the sign-in steps), not only by the watcher: a page measured before the watcher ran was
  styled without its class and then eased into its look (the Continue button flashed honey, then faded to cream).
- A sheet opened from a tap answers the tap first. Inside a sheet too: the Advent door presses in, then its coffee is
  built (`calEnter` with `afterPaint`); built inside the tap, nothing moved for ~0.2 s.
- Season decks (`.ssn-deck`) crop what pokes out of them; a card whose plate stands above it (Top coffee,
  favourite roastery) opts out (`overflow:visible`; its scene is cut by its own `.sfx`). Check new decks with Seasons on.
- Background warm-up on a slow phone (4×) runs for ~35 s after opening; what's left in it after this round is steps of
  100-165 ms (Beans views, warmPage, vBmpStep) and V8/Oilpan garbage collection pauses (250-500 ms, mostly
  `GC_HEAP_EMBEDDER_TRACING_EPILOGUE`: the size of the DOM). Find the next one with a trace of the first 40 s, every task
  over 100 ms, grouped by the stack of each forced style recalc (`UpdateLayoutTree` `beginData.stackTrace`).

- Background warm-up order matters more than its size. A first visit is cheap only if its page was warmed before the
  tap: Recipes is warmed right after the coffees are built, then the other bottom-bar pages, and only then Explore's
  own pages (built first, the first Recipes visit laid out 1,200 objects on the tap). Check with a first visit 4 s
  after a reload (perfguard's way): which pages are in `WARM`, and a trace of the visit's tasks.
- Measure an open with the time from the finger to the sheet open and to its first frame (`touchstart` → `[open]` →
  two rAFs), not only busy time: one number missed what the other showed.
- Every animation that runs while a sheet slides in costs a main-thread frame each frame on the branch's big layer tree:
  keep sheet entrances to the sheet's own slide. A tiny intro inside the sheet (the region scene's 6 px drift, 0.9 s)
  cost ~250 ms of main thread per open at 4× and two layers created and dropped at rest: removed.
- Scroll-linked effects (`animation-timeline: scroll()`) never finish: hidden-page clean-up (`settleHidden`) and tests
  that wait for animations to finish must skip them (`a.timeline!==document.timeline`), or the clean-up cancels them
  for good. They aren't motion, so they stay on with reduced motion (the `*{animation:none}` rule kills them otherwise).
- In a test, a colour "as drawn" must composite translucent backgrounds over what's behind (Gear's dark panel is a 5%
  tint); a canvas fill of the bare value reads as near white. A slider thumb's style can't be read with
  `getComputedStyle(el,'::-webkit-slider-thumb')`: check its pixels.

### First visits and background work (Dec 20 round)

What made the first tab visits slower than main, and the rule each one gave:

- **Never set a CSS variable on the page root after start-up.** Variables inherit, so `documentElement.style.setProperty`
  marks every element of every hidden page for restyling; the next first visit restyled ~1,000 elements on the tap.
  Set it on the part that uses it, and only when the value changes (`setAbBottom` sets `--ab-b` on `#beans`).
- **Warming lays a hidden page out at no height**, so every block that draws only near the screen
  (`content-visibility:auto`: `.rgrp`, `.rrow`, `.rcard`…) stays undrawn and is drawn on the tap. `cvFirst` draws the
  blocks of a page's first screen during warming, in the same containment. A new auto block goes in `CV_FIRST`.
- **Don't read sizes inside a hidden page** (`clientWidth`, `scrollWidth`, `getBoundingClientRect`): it lays the whole
  hidden page out. Use a size that's already known (the page's width) or wait until it's shown.
- **Every background job waits for 1.2 s without a touch or a page change** (`USER_AT`, `NAV_AT`): the start-up
  pre-build, `cvIdle`, Beans' `whenIdle` while Beans is hidden, the Beans views, the flag images. "After the slide"
  alone isn't enough: the job then lands in the visit's last frames or on the next tap.
- **Start-up builds the four bottom-bar pages back to back** (the `early()` path), then goes back to idle time. It ends
  for good once they're ready, a shown page counts as ready, and it stops after 8 s.
- **Only a person counts as "touching"**: the first page shown at start-up (before `NAV_READY`) and code scrolling a
  strip inside a hidden page don't set `USER_AT`. Each held every background job for 1.2 s with nobody there.
  `vbmponce` catches a start-up that stalls (it waits for the picture queue to stay empty for 2 s).
- Measure first visits the way CI does (reload, 4 s at 4x CPU, tap the five tabs a second apart) with
  `node tools/tabjank.cjs PORT 4` against main, and find causes with `tabloaf.cjs` (long frames and the scripts in them),
  `tabprof.cjs` (CPU profile with stacks), `showframe.cjs` (each task's steps), `forcedstack.cjs` (who forced a style or
  layout) and `unlock.cjs` (how many elements showing a page restyles). Single runs swing a lot; compare 4 tries each.

### Opening a coffee (Dec 21 round)

What made opening a coffee slower than main, and the rule each one gave:

- **One press effect per element.** (Broken again on Dec 23 by the hold in `tapOpen`, and by `:active` on recipe rows: `slidework` counts them now.) The shared dip (`scale`, Web Animations, in `app.js`) is the press feedback. Don't
  add an `:active{transform:…}` to an element it already dips: with both, Chrome ran them on the main thread and
  repainted the page and the Beans shelf on every frame of the tap, which also held back the coffee page's build (it
  waits for a frame). `layersane` checks the coffee card and settings row. On the Explore tiles the pair measured fine,
  so the other `:active` rules stay until a tap is measured slow.
- **While a page slides in, the app must rest (Dec 29).** The slide runs on the graphics chip, but anything else that moves or changes
  meanwhile wakes the app, and then it restyles, lays out and redraws the page on every frame (20 of 20, twice main's work for a coffee).
  `slidework.cjs` counts those frames. What woke it: sections held back during the slide (so a phone's full pages hold nothing now), two
  press animations on one card, a press still going under the arriving page, a scroll-driven animation on the header that slides, and
  the header's colour fade. New motion on a page's header or on a card that opens a page: check it with that test.
- On a wide screen, where sheets still slide up: **sections held back meanwhile are hidden outright** (`#vd.vd-lite .vdh{content-visibility:hidden}`),
  and `vdTrim` first shows every held section that starts on the first screen. Held as `content-visibility:auto`,
  Chrome drew each one within half a screen of the edge a frame later, and each moved the page under it: a repaint of
  the whole sheet, its sticky header and its dock in each of its first frames. `sheetlite` checks both halves.
- **Android 12's own WebView (CI's API 31 emulator, never updated) is old.** `content-visibility:hidden` on the coffee
  page warmed off screen at start-up froze the app at launch there (an ANR before the first test step), while API 36
  and desktop Chrome were fine. The hidden hold applies to a real open only (`#vd.vd-lite:not(.warm)`). When `shots (31)`
  fails at launch right after a CSS change, suspect the change before the emulator.
- **Tried and left out:** releasing the held sections one at a time after the sheet lands (each release repainted the
  sheet: paint 162 against 138, over CI's limit; and a section waiting with its 300 px placeholder would jump as you
  scroll to it), and keeping the slide's `will-change` on the open sheet (one repaint less, but the hero mug's edges
  came out 22 px different: not pixel-identical).
- **Count repaints of sticky layers.** The coffee page's header and dock each report a paint area many screens tall,
  which the speed check counts as 6 screens per repaint. One extra repaint of the sheet costs about 16 screens.
- **The 92% zoom is the owner's choice** (viewport `initial-scale=0.92`): the page lays out 423 px wide in a 390 px
  window, so every full-page paint is ~18% bigger than main's. It isn't an overflow; leave it.
- **CI measures with a desktop browser name**, so `html.droid` is off there and frosted blur is on; the phone has no
  blur. Measure both: plain, as CI does, and `UA=droid` (perfguard) for what the phone does.
- Tools: `node tools/coffeegap.cjs PORT` (tap → the coffee page's first script, and the full-page paints before it;
  `NODIP=1` or extra CSS to try a variant) and `node tools/paintwho.cjs PORT` (that tap's paints by layer and element,
  with times) found all three. Run each on main's port too; single taps swing, so read all five.

### Layer changes need pixel proof too (Dec 22)

- Giving elements their own layer (`will-change`, `translateZ`) changes how a phone draws them, and even headless
  Chromium draws them a little differently: the Advent doors with `will-change:transform` differed in 200k+ pixel values.
  Measure with and without on the same build (noise first: two identical runs must give 0) before calling it "same look".
- A blink that only the phone shows (figures blanking for 2 frames at a tap, a photo block drawn shifted) and that the
  frame recorder here can't reproduce goes to a `qa` issue with the owner's frames, not a guessed fix.

### Flicker, dropped taps and photos arriving late (Dec 22, second round)

- Ask which moment flickers before you chase one. A recording can show three transitions: open, door tap, back. The
  owner meant opening the Advent page, not the door tap that was analysed first. Measure every transition in the
  recording frame by frame, and ask "which moment?" when the words don't say.
- Never swap a photo after a page has opened. The Advent box photo showed its list copy, then ~0.6 s later the full
  copy faded in over it on its own layer. On a phone that redrew the top of the page every time it opened.
  - The fix: show the best copy already in memory with the page's first frame, and read that photo in at start-up.
  - The swap appears in `loadImg` (`now hi`) and in frame diffs ~0.6–1.1 s after a sheet lands.
  - Any "upgrade the picture later" path needs a reason the first copy can't do.
- A photo that comes in late fades in over its placeholder. Hiding the placeholder at once (`.has>.bph{display:none}`)
  gave a blank tile for the length of the fade. It now goes after the fade (`transition: display … allow-discrete`).
- A tap on the bottom bar while the page is still gliding from a scroll only stops the glide. Android sends the touch
  but no click, so the tab "didn't take".
  - The tap-recovery block in `app.js` now stands in a click for the bar, because the bar never scrolls.
  - Never do this for page content: there a tap that stops a glide must not open anything.
  - `tests/e2e/navfling.cjs` replays a press and lift with no click.
- A tap that lands while background work is running waits for it, and the owner reads that wait as "didn't register".
  - Measure how long the main thread stays busy after start-up (long tasks per 2.5 s, with no touches) against main.
  - Keep each background step short: two Varieties pictures per idle step, not four.
  - Dec 22: busy time after 3 s was 2.0 s, 3× main's. Two pictures per step brought it to 1.3 s, and the busy window
    now ends at ~12 s instead of ~17 s.
- Explore at 320px: check every two-up chip row for wrapped labels (In season's "Harvest now" broke onto two lines).
  Shrink the label with the screen below the width where it wraps. Leave wider screens untouched (`mapchips.cjs`).

### First-time clicks (Dec 22, third round)

- Measure a first click on a freshly started app at 4× CPU, a few seconds after start, before warming has reached the
  page. Use 3–5 runs and take the median: one run swings ±100 ms because background work lands at different moments.
  Never run two measurements at once (they share the CPU), and don't wait on a process with `ps | grep name` from a
  command whose own text contains that name: it waits forever.
- Find why the browser restyles with a trace that records invalidations
  (`disabled-by-default-devtools.timeline.invalidationTracking`). It names the JS line behind each big restyle.
- An inherited value set from script restyles every element under where it's set. Custom properties (`--x`) count as
  inherited. Set it on the one element that reads it.
  - The coffee page set `--hd-h` on `#vd-in` and restyled all ~300 elements a second time as it opened.
  - That rule was overridden by a `!important` margin anyway.
  - Opening a coffee went from 500 to 217 ms of lost frames at 4× (main 184).
- Country flags are ready-drawn WebP pictures (`tools/flags.cjs`; `@l` for the large Origins ones). As SVGs each was a
  small document the browser parsed and styled on the main thread the first time it showed: 2,500 elements on a first
  Origins visit. Share cards still draw from the SVGs (canvas). After adding or changing a flag SVG, run
  `node tools/flags.cjs`, and keep `sw.js` FLAGS listing all three files.
- A long list in a sheet holds what's below the first screen: the coffee picker marks tiles past row four `vdh` (not
  drawn while the sheet slides in, then each as it comes near). 1,250 → 717 elements styled on the tap.
- A first page visit skips its off-screen strips as whole rows (`cvShow`, measured size), never single cards in a strip.
- Don't move work out of a page's slide into the moments after it. On a phone the slide runs on the graphics chip,
  so main-thread work during it barely shows. Work after it lands on the first scroll, which the owner reads as "way bad".
  - Dec 22: Varieties' family building moved past the slide. Scrolling right after opening it went from 51 to 167 ms of
    dropped frames at 4×, and the owner reported performance "way bad". It's back to building during the slide.
  - First Explore visits skip off-screen rows (`cvShow`). After any page slides in, `cvDrawIdle` (in `swap`) draws
    every block that page still skips (`content-visibility:auto`: Explore rows, Recipes groups, Beans cards) in quiet
    moments (`pageIdle`), ~8 ms of blocks at a time, with the same containment so nothing moves. Left to draw as you
    scrolled to it, a whole Processes row (~1,000 parts) landed in the scroll. `tests/e2e/idledraw.cjs` guards it.
  - It finds the blocks from the stylesheet's own rules (`cvSel`, read in batches after start-up), never by reading the
    style of every element: `getComputedStyle` inside a skipped block forces that block's style (Chrome warns "Rendering
    was performed in a subtree hidden by content-visibility"). Doing that on each page show cost 364 ms on Beans at 4×.
  - One block a moment is too slow (a scroll comes ~0.7 s after opening), and so is spending a moment on a block that's
    already drawn. Families let go later become skippable after the first pass, so it looks again while any are held.
  - Lost frames in the 1.2 s after a tap (`firstclick`) overstate a slide's stutter: they count main-thread frames
    that a phone's compositor hides. Always measure scrolling straight after a first visit too
    (`node tools/firstscroll.cjs PORT`: page opened, then scrolled 2 screens a second for 3 s), on both builds.
  - The cloud machine can change speed mid-session (Dec 23: the same build went from 1 to 500 ms). Only compare builds
    run alternately in the same few minutes (serve the older one from a worktree), never against earlier numbers.
  - A row grows to its tallest card. A row on the screen finished a frame late moved everything under it by a pixel as
    the page settled (`navendpop` caught it). Check the last frame of the motion against the page at rest.
- What did not help, so don't redo it: holding a strip's later cards with `display:none` and showing five a frame after
  the slide (Processes, 5-run A/B: 317 vs 300 ms, no gain). The big cost there is a whole family's row drawn by
  `content-visibility:auto` as it comes near.
- Unbucketed rules aren't the cost: Blink files `:where(.x)` under its class (600 such rules cost nothing in a
  1,200-element bench). Only a rightmost `:is(a,b)` with several parts is checked against every element.

## Commit, push, APK

0. The owner's rule: commit and push only after the related tests and the full suite pass, even if a hook asks sooner.

1. Build, run the related tests, and look at the screenshots.
2. Commit with a plain-English message describing what the owner will notice.
3. Push to the working branch.
4. The `apk` check in `android.yml` builds the test APK. Watch it with
   `gh api repos/MaherAlShokry/brew-bench/commits/<sha>/check-runs` (REST only; GraphQL is blocked).
5. Wait for every check, the `tests / e2e` shards included, before reporting: a CI-only failure (different fonts and
   speed) is still a real bug. When it's all green, give the owner the link:
   https://github.com/MaherAlShokry/brew-bench/releases/download/test-build/brew-bench-test.apk

## Talking to the owner

- Write short, plain-English replies.
- Name each screen by what the owner sees (for example "Log a brew sheet"), not by class names.
- List what changed, show the screenshots, and say plainly what you didn't do or what still fails.
- When they send a numbered list of asks, answer item by item using the same numbers.
- When they send a recording, extract its frames (`ffmpeg -i rec.mp4 -vf fps=10,scale=270:-1 f%03d.jpg`) and study
  the edges and the first frames after each tap before guessing a cause. Say what you saw, frame by frame.
- Don't claim something is fixed until you've seen it fixed in frames or measurements. Say what only the phone can show.
- Don't end a reply with a list of what's still behind or still open while work remains: keep going until it's done
  (see "Finish the task" above).

## Security

For anything touching auth, sync, sharing links, uploads or user input that gets rendered, also follow the
`vibesec` skill in `.claude/skills/vibesec`.
