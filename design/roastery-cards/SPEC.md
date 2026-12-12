# Roastery cards: logos cropped, and the rating bean looks like a black blob

Design only. Checked against working-branch commit `2d240b5`. Images: `ro-ba.png` (dark 360 winter), `ro-matrix.jpg` (dark/light, 320/360/412, four seasons), `ro-pill-ba.png` (pill at 4×).

## 1. Logos zoomed in on Roastery grid cards
**Cause.** `template.html:18059` sets `.rov2 .rv-card .bcc-top>.ro-plate>img{… object-fit:cover!important}`. A wide logo (most wordmarks) fills the card height and its sides get cut off ("ARCH…", "ilič", "imson roaste"). The roastery page and the round plates are fine. They already use `.ro-plate.lg>img{object-fit:contain; width/height:var(--lfit)}` on `--lbg` (`:17701–17703`).

**Fix.** On the grid card, show the whole logo on its own background colour:
```css
.rov2 .rv-card .bcc-top>.ro-plate.lg:has(>img){background:var(--lbg,#fff)}
.rov2 .rv-card .bcc-top>.ro-plate.lg>img{inset:0;margin:auto;width:84%;height:62%;object-fit:contain}
.rov2 .rv-card .bcc-top>.ro-plate.lg.lg-fill>img{width:100%;height:100%}  /* full-bleed square logos */
```
- The 62% height keeps the logo clear of the star and the rating pill.
- `--lbg` is the colour `roLogoMeta` already samples from the logo's edge, so the card blends with the logo.
- Simplest change: edit `:18059`, keeping its selector weight, and swap `cover` for the rules above. See `ro-mock.css` for the exact selectors used in the mock.

## 2. The rating pill's bean is a solid black blob
**Cause.** The bean icon `BEAN_G` (`beans.js:1107`) is a body `.bo` plus a crease `.bc`. The global rule `svg .bc{stroke:var(--surface)}` (`template.html:893`) draws the crease in the page surface colour, which is dark navy in dark mode. Inside the gold pill (`.bcc-rate`, `:5131`; same for `#vd .rcf2-rt`, `:5677`), the crease melts into the dark bean and you see a plain blob.

**Fix.** Draw the crease in the pill colour so it reads as a coffee bean:
```css
#beans .bcc-rate svg .bc,#vd .rcf2-rt svg .bc{fill:none;stroke:#E2B866;stroke-width:1.8;stroke-linecap:round}
```
This also applies to coffee cards, which use the same pill.

## Checked
Dark and light; 320, 360 and 412 px; winter, spring, summer and autumn. Logos were tested with wide wordmarks (white background), a full-bleed square (KUF-style) and roasteries with no logo, which are unchanged.
