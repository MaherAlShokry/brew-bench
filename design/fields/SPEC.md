# One text-field shape

## Today (build 6d5e470, 360 px)
- **Search fields** (Recipes, Coffees, Brew log, Varieties, Processes, Techniques, Words): 48 px tall, 16 px corners. This is the reference.
- **Recipe editor:**
  - Name, Tip and Credit are 44 px, but the Brewer select is 48 px, so heights differ inside one form.
  - My #334 spec asked for 50 px.
  - Step inputs are 38 px; they're inline and stay as they are.
- **Scan form fields:** 44 px.
- **Log a brew, "Or type its name"** (`#l-coffee`): 52 px, with fully round 999 px corners.
- **Taste-note search** (`#tn-q`): 46 px, transparent with a 1 px border; every other field is filled.

## Spec
- Every single-line text field and select is 48 px tall, with 16 px corners, a filled background (`--surface2` in sheets, white on the page as today), no border, and 600 1rem text.
- This replaces the 50 px in #334, so one number fits the whole app.
- Selectors in `mock.css`: `#re-name, #re-tip, #re-by, #re-b, #s-name, #s-roaster, #s-origin, #s-process, #s-variety, #l-coffee, #tn-q`.
- Text areas keep their heights but use the same 16 px corners. The log notes area is 20 px today; change it to 16.

Before/after: `ba.jpg`.
