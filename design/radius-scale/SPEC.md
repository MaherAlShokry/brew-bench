# Corner radius scale

## Today (build 6d5e470)
`template.html` uses 11 raw card radii. Counts of `border-radius:Npx` in the template: 22px ×118, 20 ×97, 18 ×96, 26 ×80, 16 ×78, 24 ×72, 12 ×50, 14 ×49, 30 ×46, 28 ×45, plus 32 and 10. Two tokens exist (`--r-md:16px` and `--r-lg:22px`) but are almost never used. Cards that play the same role differ by a few pixels from page to page:
- 22: Brew tune card, process cards, cabinet rows
- 26: Brew setup cards, Explore hub cards, History cards
- 30: Last brew card, recipe shelf
- 32: Settings top card, Scan bento

## Spec: four steps plus pills
| Token | Value | Use | Replaces |
|---|---|---|---|
| `--r-sm` | 16px | fields, chips with corners, small inner tiles | 12, 14, 16 |
| `--r-md` | 20px | tiles inside a card (Brew `.ftile`, stat tiles) | 18, 20 |
| `--r-lg` | 24px | standard cards | 22, 24 |
| `--r-xl` | 28px | page-level hero and section containers | 26, 28, 30, 32 |
| pill | 999px | buttons, segments, pill chips | (unchanged) |

Keep 2–4 px radii on bars and markers as they are. `mock.js` snaps every element to the nearest step, and the pages read the same (`ba.jpg`, light 360). The visible change is tiny on purpose; the gain is that every new card uses one of four tokens.

**Build note:** replace the raw px values with the tokens, page by page. No look change is expected; check the Brew page first, as it's the reference.
