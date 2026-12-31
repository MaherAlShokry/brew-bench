# Good to know: one small card in a full-height sheet

**Today.** Settings › Good to know opens a full-height sheet that shows one 290 px tip card, a peek of the next, five dots and
"Got it". The lower 40% of the sheet (about 290 px at 360) is empty paper, and four of the five tips are hidden behind a sideways
swipe that nothing invites. The icon sits in a 64 px ring above the title, apart from the words, and the title breaks badly
("Changed your mind? Tap / Undo").

**Proposed: the five tips as one list.**
1. `.gk-tips` becomes a vertical stack: `flex-direction:column; gap:8px`, side padding as the sheet's other cards (10 px from
   the sheet edge, so the cards line up with the title's left edge at 20 px). No sideways scroll, no snap, no dots (`.gk-dots` goes).
2. Each `.gk-tip` card (same surface, corners and shadow as today) is a two-column row: `grid-template-columns:56px 1fr;
   column-gap:14px; align-items:start; padding:12px 14px`. The icon ring (`.gk-pl`) shrinks from 64 to 56 px and sits beside its
   title; the title (`--h-card`, 800) and text (`--fs-sm`, `--muted`) are left-aligned in the second column.
3. "Got it" stays the sheet's main button after the last tip (as today, `--accent`, tick on the disc in `--esp2` per #478).
4. The sheet's height now comes from its content; at 412 it nearly fills the screen, at 320 it scrolls a little.

**Copy (small):** title "Changed your mind? Tap Undo" keeps a no-break space between "Tap" and "Undo" so the last word never
stands alone (the #481 rule).

**Why:** no empty half-screen, everything readable at a glance, and the icon sits with what it describes. This is a list of
sentences, so it stays left-aligned (tried.md: "cards of sentences and list rows stay left").

Checked: light/dark, 4 seasons, 320/360/412 (house look: after-house.png).
