# Handoff · golden-angle

Updated 7 Dec 2026, after S9 (merged, PR 12).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens); the log-scale precision ladder and table; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; and "Add a construction". Twelve ranked constructions (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and a group "Earlier drawings" (P1–P5). `node tools/validate.mjs` checks all data files and runs in CI.

## S9
- Added L3 (3264, −3563), F (180° − 7.5° − atan(7/10), 7.5° by three bisections, copied with the compass) and G (cos G = −(1 + √24)/8). L1, L2 and E were already in.
- New optional `group` field on an entry. Grouped entries come after the ranking, with their own heading in the picker, table and ladder, and rank among themselves (`rank`, `rankOf` in app.js). Documented in `docs/adding-a-construction.md`.
- Earlier drawings, each computed and matching the angle printed on it: Atalanta Fugiens (+0.058°), pentagram (−0.11°), Aureo's 2023 two-circle drawing (+0.28°), three circles (+0.39°), Hunter Hughes (−0.45°, supplied with the images, not in the brief).
- Atalanta: rebuilt, not just labelled. A triangle with apex 5(2 + √2) above the square's centre gives 137.566022°, equal to the labelled 137.56602° (resolves I2). It is a reading of the drawing; the outer circle is not drawn.
- Accuracy: `fmtAccuracy(error)` in geometry.js = 100 × (1 − |error| ÷ G), two significant figures of the shortfall (99.987%, 99.99999914%). Shown in the picker, the info panel and the table; the table has a note giving the formula.
- Ladder: dotted gold lines at 99%+, 99.9%+ … 99.99999%+ (error = G × (1 − p), labels alternate in height; a phone shows the first three). The scale now reaches 10° so the 99% line fits.
- Audit fixes: `scope="rowgroup"`, list-item role kept on the picker heading, `response.ok` check in `staged.js`.

## Known problems
- Point labels can overlap where points sit close together (F near the bottom of the circle, B near (0, −10), A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom.
- Math view: step captions still say "upward axis" and use (x, y).
- The pentagram is credited to Johannes Memmer (Facebook comment). Freitas 2021 reports a pentagram construction by Almada Negreiros at 137.40°; not compared step by step.
- Lattice rule (docs/adding-a-construction.md): convergents of tan(180° − G) with error under 0.02° only. L4 (120, −131) and L5 (3133, −3420) were added; multiples of L1 and non-convergents such as (199, −217) are left out. S10's submission check should use the same rule.

## Next
S16: triangular grid option and a hexagonal-packing note (`docs/BUILD-PLAN.md`).
