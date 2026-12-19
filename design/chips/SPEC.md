# One tappable chip, one static tag

**Found by:** design audit of build d5446a6, 360 px light. Every chip family was measured on a live page.

## The problem
**Tappable chips** (buttons) come in four heights, three text sizes and two weights:

| Chip | Height | Text |
|---|---|---|
| Edit brew / Log a brew taste notes `.tn-c` | **26 px** | 11.8 / 700 |
| Words "Related" links `.wlinks .chip` | 32 px | 12.5 / 700 |
| New recipe step chips `.se-chip` | 32 px | 13.1 / **600** |
| History tree legend `.tleg` | 36 px, 20 px corners | 13.1 / 700 |
| Process map legend `#pm-leg button` | 40 px | 12.8 / 700 |
| Guide taste chips `#ts-chips .chip` (#367) | 40 px | 13.8 / 700 |

The taste-note toggles are the ones people tap most, and they're the smallest: 26 px, against the app's 44 px buttons and 48 px fields.

**Static tags** (labels, not buttons) vary less: 22–26 px tall, 11.2–13.1 px text, weight 700 or 800. Examples: Champion, "Day 68 · Fading", Winter, Atlas, the date pill, "In the app", "in 286 days".

## The fix
- **Tappable chip:** 40 px tall, `.82rem/700`, pill corners. Each keeps its own colours and icon. Rows already wrap with an 8 px gap, so 40 px still keeps at least 44 px between chip centres.
- **Static tag:** 24 px tall, `.75rem/800`, pill corners, text centred. Each keeps its own colours.

## Checked
The before/after images show the log sheet's taste notes, recipe steps, word links, history legend, the recipe Champion tag and the Explore card tags. Nothing wraps badly at 360 px. The log sheet note area grows about 50 px.

![1](ch1.jpg)
![2](ch2.jpg)

`mock.css` is the CSS used. In the mock, a few tags (`.rsh-chip`, `.bnc-chip`, `.wd-cat`) kept their old size because stronger rules won. Build it as two shared classes or tokens so every chip follows them.
