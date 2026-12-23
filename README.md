<img src="favicon.svg" width="72" height="72" alt="">

# The Golden Angle

An interactive page of compass-and-straightedge constructions of the golden angle,
**G = 360° × φ² = 360° / Φ² = 137.50776405…°**, ranked by precision. Pick a construction to see
its accuracy, then step through how to draw it until the finished angle appears.

By Giacomo Aureo. Live at https://sacred-geometry.github.io/golden-angle/. Part of
[Sacred Geometry](https://github.com/Sacred-Geometry), with the sibling pages
[Nine Square](https://sacred-geometry.github.io/nine-square/) and
[Phi Checker](https://sacred-geometry.github.io/phi-checker/).

**Notation.** Capital **Φ** = (1 + √5)/2 = 1.618… is the golden ratio; small **φ** = (√5 − 1)/2
= 0.618… = 1/Φ is its reciprocal. Used this way throughout the site and the code.

## What's on the page

- **Φ and φ**: golden-ratio calipers you can open and close (a / b stays Φ), the definitions,
  and a circle showing why the shorter arc is the golden angle.
- **Constructions explorer**: one button per construction. Each shows the angle it draws, its
  error in degrees and arcseconds, the grid size it needs, and a **See steps to construct**
  walkthrough (Back / Next / Completed) on a zoomable grid.
- **Precision ladder**: every construction's error on one log scale, with the typical limit of
  a careful pencil drawing marked.
- **Can a construction be exact?**: the impossibility argument of a 2021 arXiv paper (Freitas),
  reported as the paper's claim, and step-by-step drawings of three tools that give G exactly in
  principle (Archimedean spiral, quadratrix of Hippias, rolling the circle).

All angles are measured clockwise from the upward ray, with the vertex at the origin of a unit
grid. The page computes every angle from the construction's own geometry, so the numbers can't
drift from the drawings. Links that leave the page open in a new tab.

## Ranking

Constructions are ranked by the size of their error against G = 137.50776405…°, smallest first.
Errors are in degrees, in double precision. The table is written by `node tools/validate.mjs --write`,
and the check fails if it falls behind the data.

<!-- ranking:start -->
| Rank | Id | Construction | Angle (°) | Error (°) |
| ---: | --- | --- | ---: | ---: |
| 1 | L6 | Lattice point (6397, −6983) | 137.5077641212 | +7.1 × 10⁻⁸ |
| 2 | A | Half-angle, doubled | 137.5077637921 | −2.6 × 10⁻⁷ |
| 3 | L3 | Lattice point (3264, −3563) | 137.5077628691 | −1.2 × 10⁻⁶ |
| 4 | L5 | Lattice point (3133, −3420) | 137.5077654256 | +1.4 × 10⁻⁶ |
| 5 | E | Two lattice circles | 137.5077360155 | −2.8 × 10⁻⁵ |
| 6 | B | Square-root-of-two drop | 137.5077054753 | −5.9 × 10⁻⁵ |
| 7 | L1 | Lattice point (131, −143) | 137.5077017271 | −6.2 × 10⁻⁵ |
| 8 | C | One circle, one line | 137.5078304797 | +6.6 × 10⁻⁵ |
| 9 | H | Two lattice circles, center (13, 6) | 137.5078384061 | +7.4 × 10⁻⁵ |
| 10 | F | 7.5° plus a 7 : 10 slope | 137.5079798014 | +2.2 × 10⁻⁴ |
| 11 | G | Square root of 24 | 137.5080658117 | +3.0 × 10⁻⁴ |
| 12 | D | Two circles, radii 4 and 2 | 137.5087612902 | +1.0 × 10⁻³ |
| 13 | L4 | Lattice point (120, −131) | 137.5093647399 | +1.6 × 10⁻³ |
| 14 | L2 | Lattice point (11, −12) | 137.4895529220 | −0.018 |
| 15 | K | Slope 11√2 / 17 | 137.5390115919 | +0.031 |
| 16 | J | Slope φ + 3/10 | 137.4470112740 | −0.061 |
| 17 | L | Slope (√5 + √2) / 4 | 137.6173483717 | +0.11 |
| 18 | I | The whole-degree angle 138° | 138.0000000000 | +0.49 |
<!-- ranking:end -->

Under **Earlier drawings** the page lists five older drawings (P1–P5: the two-circle drawing (2023),
three circles, a pentagram, the Atalanta Fugiens emblem and Hunter Halo’s four circles) and ranks
them among themselves.

The page also shows a precision lens and an export (SVG, GeoGebra commands) for each construction.

## Adding a construction

Each construction is one entry in [`data/constructions.json`](data/constructions.json); no code
changes are needed. See **[docs/adding-a-construction.md](docs/adding-a-construction.md)** for
the format, then run:

```sh
node tools/validate.mjs      # checks the data and prints the ranking
python3 -m http.server 8000  # preview at http://localhost:8000
```

The same check runs on GitHub for every push and pull request.

**Not comfortable with JSON?** Use the [Submit a construction](https://github.com/Sacred-Geometry/golden-angle/issues/new?template=construction.yml)
form (the page links to it too). Steps in plain words, the angle you claim, a drawing and the
credit you want are enough; it is labeled `construction`. A maintainer turns an accepted
submission into a data entry (see "What happens to a submission" in the guide). Pull requests are
welcome as well.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page. |
| `css/style.css` | All styles (light and dark). |
| `data/constructions.json` | **The constructions.** Edit this to add or change one. |
| `data/exact-methods.json` | Captions for the "Exact with other tools" walkthroughs. |
| `js/geometry.js` | Builds a construction step by step and measures its angle. Shared by the page and the validator. |
| `js/figure.js` | Draws the figure (grid, shapes, finished angle), with pan and zoom. |
| `js/app.js` | Picker, info panel, step player; opens outside links in a new tab. |
| `js/ladder.js` | Precision chart. |
| `js/phyllotaxis.js` | Seed-spiral figure at the top, with its slider and Replay button. |
| `js/calipers.js` | Golden-ratio calipers (a true linkage) and the golden circle. |
| `js/exact.js`, `js/exact-drawings.js` | Step player and drawings for the exact tools. |
| `js/export.js` | Standalone SVG and GeoGebra commands (one `Execute` line) for the open construction (Print, Copy SVG, Copy GeoGebra commands). |
| `tools/validate.mjs`, `tools/ggb-replay.mjs` | Data check (Node 18+, no dependencies); the replay checks the GeoGebra commands. |
| `tools/smoke.mjs` | Browser smoke test (Playwright, pinned in `.github/workflows/validate.yml`): clean load, picker and table, keyboard on the ladder and step player, 375 px width, no-JavaScript table. Run: `npm install --no-save playwright && node tools/smoke.mjs`. |
| `docs/adding-a-construction.md` | Data format reference. |
| `AGENTS.md`, `CLAUDE.md`, `.claude/commands/`, `docs/BUILD-PLAN.md`, `docs/HANDOFF.md` | Session kit for coding agents (`/start-session S<n>`, `/end-session`). |

No build step and no dependencies: it is plain HTML, CSS and JavaScript modules.

## Hosting

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.

## Sources

- Pedro J. Freitas, [“The Golden Angle is not Constructible”](https://arxiv.org/abs/2101.10818),
  2021 (arXiv). The page reports its argument as the paper's claim; it has not been checked
  independently here.
- Constructions A, B, C and E were found by a computer search in Giacomo Aureo's Sacred Geometry
  project (December 2026). No earlier published source was found for A, B or C. Construction D
  refines Giacomo Aureo's earlier two-circle drawing.

## License

[MIT](LICENSE).
