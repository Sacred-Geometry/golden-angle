# Handoff · golden-angle

Updated 7 Dec 2026, after S7 (precision lens, PR #5, merged).

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero with an angle slider; a "Φ and φ" section (calipers, definitions of Φ = 1.618… and φ = 0.618…, a circle showing arc b = G); the constructions explorer (picker ranked by computed error, SVG figure with pan and zoom, info panel, step player with Back / Next / Completed and a draw-in animation); the **precision lens**; the log-scale precision ladder with a table view; "Can a construction be exact?" (Freitas 2021 reported as the paper's claim) with drawings of three exact tools; and "Add a construction". Seven constructions: A, E, B, L1 (131, −143), C, D, L2 (11, −12). `node tools/validate.mjs` checks both data files and the lens, and runs in CI.

## This session (S7)
- `js/lens-math.js` (pure) + `js/lens.js` (`Lens`): under the figure, a lens at the tip of the constructed ray zooms ×1 to ×10¹², by tens, until the true golden-angle ray is 10 px from it. Scale bar in degrees and arcseconds; grey band = 0.3 mm pencil line on a ray taken as 100 mm long. It auto-zooms on selection (jumps with reduced motion), has − / + / Replay, shows only for the finished figure, and a dashed ring marks the tip on the figure.
- Clicking a ladder dot opens that construction with the lens.
- The validator fails if a construction's gap does not show within ×10¹² (A needs ×10⁷–×10⁸, L2 ×10²–×10³, depending on lens width).
- Audits: OpenRouter free (nemotron-3-ultra) gave 4 notes, 2 fixed. NVIDIA calls timed out or ran out of tokens in reasoning, so no usable notes from that side.

## Known problems
- Point labels can overlap where points sit close together (B near (0, −10), A's U and T); zoom separates them.
- Touch: one-finger drag scrolls the page rather than panning the figure; zoom buttons work.
- The exact-tool figures have no pan or zoom.
- The lens pencil comparison assumes a 100 mm ray; the page does not let you change it.

## Next
S6 Step player: the ×10 drawing of C and polish (still open; the draw-in animation already exists). Then S8.
