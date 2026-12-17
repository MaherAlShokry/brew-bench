# One main-button style for every sheet

**Reference:** the Brew page's "Log this brew" and the recipe sheet's "Start timer" dock. Mock: `mock.css`. Before/after, light and dark at 360 px: `ba.jpg`.

## What's inconsistent today (build 6d5e470)
- **Log a brew, Edit brew and the coffee sheet's Brew it** (`.lf-dock`, `.bd-dock`): an always-dark dock with a pale pill inside. In light mode this reads as a heavy black ring around a pale button, the reverse of the recipe dock and of every other main button.
- **Heights and type:** 54 px (Start timer, Got it), 56 px (Save to my log, Brew it, Sign in) and 58 px (Save recipe, Add to the gallery, Log this brew). Labels run from 14.4 to 16.8 px at weights 700 and 800.
- **Save recipe:** the icon is centred with the label; every other main button puts it on the left.
- **Got it** (tips) and **Sign in** (profile): no icon. Sign in also stays navy in dark mode, while every other main button turns light.
- **Add to the gallery:** a narrow centred pill (230 px); the other sheets' main buttons fill the dock.

## Spec
1. **Main button:** `--pop` pill with `--pop-ink` text, 56 px tall, label 1rem/800, a 44 px `--accent` icon disc on the left (padding `0 18px 0 6px`, gap 12px), full dock width. It flips in dark mode through `--pop`, as it already does on the Brew page.
2. **Docks (`.lf-dock`, `.bd-dock`, including the roastery and origin docks):**
   - Light: `rgba(255,255,255,.72)` with a 1px `rgba(255,255,255,.55)` border and `backdrop-filter: blur(14px)`, the same as `.sheet-acts`.
   - Dark: `rgba(15,28,48,.84)` with a 1px `rgba(255,255,255,.1)` border.
   - Secondary dock buttons (Cancel, `.bd-dk-d`) are white with `--ink` text in light mode.
   - The brewer art disc in Brew it stays white with `--esp2` art.
3. **Icons for the two buttons that have none:** Got it gets the `ok` check, and Sign in gets a person icon. The mock draws them with CSS; in the app, use the house line icons.
4. **Add to the gallery** gets `width:100%`.
