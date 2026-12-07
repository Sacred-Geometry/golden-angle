# Handoff · golden-angle

Updated 7 Dec 2026, after S6.

## State
Live on GitHub Pages from `main`. The page has: a phyllotaxis hero; a "Φ and φ" section (calipers, definitions, golden circle); the constructions explorer (ranked picker, SVG figure with pan and zoom, info panel, step player); the log-scale precision ladder; "Can a construction be exact?" (Freitas 2021 reported as the paper's claim) with three exact tools; and "Add a construction". Seven constructions: A, E, B, L1 (131, −143), C, D, L2 (11, −12). `node tools/validate.mjs` checks both data files and the ×10 drawing, and runs in CI.

## Changed in S6
- Step player: Play / Pause (3 s a step, `P` key, stops on any manual move), a compass (needle at the centre, pencil leg swinging with the pen) while a circle or arc is drawn, Back / Next / dots / arrows as before.
- Construction C has a data-driven `scaled` block: a "Draw at ×10 for paper" switch redraws it with C = (−50, 0), radius 60, line y = −10 (resolves I3). Any entry can add one.
- "Math convention" switch (D2): counterclockwise from +x. The figure is reflected in the line y = x, so OU lies along +x and x runs vertically; axes are labelled x and y. Not remembered between visits.
- All seven constructions play to Completed at 375 px; no console errors.

## Known problems
- Point labels can overlap where points sit close together (B near (0, −10), A's U and T); zoom separates them.
- Touch: one-finger drag scrolls the page rather than panning the figure; zoom buttons work.
- The exact-tool figures have no pan or zoom.
- In the math view the step captions still say "upward axis" and give coordinates as (x, y).

## Next
S7 Precision lens on the figure.
