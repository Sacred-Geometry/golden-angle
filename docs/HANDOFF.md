# Handoff · golden-angle

Updated 7 Dec 2026, after the owner's review of the live page.

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero with an angle slider; a "Φ and φ" section (golden-ratio calipers you can open, definitions of Φ = 1.618… and φ = 0.618…, and a circle showing arc b = G); the constructions explorer (picker ranked by computed error, SVG figure with pan and zoom, info panel, step player with Back / Next / Completed and a draw-in animation); the log-scale precision ladder with a table view; "Can a construction be exact?" (Freitas 2021 reported as the paper's claim) with step-by-step drawings of three exact tools (spiral, quadratrix, rolling); and "Add a construction". Seven constructions: A, E, B, L1 (131, −143), C, D, L2 (11, −12). Outside links open in a new tab. `node tools/validate.mjs` checks both data files and runs in CI.

## Known problems
- Point labels can overlap where points sit close together (B near (0, −10), A's U and T); zoom separates them.
- Touch: one-finger drag scrolls the page rather than panning the figure; zoom buttons work.
- The exact-tool figures have no pan or zoom.

## Next
S6 Step player: the ×10 drawing of C and polish (the draw-in animation already exists).
