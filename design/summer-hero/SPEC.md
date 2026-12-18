# Summer light: the Explore hero card is still too light

**Found while verifying #374** on build 1ce2322: a sweep of every screen in all four seasons, light and dark, at 360 px. Everything else passes.

## The problem
Explore's "Today in coffee" hero (`.today.xhero`) mixes the season's `--cherry` through its own `--hm` (52% × .8), not through `--feat-m`. So #374's summer fix (`--feat-m` 40%) didn't reach it. In summer light it stays a mid brown, and the "Did you know" card on it misses:
- "Did you know" label (gold): **4.21:1**
- the fact text (cream 74%): **4.39:1**

## The fix
Summer light only: `--hm: 40%` on `#explore #explore-in .xhero`. The effective mix becomes 32%, the same shade as the other summer dark cards after #374. The other seasons and dark mode are unchanged.

## Checked
Summer light, 360 px: Explore and Settings show no text below 4.5:1 with `mock.css`. The gold labels stay gold.

![before | after](before-after.jpg)
