# Brew page result strip (#minires): stays while you work, and a clearer look

Design only. Checked against working-branch commit `7c7b54e`.

## 1. Keep the strip down once the verdict has scrolled away
**Today.** `app.js:7332` shows the strip only while the verdict is out of view **and** the setup, knobs or tune card is in the middle band of the screen (`rootMargin:'-140px 0px -35% 0px'`). It hides as soon as "In the cup", the flavours or the recipes reach the middle. Scrolling up and down makes it slide in and out, which is what the recording shows (gone from 4.3 s to 5.3 s, then back).

**Proposal.** Show it whenever the verdict is out of view, and hide it only when the verdict comes back (or you leave the page). Drop the `zones` observer and keep the verdict one:
```js
const upd=()=>{const on=vdOff;if(on===shown)return;shown=on;…}
```
(`mr-mock.js` is the prototype: the same verdict observer, without the zones.)

## 2. A clearer strip
- **Spacing:** padding `calc(var(--mr-top) + 10px) 14px 28px 20px`. The text gets air under the top bar, so the bar's lower edge no longer cuts into the button as it did in the screenshot. The gauge gets its own 28 px foot.
- **Start** becomes a labelled pill instead of a bare circle: 40 px tall, "▶ Start", background `--accent-ink`, text `--paper`. Contrast passes in light summer (the plain `--accent` with white text failed there).
- **Gauge:** a 4 px rounded track (`--ink` 10%) with the sweet zone in the season colour (`--accent` 55%, was `--honey` in every season). The dot is 14 px in `--accent` with a 3 px `--paper` ring and a soft shadow, and glides 300 ms when the result changes.
- **Motion:** slides down in 260 ms `cubic-bezier(.2,.8,.2,1)` and fades in 200 ms. Reduced motion: no slide, no glide.
- Exact CSS: `mr-mock.css`.

Images: `mr-ba.jpg` (before/after while scrolling through the page: the strip now stays to the end) and `mr-matrix.png` (dark/light, 320/360/412, four seasons).
