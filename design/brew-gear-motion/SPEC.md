# Brew page, Your setup: gear panel motion, press flash and black icons

Design only. The owner's screen recording was from an old build; every issue below was reproduced on working-branch commit `7c7b54e`, and line numbers point there.

The recording was measured at 60 fps:
- **0.77 s:** the gear panel opens in one frame.
- **1.9 s to 2.4 s:** the Brewer sheet opens over about 450 ms.
- **3.7 s:** the sheet closes over about 230 ms.
- **5.9 s:** the gear panel closes in one frame.

## 1. "Brewer and grinder" (and Your coffee / Recipe) snap open and shut
**Cause.** `template.html:4276` sets `#dial .dsetup .dstep:not([open]){display:none}`. The whole `<details>` jumps from `display:none` to full height, so the glide added at `:17740` (`::details-content`) never gets to run. Tune it and everything below jump by the panel's height in one frame.

**Fix.** Let the panel itself glide in and out:
```css
@media (prefers-reduced-motion:no-preference){
#dial .dsetup .dstep{interpolate-size:allow-keywords;overflow:clip;transition:block-size .3s cubic-bezier(.2,.8,.2,1),opacity .22s ease-out,display .3s allow-discrete}
#dial .dsetup .dstep:not([open]){display:none;block-size:0;opacity:0}
#dial .dsetup .dstep[open]{block-size:auto;opacity:1}
@starting-style{#dial .dsetup .dstep[open]{block-size:0;opacity:0}}}
```
Open and close both take 300 ms, ease-out. With reduced motion, the panel snaps as it does today.
Images: `panel-before.jpg` (fully open at 16 ms) and `panel-after.jpg` (opens over about 200 ms, closes the same way).

**Watch.** When you switch from one open panel to another (gear → coffee), the old panel now shrinks while the new one grows. The JS at `app.js:1022` holds the tapped tile in place with one measurement. If the tile drifts, close the other panel without a transition: add a class for one frame that sets `transition:none`.

## 2. Dark flash on the gear halves when you tap
**Cause.** The card switches to its open colours instantly (`#dial .ds-card[aria-expanded="true"]{background:var(--pop)}`, `:4267`). The halves fade their background over 120 ms (`.dsg-t{transition:…background-color .12s}`, `:17941`). For about 2 frames you get dark halves on a pale card, and the reverse when it closes. This is the inverted flash in the video.

**Fix.** Fade the card and everything in it together:
```css
#dial .ds-card,#dial .ds-card :is(.dsg-t,.ds-pic,.ds-ic,small,b){transition:background-color .2s ease-out,color .2s ease-out,box-shadow .2s ease-out,transform .12s cubic-bezier(.2,0,0,1)}
#dial .ds-card:active{filter:brightness(.96)}
@media (prefers-reduced-motion:reduce){#dial .ds-card,#dial .ds-card *{transition:none}}
```
Keep the `.dsg-t:active` scale(.96) dip. Image: `press-ba.jpg`.

## 3. Black icons on the open tile (the "black bean")
**Cause.** An open tile draws its icons in `--pop-ink`, which is near-black on the pale `--pop` in dark mode (`:4269`, `:4422`). The bean's crease is stroked in `var(--surface)` (`:893`), which is dark too. The coffee bean becomes a solid black blob, and the brewer and grinder turn black.

**Fix.** Keep the season colour on the open tile, and draw the crease in the tile's own background colour:
```css
#dial .ds-card[aria-expanded="true"] :is(.ds-pic,.ds-ic){color:color-mix(in srgb,var(--accent) 60%,var(--pop-ink))}
#dial .ds-card[aria-expanded="true"] svg .bc{stroke:color-mix(in srgb,var(--pop-ink) 14%,var(--pop))}
```
This works in both modes. In light mode `--pop` is dark and `--pop-ink` pale, so the mix turns out a light season shade. Images: `coffee-matrix.jpg` and `tiles-matrix.jpg`.

## Checked
Dark and light; 320, 360 and 412 px; winter, spring, summer and autumn. The mock CSS is `brew-gear-motion/gear-mock.css` (with a selector-weight prefix that only the mock needs).

## Noted, not changed
- The Brewer and Grinder picker sheets rise in about 450 ms. That's longer than the 200–300 ms motion rule, but it matches the app-wide sheet motion (`bb-sheet`), so it's left for the owner to decide.
- Right after a sheet closes, the gear panel's rows paint a frame late (seen at 3.85 s). Minor.

## Follow-up (owner: "fix the things you left alone")
- **Picker sheets rise too slowly.** `template.html:18077` animates every sheet with `bb-sheet .44s`. Change it to **.30s**, keeping the same curve (`cubic-bezier(.32,.72,0,1)`), to meet the 200–300 ms rule. The close stays at .24s (`:18079`). This changes every sheet in the app, which is intended: they all felt slow in the recording.
- **Panel rows painting a frame late after a sheet closes.** Not reproduced on `7c7b54e`: picking Origami Dripper and recording every ~33 ms while the sheet closes, the rows stay painted throughout (`late-rows-current.jpg`). Fixed since the old build, nothing to do.
