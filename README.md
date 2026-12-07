# The Golden Angle

An interactive page of compass-and-straightedge constructions of the golden angle,
**G = 360° × φ² = 360° / Φ² = 137.50776405…°**, ranked by precision. Pick a construction to see
its accuracy, then step through how to draw it until the finished angle appears.

By Giacomo Aureo. Live at https://sacred-geometry.github.io/golden-angle/. Part of
[Sacred Geometry](https://github.com/Sacred-Geometry).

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
- **Can a construction be exact?**: the published impossibility argument (Freitas 2021),
  reported as the paper's claim, and step-by-step drawings of three tools that give G exactly in
  principle (Archimedean spiral, quadratrix of Hippias, rolling the circle).

All angles are measured clockwise from the upward ray, with the vertex at the origin of a unit
grid. The page computes every angle from the construction's own geometry, so the numbers can't
drift from the drawings. Links that leave the page open in a new tab.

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
credit you want are enough; it is labelled `construction`. A maintainer turns an accepted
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
| `js/phyllotaxis.js` | Seed-spiral figure at the top. |
| `js/calipers.js` | Golden-ratio calipers (a true linkage) and the golden circle. |
| `js/exact.js`, `js/exact-drawings.js` | Step player and drawings for the exact tools. |
| `js/export.js` | Standalone SVG and GeoGebra commands for the open construction (Print, Copy SVG, Copy GeoGebra commands). |
| `tools/validate.mjs`, `tools/ggb-replay.mjs` | Data check (Node 18+, no dependencies); the replay checks the GeoGebra commands. |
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
