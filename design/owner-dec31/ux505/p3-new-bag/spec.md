# A new bag of the same coffee takes three steps and starts with Finish the bag

**Problem.** Buying the same coffee again means: *Finish the bag* → *Bought again* → a form at the foot of the coffee
page → *Add the new bag*. You have to say the current bag is finished before you can add the new one, and the form at the
foot of the page breaks the "set amounts in a sheet" rule. Meanwhile the shelf tile **Bought 1×** looks like the right
button, but it only edits a count. *Finish the bag* has no Undo ("Finished: it's in the cabinet now").

**Flow change.**
- The **Bought 1×** tile becomes **New bag**, with a small line "Bought 1× so far". One tile, same place, stacked and centred.
- Tapping it opens an `askSheet`: title **A new bag**, text "This bag moves to Earlier bags.", a Roast date row,
  a Bag size stepper (250 g, step 10, 50–5000), button **Add the bag** (icon `bag`).
- Adding it keeps the coffee in Drinking now, moves the old bag under Earlier bags and adds 1 to the count.
- *Finish the bag* stays for when you really finish one, and its toast gets **Undo**.
- The foot-of-page "Bought again" form goes away (its fields live in the sheet).

**Words.** "New bag" · "Bought 2× so far" · "A new bag" · "This bag moves to Earlier bags." · "Roast date" · "Bag size" · "Add the bag".

**Sizes / colours.** Tile unchanged; small line .72 rem, 600 weight, current text colour at 62%. Roast date row: full
width, pill, `--ink` 6% fill, label `--ink`, date field `--surface` 40 px tall. Bag size label `--ink` at 70%, centred.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Same coffee, new bag (from the coffee page) | 3 + scroll to the foot form | 2 (New bag, Add the bag) |
| Undo a finish by mistake | not possible from the toast | 1 (Undo) |

**Files.** `today.png`, `after.png` (tile), `after-sheet.png` (the sheet), `matrix.png`, `mock-1.css`, `mock-1.js`.
Edit coffee and the name card are left alone (new batch coming).

Checked: light/dark, 4 seasons, 320/360/412

**Design note (review):** drop the "Bought 1× so far" line under "New bag" in the build. Subtitles on buttons are in tried.md's turned-down looks. Show the count in the askSheet's heading instead ("New bag of Guji Hambela · bag 2").
