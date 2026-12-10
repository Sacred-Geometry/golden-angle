# Handoff · golden-angle

Updated 10 Dec 2026, after S17 (browser smoke test in CI, PR 35), on top of the 8 Dec chat-edits pass.

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero (slider, Reset to G, and a Replay button that restarts the seeds' fade-in; hidden with reduced motion); "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens, ×10 drawing of C, math-convention and triangular-grid switches, Export row); the log-scale precision ladder and table, with a static top-8 table for readers without JavaScript; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; and "Add a construction". Twelve ranked constructions (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and a group "Earlier drawings" (P1–P5). `node tools/validate.mjs` checks all data files and runs in CI.
## S17 (10 Dec)
- `tools/smoke.mjs` (one file, serves the root itself) runs in a new `browser` job in `.github/workflows/validate.yml`; Playwright is pinned to 1.63.0 there only (`npm install --no-save`). It checks: clean load (no console errors, page errors, failed requests or HTTP 4xx), picker and ranking table fill, Tab/Enter on ladder rows, Enter/Next/ArrowRight/Escape in the step player, no horizontal scroll at 375 px, and the static top-8 table with JavaScript off. Both jobs passed on PR 35.
- Local run: `PLAYWRIGHT_MODULE=<path to playwright> node tools/smoke.mjs`.
## Earlier (7–8 Dec)
Triangular grid ticks and colours, exact numbers in the data (`exactValue`), the precision chart's accuracy lines (`accuracyLevels`), `keepFigureInView()` for the wide layout, wording of the impossibility notes. Details: git log.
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
