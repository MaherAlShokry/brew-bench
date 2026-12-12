# Brew log: Friends brew sheet, and the Beans header strip

Design only. Checked against working-branch commit `2d240b5`. Line numbers point at that commit.

## A. Opening a friend's brew from Friends

### Today (fr-before.jpg)
- Tapping a card in **Brew log → Friends** runs `src/app.js:4851`. It switches to the History tab (`logTab('hi')`), clears History filters if needed, expands the row and smooth-scrolls about 1,000 px over roughly 1 s. The top bar slides mid-screen during the jump.
- `logTab` pushes no history entry, so swiping back leaves Brew log altogether (it lands on Beans → Coffees). The Friends tab, the person filter and the scroll position are all lost.

### Proposal (fr-after.jpg, fr-matrix.jpg)
The friend's brew opens as a **sheet over the Friends feed**. Back closes it, and the feed is still there.

1. **Open.** Tap a `[data-fopen]` card → a bottom sheet (`<dialog>`, opened with `showDlg`, so it gets a history entry). Do not switch tabs or scroll the page.
2. **Sheet head.** Small label "`<who>`’s brew · `<date>`" in the friend colour (`--wc`), the coffee name as an `h2` (the dialog's `aria-labelledby`), and a round close button on the right. A grab handle sits on top.
3. **Sheet body.** The same detail the History row shows when expanded (recipe chips, Coffee/Water/Grind/Heat, Tasted, note, flavour wheel, tags). Inside the sheet, hide:
   - the timeline line and dot (`.lgs::before`, `.lg-dot`), plus the region bar `.lg-b::before`, and remove the 56 px left padding;
   - the row title `.lg-t` and `.lg-who`, which repeat the sheet head;
   - the collapse toggle on `.lg-row`.
4. **"Show in History"**, a text button under the card: closes the sheet, then does what the tap does today (`logTab('hi')` + `LOG_OPEN(i,true)`).
5. **Close.** Use any of: swipe back or the Android back button (popstate, already handled for dialogs), ×, or tap the backdrop (× and backdrop call `history.back()` so the history stays balanced). The Friends tab, the filter chip and the scroll position stay as they were.
6. **Where you were.** On close, the source card `.lgf-b` gets a one-off accent ring pulse (0.9 s), so the eye finds the card again.

### Motion
- Open: the sheet rises `translateY(40px)→0` with opacity .85→1, **260 ms** `cubic-bezier(.2,.8,.2,1)`. The backdrop fades in over the same 260 ms.
- Close: the sheet goes back down, **200 ms**, the same curve.
- Card pulse: `box-shadow` ring in `--accent`, 0.9 s, a single run.
- `prefers-reduced-motion`: no rise, no pulse. The sheet appears and disappears instantly.

### Checked
Dark and light; 320, 360 and 412 px; winter, spring, summer and autumn. Back returned to Friends with the same filter and scroll (±10 px) every time.

### Open question for the owner
The cloned body carries **Compare / Delete / edit / share**, as the History row does today, even for a friend's brew. Suggest hiding Delete and edit when `l.by` is set. This is out of scope for the transition; flagging it only.

### How to build it (suggestion for Main code)
- Replace the body of the `#l-friends [data-fopen]` branch at `app.js:4851` with: render the row into a sheet dialog appended inside `#log` (row CSS is scoped `#log .lgs …`, so wrap the body in `.lgs`), then `showDlg(d)`. Keep the existing filter-reset path for "Show in History".
- Working prototype: `frmock.js` in this folder (inject-only, not app code). It covers the CSS for the sheet, the hide rules from item 3, the motion and the pulse.

## B. Season strip over "Your shelf" on Beans (beans-top-ba.jpg)

### Bug
A season scene strip shows behind the Beans header, on top of "Your shelf".

### Cause
- `template.html:92` collapses hidden pages to `height:0; padding:0!important`. But `template.html:4404` `#dial.fabbed,#dial{padding-bottom:28px!important}` keeps the hidden Brew page (`#dial`) 28 px tall.
- That page's strip `#dial>.pg-ssn` (absolute, `z-index:-1`, large negative inset) paints outside its page and lands above "Your shelf".
- Removing only the padding did **not** fix it. Hiding the strip did.

### Fix (verified in the mock)
```css
main section:not(.pgon):not(.under)>.pg-ssn{display:none}
```
Also scope `template.html:4404` to the active page: `#dial.pgon{padding-bottom:28px!important}` (or `#dial:not(.pgon){padding-bottom:0!important}`).
Keep `.under` so the back-swipe peek page still shows its strip.

### Checked
Dark at 320/360/412, light at 360, plus spring, summer and autumn. The header is clean in all of them.
