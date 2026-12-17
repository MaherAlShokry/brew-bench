# Two-tier heading scale

Measured at 360 px on build 6d5e470.

## Today: the same role in five sizes
- **Section headings:**
  - 17.9 px: Brew "Likely in the cup" / "Reach the sweet spot", Explore `xrow-h`
  - 18.4 px: Recipes / Coffees `.rh`, History / Champions `.sec`
  - 18.9 px: Flow `.fph`
  - 19.5 px: Log a brew `.lf-sh`
  - 20.0 px: Recipe sheet `.rp-h`
  - 20.8 px: Brew `.dsec h3`, Scan, Guide, Recipe editor
  - 21.6 px: Settings `.rh`
- **Group headings** (families, regions, word groups): 17.3 px for Map, Variety and Words; 18.9 px for Techniques families.

## Spec
- **Tier 1, section heading:** `1.3rem/800`, line-height 1.2, letter-spacing −.01em. Selectors: `h3.rh, h3.xrow-h, h3.sec, h3.fph, #o-cup>h3.o-k, .oplan>h3.o-k, .lf-sh, .rp-h, .re-h`. The Brew page `.dsec h3` is the reference.
- **Tier 2, group heading:** `1.1rem/800`, line-height 1.25. Selectors: `h3.vfam-h, .ofam>h3, .wgroup>h3, .pfam>h3`.
- Keep each page's marker as it is (number disc, icon disc, colour dot). Only size and weight change.
- **Page header:** Explore subpages (Map, Varieties, Processes, From seed to cup, Techniques, Flavour wheel, Coffee words, History, Champions) and Settings subpages (Gear, Guide) have no eyebrow line, unlike the tab pages ("Brew something", "Your shelf", "Make it yours", "The world of coffee"). Add an eyebrow naming the parent ("Explore", or "Settings") above each subpage title, styled like the tab pages.

Images: `hb1.jpg` and `hb2.jpg` (before | after, light 360).
