# Handoff · golden-angle

Updated 7 Dec 2026, after S12 (merged, PR 26).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens, export row); the precision ladder and table; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; "Add a construction"; and a triangular-grid switch. Seventeen constructions: twelve ranked (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and P1–P5 under "Earlier drawings". `node tools/validate.mjs` checks all data and runs in CI.
Head tags: meta description, canonical, Open Graph and Twitter card, JSON-LD `LearningResource`. `og-image.png` (1200×630) is construction A, rendered once from `svgDocument`. The footer links the sister page, Nine Square.
## S12
- README: ranking table (hand-copied from the validator; update it when a construction is added or re-ranked) and a note on Earlier drawings.
- Fixed I9: `app.js` copies `rankOf` onto the ×10 entry. The ×10 eyebrow reads "Rank 7 of 12" (was "of undefined").
## Earlier
S11 added the export row (`js/export.js`, print sheet, SVG and GeoGebra copy) and `tools/ggb-replay.mjs`. S16 added the triangular grid and `#packing`. S9 added L3, F, G and the `group` field. See `git log`.
## Known problems
- The README ranking table and the OG image are static. Both go stale when constructions change.
- Triangular grid: y tick labels sit at multiples of the label step, not on the rows; the grid is faint in dark mode.
- Point labels can overlap where points sit close together (F, B, A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom. Math view: step captions still say "upward axis".
- Pentagram: credited to Johannes Memmer; Freitas 2021's pentagram (137.40°) not compared step by step.
- Lattice rule (docs/adding-a-construction.md): convergents of tan(180° − G) with error under 0.02° only.
## Next
See `docs/BUILD-PLAN.md`: S13 (release v1.0, owner).
