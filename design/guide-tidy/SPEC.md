# Guide page: match the app's design language

## Today (build 6d5e470)
- **"What does it taste like?" chips** (`#ts-chips .chip`): these are tappable buttons, but they have no fill, so they read as plain text. Every other chip in the app is a filled pill.
- **Reference tables** (The bloom, Grinders and brewers, Troubleshoot): each is one long white panel with blue link-coloured titles and stacked label/value text separated by hairlines. That's a document style; no other screen uses it.
- **Extraction lever cards:** titles are weight 600 (every other card title is 800), and the cards have dead space at the bottom.

## Spec (`mock.css`; before/after in light and dark: `ba.jpg`)
1. **Chips:** 40 px filled pills with `--surface2` fill, 999px corners and a 700 .86rem label. The selected chip (`aria-pressed=true`) is `--pop` with `--pop-ink` text, the same as the ratio presets.
2. **Reference tables:** one card per row: 24 px corners, `--surface`, 14 px padding, 10 px apart.
   - **Title:** the first cell, 800 1.05rem in ink with a 10 px `--accent` dot. This replaces the blue link colour.
   - **Values:** the other two cells side by side as `--surface2` tiles (16 px corners, 10×12 padding). The label comes from the existing `data-label`, 700 .72rem muted, above a 600 .86rem value.
   - Drop the outer panel, the header row and the hairlines.
3. **Lever cards:** 800 1.05rem titles, 16 px padding, no minimum height.
