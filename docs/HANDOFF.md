# Handoff · golden-angle

Updated 7 Dec 2026, after S8 and S15 (merged, PRs 8 and 10).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; a "Φ and φ" section (calipers, definitions, golden circle); the constructions explorer (ranked picker, SVG figure with pan and zoom, info panel, step player); the precision lens; the log-scale precision ladder; "Can a construction be exact?" (Freitas 2021 reported as the paper's claim) with three exact tools; and "Add a construction". Seven constructions: A, E, B, L1 (131, −143), C, D, L2 (11, −12). `node tools/validate.mjs` checks both data files, the ×10 drawing and the lens, and runs in CI.

## S6
- Step player: Play / Pause (3 s a step, `P` key, stops on any manual move), a compass while a circle or arc is drawn.
- C has a data-driven `scaled` block: a "Draw at ×10 for paper" switch (resolves I3). Any entry can add one.
- "Math convention" switch (D2): counterclockwise from +x; the figure is reflected in the line y = x (OU on +x, x vertical). Not remembered between visits.

## S7
- `js/lens-math.js` + `js/lens.js`: a lens under the figure zooms ×1 to ×10¹² at the tip of the constructed ray until the true golden-angle ray is 10 px away. Validator fails if a gap does not show within ×10¹².

## S8
- The page already had the Gelfond–Schneider paragraph (Freitas as the paper's claim) and the D2 switch, so S8 added only: a note under the figure (`.conv-note`) on both angle conventions, and links between the figure, `#phi` and `#exact`.

## S15
- `#exact` now says combining constructions cannot reach G, and has "Trisecting in stages": `data/staged-angles.json` + `js/staged.js` (table of 360° × m/(2^a·3^b), validated).

## Known problems
- Point labels can overlap where points sit close together (B near (0, −10), A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom.
- Math view: step captions still say "upward axis" and use (x, y).

## Next
S9: see `docs/BUILD-PLAN.md`.
