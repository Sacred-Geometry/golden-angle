# The Golden Angle

An interactive page of compass-and-straightedge constructions of the golden angle,
**G = 360° / φ² = 137.50776405…°**, ranked by precision. Pick a construction to see its
accuracy, then step through how to draw it until the finished angle appears.

Part of [Sacred Geometry](https://github.com/Sacred-Geometry).

## What's on the page

- **Constructions explorer**: one button per construction. Each shows the angle it draws, its
  error in degrees and arcseconds, the grid size it needs, and a **See steps to construct**
  walkthrough (Back / Next / Completed) on a zoomable grid.
- **Precision ladder**: every construction's error on one log scale, with the limit of a careful
  pencil drawing marked.
- **Why no construction is exact**: the Gelfond–Schneider argument (Freitas 2021) and three
  tools that do give G exactly.

All angles are measured clockwise from the upward ray, with the vertex at the origin of a unit
grid. The page computes every angle from the construction's own geometry, so the numbers can't
drift from the drawings.

## Adding a construction

Each construction is one entry in [`data/constructions.json`](data/constructions.json); no code
changes are needed. See **[docs/adding-a-construction.md](docs/adding-a-construction.md)** for
the format, then run:

```sh
node tools/validate.mjs      # checks the data and prints the ranking
python3 -m http.server 8000  # preview at http://localhost:8000
```

The same check runs on GitHub for every push and pull request.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page. |
| `css/style.css` | All styles (light and dark). |
| `data/constructions.json` | **The constructions.** Edit this to add or change one. |
| `js/geometry.js` | Builds a construction step by step and measures its angle. Shared by the page and the validator. |
| `js/figure.js` | Draws the figure (grid, shapes, finished angle), with pan and zoom. |
| `js/app.js` | Picker, info panel, step player. |
| `js/ladder.js` | Precision chart. |
| `js/phyllotaxis.js` | Seed-spiral figure at the top. |
| `tools/validate.mjs` | Data check (Node 18+, no dependencies). |
| `docs/adding-a-construction.md` | Data format reference. |
| `AGENTS.md`, `CLAUDE.md`, `.claude/commands/`, `docs/BUILD-PLAN.md`, `docs/HANDOFF.md` | Session kit for coding agents (`/start-session S<n>`, `/end-session`). |

No build step and no dependencies: it is plain HTML, CSS and JavaScript modules.

## Hosting

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**. The site is then at
`https://sacred-geometry.github.io/golden-angle/`.

## Sources

- Pedro J. Freitas, [“The Golden Angle is not Constructible”](https://arxiv.org/abs/2101.10818), 2021.
- Constructions A, B, C and E were found by a computer search in this project (December 2026).
  No earlier published source was found for A, B or C. Construction D refines an earlier
  two-circle drawing from the project.
