# After a brew, the big button starts over; saving and the taste question are hidden

**Problem.** When the timer finishes, the dock's big pill (`#tm-go`) reads **Start again**; saving is the small round
✓ (`#tm-skip`, "Log this brew"). One thumb tap on the obvious button throws the brew away and restarts the clock. The
rating sits under a full-size finished clock, and *How did it taste?* (`.tm-taste`) is two screens down, under the
drawdown question, behind the dock. The *Next time* card that comes from it ("the Brew page starts here next time")
is the best part of the finish, and most people will never see it.

**Flow change.**
- Finished state only: the big pill becomes **Save this brew** (tick icon, coffee name as its small line), the round
  button becomes **Start again** (play triangle). Nothing changes while the timer runs.
- The finished clock shrinks from full size to 150 px so the stars and notes start in the first screen.
- Order under it: stars + notes → How did it taste? → Next time → drawdown ("How did it drain?") last.

**Words.** "Save this brew" (pill), small line = coffee name (as today's `data-sub`). "Start again" moves to the round
button's label/aria. Toast after saving unchanged: "Saved to your brew log · Open".

**Sizes / colours.** Dock unchanged in size. Tick: stroked, 2.6 px, drawn in the pill's icon colour (the same colour the
play triangle uses today). Ring 150 × 150 px, centre scaled 0.62. Sheet pulls up 8 px. All colours from the existing dock tokens.

**Taps.**
| Journey | Today | Proposed |
|---|---|---|
| Rate and save | 2 (star, small ✓) | 2 (star, big Save) |
| Answer the taste question | 2 screens of scrolling, then 1 | 1 screen of scrolling, then 1 |
| Restart by mistake | 1 tap on the big pill | needs the small round button |

**Files.** `today.png`, `after.png`, `after-scroll.png` (taste pad now one scroll down), `matrix.png`, `mock-1.css`, `mock-1.js`.
At 320 px the pill's small line hides (as it does today).

Checked: light/dark, 4 seasons, 320/360/412
