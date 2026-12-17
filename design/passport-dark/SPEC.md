# Passport pages in dark mode

## Today (build 6d5e470)
- In dark mode the passport's stamp pages (`.pp-pages`, with Stamps and Still to discover) stay light paper. `--pp-p1:#E2D4BE`, and the seasons tint it light blue in winter.
- The result is a bright panel about 1,000 px tall in the middle of an otherwise dark screen.
- Everything above it on the same page (region tiles, Next stop ticket) is dark.

## Spec, dark mode only (`mock.css`; dark 360 before | after: `ba.jpg`)
- **Paper:** `--pp-p1: color-mix(#E2D4BE 10%, --surface)`, `--pp-p2` at 7%, dot grain `rgba(255,240,220,.07)`. Keep the dotted passport texture.
- **Text:** stamp and slot names in `--crm`; counts and regions at 70% cream; section labels ("Stamps", "Still to discover") in honey `#E2B866`.
- **Stamps:** today they use `mix-blend-mode:multiply` at .92 opacity, which turns them black on dark paper. In dark mode use `normal` at full opacity, set on a cream `#EFE4D2` disc, so each stamp still looks like ink on paper.
- Light mode is unchanged.

After the change, the contrast check finds no text misses on this page in dark mode, apart from the already-filed holder line (#342 item i).
