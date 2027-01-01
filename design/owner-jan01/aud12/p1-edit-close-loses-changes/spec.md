# Edit coffee: × throws away your changes without a word

**Today.** On Edit coffee (and Add a coffee), × is labelled "Cancel". After changing the name, rating, notes or anything
else, one tap on × closes the page. The changes are gone: no question, no toast, no Undo. × sits in the top corner,
where the thumb also goes to close everything else, so it is easy to hit after a long edit. Save is at the foot.
(`today.png`: name changed, then the coffee page after ×, with the old name.)

**Change (behaviour only; the page's look stays as it is).**
- When the page opens, note what its fields hold: inputs and selects, picked chips, rating, roast, notes.
- On × (and on Back or an edge swipe, which leave the page the same way): if nothing changed, close as today. If
  something changed, open the house `askSheet`:
  - title "Discard your changes?"
  - text "What you changed on this coffee won’t be saved."
  - buttons `cancel:'Keep'` and `ok:'Discard'`, `danger:true` (trash icon on its disc, like Remove this calendar?)
- Keep: the sheet closes and the editor stays where it was, with the changes. Discard: the editor closes, as × does today.
- Add a coffee: ask only once something has been typed or picked. Saying nothing about an empty form is right.
- Save changes and its "Saved" toast stay as they are.

**Words.** "Keep" and "Discard" fit on one line each in the two buttons at 320 px. "Keep editing" wrapped to two lines
at 320, so it was left out. Sentence case, no "?" on the buttons.

**Why not a toast with Undo.** `toastAct` would need the whole draft to be kept in memory to bring it back. A
question before leaving is a smaller change, and the sheet is already used for every "are you sure".

**Mock.** `mock-1.js` (runs after `openBeanEditor`; catches × in the capture phase). The sheet is the app's own
`askSheet`: its frosted blur doesn't draw in the headless browser, so text behind it shows through in these pictures.
On a phone it is frosted.

**Where:** `openBeanEditorNow` in `src/beans.js` (× is `.vd-close` in its `.bf3-head`). Back steps go through the
opener list, so the same check belongs in the back path for this page.

Checked: light/dark, 4 seasons, 320/360/412
