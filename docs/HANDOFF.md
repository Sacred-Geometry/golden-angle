# Handoff · golden-angle

Updated 7 Dec 2026, after the first build (S2).

## State
The first build is on branch `site/initial-page` (PR to `main`, with this session kit). It ships a static page: a construction picker ranked by computed error, an SVG figure with grid, pan and zoom, an info panel (angle, error in ° and ″, "1 mm off after", grid, tools, credit, "Why it works"), and a step player (Back / Next / step dots / Completed with the angle drawn, arrow keys, `#id` links). New elements draw in with a short animation (off under reduced motion). Also: a log-scale precision ladder with a table view, a phyllotaxis hero with an angle slider, and a "Why no construction is exact" section (Freitas 2021). Seven constructions: A, E, B, L1 (131, −143), C, D, L2 (11, −12). `node tools/validate.mjs` checks the data and runs in CI.

## Known problems
- Pages is not turned on yet (Settings → Pages → `main` / root) — S5.
- Point labels can overlap where points sit close together (B near (0, −10), A's U and T); zoom separates them.
- Touch: one-finger drag scrolls the page rather than panning the figure; zoom buttons work.

## Next
S5 Merge the first build with the session kit, then turn on Pages (owner, with chat).
