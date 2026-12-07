# Handoff · golden-angle

Updated 7 Dec 2026, after the open-issue sweep (after S11, S12 and PRs 27 and 28).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens); the log-scale precision ladder and table; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; and "Add a construction" (with a Submit a construction link). An Export row under the figure: Print sheet, Copy SVG, Copy GeoGebra commands. Twelve ranked constructions (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and a group "Earlier drawings" (P1–P5). `node tools/validate.mjs` checks all data files and runs in CI.
## S11
- `js/export.js` (pure, shared with the validator): `svgDocument(c)`, `geogebraCommands(c)`, `ggbNum`, `ggbNames`. Export row `.export` under the figure (`#export-print`, `#export-svg`, `#export-ggb`, `#export-status`); `#print-sheet` is filled by `buildPrintSheet()` in app.js on `beforeprint`, and `@media print` hides everything else. All three use `view()` (the ×10 drawing when on) and the default convention, whatever the math switch says.
- GeoGebra: one command per draw item; meetings use `Intersect(a, b, (x, y))` (starting point); segments, rays and arcs in a meeting get a hidden whole line or circle (`whole_n`) because the page meets them as whole curves; names like `A1`, `e`, `x=1` are renamed. Forms checked against the manual, not run in GeoGebra.
- `tools/ggb-replay.mjs` replays the commands; `tools/validate.mjs` fails if they miss the page's angle for any construction (also ×10) or the SVG has a bad number. Documented in `docs/adding-a-construction.md` ("Export").
- Phase 4 audits (NVIDIA, OpenRouter free): two small fixes; the other notes were dismissed after checking.
## Issue sweep
- Triangular grid (I8): the y ticks sit on the rows and read in √3/2 steps (5√3, 10√3…), in the math view on the horizontal axis; the lines are stronger in dark mode. `js/figure.js` and `css/style.css` copied unchanged to nine-square.
- The header links to Nine Square, and the footer and README link its live page.
- Already settled, closed in the ledger: I1 (repo live), I3 (×10 drawing of C), I4 (triangular grid is background only), I5 and I6 (each session uses a fresh branch), I7 (GDI 9971 and the pentagram are credited), I9 (`rankOf` is set for the ×10 drawing).
## Earlier
S16 added the triangular grid switch (`#tri-grid`) and the `#packing` note. S9 added L3, F, G, the `group` field ("Earlier drawings" P1–P5), `fmtAccuracy` and the accuracy lines on the ladder. See `git log` for detail.
## Known problems
- The GeoGebra commands have not been pasted into GeoGebra itself (I10); this cloud session cannot reach geogebra.org.
- Point labels can overlap where points sit close together (F near the bottom of the circle, B near (0, −10), A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom. Math view: step captions still say "upward axis".
- Pentagram: credited to Johannes Memmer; Freitas 2021's Almada Negreiros pentagram (137.40°) not compared step by step.
- Lattice rule (docs/adding-a-construction.md): convergents of tan(180° − G) with error under 0.02° only. L4 (120, −131) and L5 (3133, −3420) were added; multiples of L1 and non-convergents such as (199, −217) are left out. Submissions use the same rule.
## Next
S13 (release v1.0, owner): check the page on a phone and a computer, try one construction's GeoGebra commands in GeoGebra (I10), then tag v1.0.
