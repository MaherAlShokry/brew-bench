# #222 One motion set for the whole app

Design proposal for issue #222 ("Some sections feel un-animated"). Before/after frames were recorded at 4× CPU slowdown, which is
close to what a phone draws. They come from the working branch at `4a36fca`, dark mode, winter.

## What every switch does today

| Switch | Today | Problem |
| --- | --- | --- |
| Main tabs | Page settles in from 97 %, 300 ms | The first new frame lands 220–380 ms after the tap, so half the change happens in one frame and it reads as a cut |
| Opening a page (Explore cards, Gear, Guide, Word of the day) | From 95.5 %, 360 ms | First frame 140–370 ms after the tap; a different size and length from tabs |
| Back | From 97 %, 320 ms | A third size and length |
| Sheets (recipe, Good to know, profile) | Slide up 440 ms, dim 300 ms, close 240 ms | Smooth: under 13 % of the change in any single frame. **Keep.** |
| Beans strip (Coffees → Brew log → Passport → Top 5) | 14 px sideways slide, 220 ms | Breaks the no-sideways rule. The new view is already in place on the first frame, so it reads as an instant swap (what the owner saw) |
| Gear tabs, Coffees chips, Brew log Friends | Rise 10 px **from opacity 0**, 260 ms | Breaks the no-faded-first-frame rule |
| Brew log inner tabs, Diary moment chips, Recipes filters, cup types, collections | No motion of their own | The list changes in place |
| Settings strip, and the same strip on Varieties, History, Guide, Championships, Scan | Smooth scroll to the section (about 700 ms) | Same look as the Beans strip but a different behaviour. The instant swap didn't reproduce here, so the owner should check it on the phone |
| Light / Dark / Auto, vibe, accent, season | Hard cut (99 % in one frame) | `lookSwap()` exists as the hook, but it is empty, and the Light/Dark buttons don't go through it |

## The proposed set

The easing is `cubic-bezier(.2,.8,.2,1)` (ease-out) for everything except sheets. Nothing starts below 0.85 opacity and nothing slides sideways.

| Name | Used for | Motion | Length |
| --- | --- | --- | --- |
| **Page settle** | Main tabs, opening any page | scale .96 → 1, opacity .85 → 1, origin at the middle of the visible screen | 260 ms |
| **Back settle** | Back from a page | scale 1.025 → 1 (comes in from slightly larger, so back reads differently from forward without moving sideways), opacity .85 → 1 | 260 ms |
| **View settle** | Beans strip, Gear tabs, Brew log tabs, Coffees and Diary chips, Recipes filters (the list area) | translateY(12 px) scale(.985) → none, opacity .85 → 1, origin top centre | 240 ms |
| **Sheet** | All sheets | Unchanged: slide up 440 ms on `cubic-bezier(.32,.72,0,1)`, close 240 ms | As today |
| **Look fade** | Light/Dark/Auto, vibe, accent, season, text size | The old screen fades out over the new one, using `document.startViewTransition` inside `lookSwap()`. Route the Light/Dark/Auto buttons through `lookSwap()` too. Where it isn't supported, stay instant | 200 ms |
| **Jump** | Settings-style strips | Keep the smooth scroll | As today |

**One rule for all of them: start the clock on the first frame the phone draws, not at the tap.** Today the animation starts
at the tap, the new page then takes 150–600 ms to render, and the motion is spent before anything is seen. The prototype
creates the animation paused and plays it two animation frames later.

Reduced motion (`RM()`): none of these play, as today.

## Not design, but it decides whether any of this is felt

The first new frame arrives 140–600 ms after the tap at 4× CPU slowdown (tabs 220–380 ms, the Gear page 370 ms, Word of the day
340 ms, the profile sheet 400 ms). The skill's target is 100 ms. Motion can only start once there is something to draw, so this
is the bigger half of "feels clunky". It's a speed task for dev.

## Files

- `222-beans-strip.jpg`: Beans strip before/after (Brew log, Passport).
- `222-pages.jpg`: a main tab, opening a page, and going back, before/after.
- `222-gear-tabs.jpg`: Gear tabs before (from opacity 0) and after.
- `222-check-tab.jpg`, `222-check-view.jpg`: the proposal frozen mid-motion in light and dark, all four seasons, and 320/360/412 px.
  No clipped text and no bare strip at the screen edge.
- `proto.js`: the prototype these "after" frames came from. It was injected in the test browser and is **a reference, not drop-in
  code**: it hooks `animationstart` and patches `Element.prototype.animate`. Build it properly in `src/` (the `bb-tab`, `bb-push`
  and `bb-pop` keyframes, the `.bview` animate in `beans.js`, the gear/chip animates, and `lookSwap`).

To re-check after building, record each one with `tools/cast.cjs` (Beans strip, tab, Gear page, back, Gear tabs) and compare
against these strips.
