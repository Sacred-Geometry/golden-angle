# Handoff · golden-angle

Updated 7 Dec 2026, after S10 (merged, PR 22).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; "Φ and φ" (calipers, golden circle); the constructions explorer (picker, SVG figure with pan and zoom, info panel, step player, precision lens); the log-scale precision ladder and table; "Can a construction be exact?" with three exact tools and "Trisecting in stages"; and "Add a construction" (with a Submit a construction link). Twelve ranked constructions (A, L3, L5, E, B, L1, C, F, G, L4, D, L2) and a group "Earlier drawings" (P1–P5). `node tools/validate.mjs` checks all data files and runs in CI.

## S10
- `.github/ISSUE_TEMPLATE/construction.yml`: issue form labelled `construction` (steps in plain words, claimed angle, drawing, credit wanted, permission box). The page's `#contribute` section links to it (`?template=construction.yml`); README and CONTRIBUTING point to it, and say pull requests are welcome.
- `docs/adding-a-construction.md`: new section "What happens to a submission" (read, check with the validator and the lattice rule, decide, add by pull request; sources reported as the source's claim).
- Checked at 375 px and 1200 px: link opens in a new tab, no console errors, validator passes. The form itself can be seen only on GitHub once the file is on `main`.

## S16
- Triangular grid switch (`#tri-grid`, `Figure.setTriangular`) under the figure, next to the math-convention switch. Lines at 0°, 60°, 120°; node spacing = the square grid's step; follows the math convention. Background only: data, angles and lens unchanged.
- New section `#packing` ("Hexagonal packing and the triangular grid"): Gauss, Thue 1910 and Fejes Tóth 1940 are reported as the sources of the densest-packing result (π ÷ √12 ≈ 90.7%); the golden angle as best packing is reported as the phyllotaxis literature's claim, not proved here. Units stated (degrees; length units of the drawing).
- Checked at 375 px and 1200 px, light and dark: keyboard Space toggles the switch, no console errors, validator passes.

## Earlier
S9 added L3, F, G, the `group` field ("Earlier drawings" P1–P5), `fmtAccuracy` and the accuracy lines on the ladder. See `git log` for detail.

## Known problems
- Triangular grid: y tick labels sit at multiples of the label step, not on the rows (√3 ÷ 2 apart); the grid is faint in dark mode.
- Point labels can overlap where points sit close together (F near the bottom of the circle, B near (0, −10), A's U and T); zoom separates them.
- The exact-tool figures have no pan or zoom. Math view: step captions still say "upward axis".
- The `construction` label may not exist yet in the repo; GitHub creates it from the form only if it does, so check it once.
- Pentagram: credited to Johannes Memmer; Freitas 2021's Almada Negreiros pentagram (137.40°) not compared step by step.
- Lattice rule (docs/adding-a-construction.md): convergents of tan(180° − G) with error under 0.02° only. L4 (120, −131) and L5 (3133, −3420) were added; multiples of L1 and non-convergents such as (199, −217) are left out. Submissions use the same rule.

## Next
See `docs/BUILD-PLAN.md`: S11 (export), then the audits before the Pages release (S13).
