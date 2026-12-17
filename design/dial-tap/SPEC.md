# Brew dials: the "tap to type" value needs a 44 px target

**Found by:** design audit, 320/360/412 px, light and dark, build 6d5e470.

## The problem
On Brew, each dial's value (Grind 5.6, Water 93°, Ratio 1:15.5, Bloom 45s) is a "Tap to type a value" control. Its hit area is the bold number itself, **24 px tall** (71×24 at 320 px). The app's other controls are 44 px or more, and the − / + buttons under it are 44 px.

## The fix (no visual change)
- Make the hit area of `.knob b` at least **44×44 px** without moving anything:
  `position:relative` on `.knob b`, plus `.knob b::after{content:"";position:absolute;inset:-10px -8px}`.
- Or pad the value block (label + number) to 44 px and make that whole block the tap target.
- Keep the focus ring on the number, as now.
- The ::after must not overlap the − / + row. There is about 30 px of space between them at 320 px, so −10 px top and bottom is safe.

## Check
At 320, 360 and 412 px, `elementFromPoint` 8 px above and 8 px below each number should return the value control, not the tile.

![now](now-320.png)
