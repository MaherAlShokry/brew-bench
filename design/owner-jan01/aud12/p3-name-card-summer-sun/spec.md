# Coffee page name card, summer: the sun sits behind the rating

**Today.** In summer the card's scene has its sun (a disc and 8 rays) at the top right, the same spot as the card's
right column. So the sun sits behind the rating number and its beans when there is no top 5 place, and behind the
laurel when there is one. Rays cross "3½" and the empty beans, and cream text on the sun drops from 11.4:1 (on the
card) to 5.9:1. Winter's moon is already left out of this card for the same reason
(`.bd-cap>.sfx-winter .sfx-scene>circle{display:none}`). Summer's sun was not. Spring and autumn have no disc there.
`cases.png` shows the top 5, rating-only and long-name cards in summer, today and after.

**Change (one rule, next to the winter one):**
```
#vd[data-bean] .bp-hero>.bp-hon.bd-cap>.sfx-summer .sfx-scene>circle,
#vd[data-bean] .bp-hero>.bp-hon.bd-cap>.sfx-summer .sfx-scene>circle+g{display:none}
```
The palm, clouds, birds and dunes stay. The scene keeps its height and where it sits, so `dec31.cjs`'s "scene is
whole" check is unaffected. Only this card changes. The app's page header, share cards and other cards keep their sun.

**Not changed:** the card's layout, colours, laurel and rating. The owner likes this card. This only takes a picture
from behind its number.

**Mock:** `mock-3.css`. `today.png` and `after.png` are in summer (the only season it affects). The matrix covers all four.

Checked: light/dark, 4 seasons, 320/360/412
