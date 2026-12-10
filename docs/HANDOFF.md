# Handoff · golden-angle

Updated 10 Dec 2026, after S17 (browser smoke test in CI, PR 35), on top of the 8 Dec chat-edits pass.

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero (slider, Reset to G, and a Replay button that restarts the seeds' fade-in; hidden with reduced motion); "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens, ×10 drawing of C, math-convention and triangular-grid switches, Export row); the log-scale precision ladder and table, with a static top-8 table for readers without JavaScript; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; and "Add a construction". Twelve ranked constructions (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and a group "Earlier drawings" (P1–P5). `node tools/validate.mjs` checks all data files and runs in CI.
## S17 (10 Dec)
- `tools/smoke.mjs` (one file, serves the root itself) runs in a new `browser` job in `.github/workflows/validate.yml`; Playwright is pinned to 1.63.0 there only (`npm install --no-save`). It checks: clean load (no console errors, page errors, failed requests or HTTP 4xx), picker and ranking table fill, Tab/Enter on ladder rows, Enter/Next/ArrowRight/Escape in the step player, no horizontal scroll at 375 px, and the static top-8 table with JavaScript off. Both jobs passed on PR 35.
- Local run: `PLAYWRIGHT_MODULE=<path to playwright> node tools/smoke.mjs`.
## Earlier pass (7–8 Dec)
- Triangular grid: ticks on the y axis now sit on the rows (√3/2 of a step apart) and read exactly (`25√3`); the slanted lines get stronger colours, mostly for dark mode (`--grid-tri-*`). The grid also stays centred in the math view.
- Exact numbers in the data: coordinates, `radius` and line `x`/`y` take text such as `"5√3/2"` or `"sqrt(172)"` (`exactValue` in geometry.js; the ×10 drawing, the hover title and the GeoGebra export follow). Format in docs/adding-a-construction.md ("Exact numbers"); the validator self-checks the reader.
- Wording: the "Can a construction be exact?" aside, the trisecting heading and text, and the hero's "Next" line now report the impossibility as the paper's argument; the 3° sentence now says that whole-degree angles are multiples of 3° and that halving gets closer to 137.5° without landing on it.
## Chat edits (8 Dec)
- Precision chart: the accuracy lines are no longer a fixed list. `accuracyLevels(minError, narrow)` in `js/ladder.js` makes one line per extra nine (99%+, 99.9%+, …) up to the level the most precise construction reaches, and no further, so a finer submission adds its own lines and no dashed line sits beyond the finest dot. Now up to 99.9999999%+ (L6). On a phone every second level is kept, counting back from the finest. `tools/validate.mjs` checks the rule.
- "See steps to construct" (and every other change that hides the lens): in the wide layout `keepFigureInView()` in `js/app.js` brings the figure back on screen with the least scrolling, so the page no longer lands in the next section when the lens collapses. The narrow layout still holds the pressed button in place (now also for Play pressed on the Completed card).
- `.conv-toggle` ("Click to hide" / "Click to expand", under the figure) has 1rem of padding below the button.
- L2 credit now reads "the starting point in Giacomo Aureo’s reference drawing."
## Known problems
- The GeoGebra commands are checked by `tools/ggb-replay.mjs` and against the manual, but have not been pasted into GeoGebra itself.
- Narrow layout (phone, or zoom of about 250% and up): the step panel sits about 600 px below the figure, so the drawing is off screen while tapping Next. A layout change (panel above the Angle conventions block, or a sticky figure) would fix it.
- Point labels can overlap where points sit close together (F near the bottom of the circle, B near (0, −10), A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom. Math view: step captions still say "upward axis".
- Pentagram: credited to Johannes Memmer; Freitas 2021's Almada Negreiros pentagram (137.40°) not compared step by step.
- Lattice rule (docs/adding-a-construction.md): convergents of tan(180° − G) with error under 0.02° only.
- The smoke test does not cover dark mode, the lens, exports or pan/zoom.
## Next
S18 (complete static table for readers without JavaScript); S13 (release v1.0) is the owner's. New constructions go through S14.
