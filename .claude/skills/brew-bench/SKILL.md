---
name: brew-bench
description: House rules, design language and workflow for the Brew Bench coffee app (PWA + Capacitor Android test APK). Use this skill for any change in this repo — UI, styles, animation, content, performance, tests, commits, pushes, APK builds — and whenever the user reports a visual bug, asks for a redesign, a new section, an audit ("check everything"), or asks for the APK, even if they don't say "design" or "rules".
---

# Brew Bench

The owner reviews every change on their Android phone from the test APK and from screenshots. They care most about
three things: the app looks like one designed product, every interaction feels smooth and alive, and nothing they did
not ask to change gets changed. Work so that each round can be judged from screenshots and the APK alone.

## Release safety (read first)

This work must never reach the main app.

- Push only to the session's working branch (currently `claude/fervent-brown-l3j4y9`). Never push to `main`.
- Never merge, close or mark ready the draft PR (maheralshokry/brew-bench#204), and don't open new PRs unless asked.
- `site.yml` deploys the public site from `main` only, so staying off `main` keeps the live app untouched.
- `android.yml` builds on every branch and publishes `brew-bench-test.apk` to the `test-build` release. That is the
  separate "Brew Bench Test" app, which is fine to update. Never create or edit any other release.

## Design language

Keep every screen in one visual system. When something "doesn't look like the design language", it usually broke one
of these rules:

- **Font:** Bricolage Grotesque everywhere.
- **Palette:** espresso, cream and honey. Use the CSS tokens in `src/template.html` (`--honey`, `--honey-ink`,
  `--line`, …); don't hard-code colours.
- **Buttons follow the season colours.** Use the accent tokens; never hard-coded caramel or honey on a button.
- **Icons:** solid (filled), never line icons.
- **No gradients**, anywhere.
- **Sentence case** for every label, title and button.
- No subtitles on buttons or tabs unless they carry real information.
- Photos fill their card or slot: no squashing, no letterboxing, no blur.
- Cards, pills and chips reuse the shared components already in the app; don't invent one-off styles.

Every change must look right in:

- light and dark,
- all four seasons (spring, summer, autumn, winter),
- widths 320, 360 and 412 px, with no clipped text, no cut-off names, and no overlaps.

## Motion

Every action and every section animates: taps, tab switches, opening and closing sheets, expanding rows, values
changing, items arriving. Motion should be quick, calm and consistent (roughly 200–300 ms, ease-out), never a hard
cut and never janky.

- Respect reduced motion with `RM()` (OS setting or `data-motion="reduced"`).
- `src/app.js` already has generic rules: a swap-in animation for tab clicks and a FLIP size animation for
  `[aria-expanded]` and `.cw-h` clicks. Build on them rather than adding per-element hacks.
- Prefer transform and opacity. Avoid `:has()` on big containers such as `#vd`; it restyles the whole page on Blink.
  Toggle a class instead.
- Speed target: no tap freezes for more than about 100 ms at 4× CPU slowdown.

## Don't touch what's done

If the owner said something is perfect, or didn't ask about it, leave it alone. Make changes narrowly and check
the screenshot after them against the screenshot before.

## Build

- Edit sources in `src/` (`template.html`, `app.js`, `beans.js`, `advent.js`, `wheel.js`, `data/…`).
- Never hand-edit `index.html`. Rebuild with `python3 tools/build.py`, which also runs `tools/cssbucket.py`.
- Late CSS overrides go just before the **last** `</style>` in `src/template.html`. They gain specificity through
  `:root` chains, matching the existing overrides.
- Never define a `@keyframes` name twice; `tests/e2e/keyframes.cjs` fails on duplicates. Check with `grep` first.

## Tests

- `tests/run.sh name1 name2` runs the Playwright tests in `tests/e2e/*.cjs` against `http://localhost:8099`.
  - It starts the server if needed. If the server died, restart it with
    `setsid nohup python3 -m http.server 8099 &`.
  - Output arrives at the end. Passing tests are listed in `tests/e2e/out/timings.txt`.
- Run the tests related to what you changed, plus `keyframes`, before every commit.
  - If a test fails only under parallel load, rerun it alone before calling it flaky.
  - Never skip or weaken a test to get green.
- For a new behaviour, add or extend a test in `tests/e2e/`. Copy the `ok(name, cond, extra)` style that prints `ok`
  or `FAIL`.

## Screenshots: always show them

After any visual change, take screenshots and send them to the owner:

- before and after;
- the affected screen in light and dark, plus any season that matters;
- at 320 px whenever text could clip.

Use Playwright with `deviceScaleFactor: 2` and tile several shots into one contact sheet. For motion, record the
sequence frame by frame (or as a short video) and check it yourself before sending.

## Commit, push, APK

1. Build, run the related tests, and look at the screenshots.
2. Commit with a plain-English message describing what the owner will notice.
3. Push to the working branch.
4. The `apk` check in `android.yml` builds the test APK. Watch it with
   `gh api repos/MaherAlShokry/brew-bench/commits/<sha>/check-runs` (REST only; GraphQL is blocked).
5. When it's green, give the owner the link:
   https://github.com/MaherAlShokry/brew-bench/releases/download/test-build/brew-bench-test.apk

## Talking to the owner

- Write short, plain-English replies.
- Name each screen by what the owner sees (for example "Log a brew sheet"), not by class names.
- List what changed, show the screenshots, and say plainly what you didn't do or what still fails.
- When they send a numbered list of asks, answer item by item using the same numbers.

## Security

For anything touching auth, sync, sharing links, uploads or user input that gets rendered, also follow the
`vibesec` skill in `.claude/skills/vibesec`.
