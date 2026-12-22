# AGENTS.md · golden-angle

Canonical notes for any coding agent. Claude Code reads them through CLAUDE.md. Keep this file short; `/end-session` updates it only when something durable changes. The day-to-day state lives in `docs/HANDOFF.md`.

## Project

**Golden Angle**: Compass-and-straightedge constructions of the golden angle (360° × φ² = 360°/Φ² ≈ 137.50776°), ranked by accuracy, each with a step-by-step player. By Giacomo Aureo.
Live: https://sacred-geometry.github.io/golden-angle/ (GitHub Pages, `main`, root).

Part of the Sacred Geometry pages with [Nine Square](https://github.com/Sacred-Geometry/nine-square). The pages share one page shell, figure engine and step player: a shared feature is built once in the lead page, then ported with the same element ids, CSS classes and function names.

The session that builds the page adds its own notes below: files, the data format, the main function names.

### Page notes (first build, S2)

- **Files.** `index.html` · `css/style.css` (all styles, light + dark via `prefers-color-scheme`) · `js/geometry.js` (engine, no DOM, shared with Node) · `js/figure.js` (SVG figure) · `js/app.js` (picker, panel, step player) · `js/ladder.js` (log-scale precision chart) · `js/phyllotaxis.js` (hero; `initPhyllotaxis(svg, slider, readout, reset, replay)`, Replay restarts the CSS fade-in via `getAnimations`) · `data/constructions.json` (the only content file) · `tools/validate.mjs` + `.github/workflows/validate.yml` · `docs/adding-a-construction.md` (full data format; `CONTRIBUTING.md` points to it).
- **Data.** `{"version":1,"constructions":[{id,label,name,formula,summary,grid,tools,credit,notes[],expected:{angle,tolerance},result:{vertex,from,to},steps:[{text,draw:[…]}]}]}`. Each draw item has exactly one kind key whose value is its name: `point` (`at` [x,y] or `on` [a,b] + `pick` right/left/upper/lower/{near}/{far}), `circle` (`center` + `radius` | `through` | `compass` [P,Q]; optional `arc` {around, sweep}), `line` (`x` | `y` | `through`+`dir` | `through` [P,Q]), `segment` (`from`,`to`), `ray` (`from`,`through`). Optional `style` main/light/compass/grid/hidden and `labelAt`. Coordinates, `radius` and line `x`/`y` may be exact text (`"5√3/2"`, `"sqrt(172)"`), read by `exactValue` in geometry.js. Captions take `{P}`, `{len:A,B}`, `{angle:A,O,B}`, `{result}`, `{error}`. `O` = (0,0) is built in.
- **Angles are computed, never stored.** `buildConstruction(entry)` returns `{…entry, steps:[{text, caption, elements}], objects: Map, result:{angle, error, errorArcsec, oneMillimetreAt, vertex, from, to}}`. `expected.angle` is only a regression check for the validator. The page sorts by |error|.
- **Main names.** geometry.js: `GOLDEN_ANGLE`, `PHI`, `buildConstruction`, `clockwiseAngle`, `bearing`, `fmtNum`, `fmtSci`, `fmtPoint`, `fmtDistance`, `minus`, `ConstructionError`. figure.js: `class Figure` with `set(c)`, `show(count, completed, animate)`, `fit()`, `zoom(f)`, `render()`. app.js: `select(id)`, `showOverview()`, `goStep(i)` (i = 0…n−1 steps, n = Completed). ladder.js: `class Ladder` with `set(list)`, `select(id)`.
- **Ids/classes the CSS relies on.** `#picker .pick[aria-pressed]`, `#figure`, `.figure-tools`, `#panel`, `.stats`, `.dots .dot.now/.past/.end`, `.step-nav`, `#ladder`, shape classes `.shape.style-*`, `.is-new`, `.enter`, `.result .wedge/.result-ray/.angle-label`.
- **Local preview** needs a server (`python3 -m http.server`); the page fetches the JSON and uses ES modules.
- **Added after review (Dec 7).** `#phi` section: `js/calipers.js` (`initCalipers`, `drawGoldenCircle`; the calipers are a true parallelogram linkage). `#exact` section: `data/exact-methods.json` (captions) + `js/exact-drawings.js` (`DRAWINGS[id].steps[]`, pure, imported by the validator) + `js/exact.js` (`initExact`). Exact-figure styles: `.style-part-a` (blue, longer part a), `.style-part-b` (gold, shorter part b), `.style-guide`, `.style-result`. Step player: `goStep(i, {auto, quiet})`, Play (`startPlay`/`stopPlay`, 3 s a step, `P` key), `view()` returns the ×10 drawing when `state.big`. Optional `scaled` block in the data (see `docs/adding-a-construction.md`): `scaleEntry(entry)` in geometry.js. `Figure.setMath(on)` reflects the figure in y = x for the math convention; `drawCompass` shows the compass while a circle or arc is new. `app.js` opens every link that leaves the page in a new tab (also links added later).
- **Precision lens (S7).** `js/lens-math.js` (pure, shared with the validator: `lensModel`, `lensScale`, `gapPixels`, `separationLevel`, `niceAngle`, `MAX_LEVEL`) + `js/lens.js` (`class Lens` with `set(c, L, {play})`, `hide()`, `go(level)`, `play()`). `#lens` sits under `#figure` inside `.stage`; it shows for the finished figure only (overview and Completed) and hides while the steps play. At ×1 the whole ray fits; each level is ×10; it auto-zooms from ×1 to the first level where the two ray tips are 10 px apart (jumps there with reduced motion). The true ray = same vertex and length, turned back by `result.error`. Pencil band = 0.3 mm line on a ray taken as 100 mm long. `figure.js` draws `.lens-ring` at the ray tip. `tools/validate.mjs` fails if a construction's gap does not show within ×10¹².

- **Accuracy lines (chart).** `accuracyLevels(minError, narrow)` in ladder.js: one dashed line per extra nine, up to the most precise construction's level and never beyond it; the validator checks it. **Step panel and scroll.** Narrow layout (≤ 820 px, also high browser zoom): `placePanel()` moves `#panel` inside the stage, right under the figure. `#panel .step-nav` (Back / Next / Play) is sticky at the bottom of the panel, which in the wide layout is capped at the screen's height and scrolls inside itself. After a step change `goStep` calls `keepStepInView()` so the figure and the buttons are on screen; `tools/smoke.mjs` checks this at 375×667, 683×320 and 911×430.
- **Groups (S9).** An entry may carry `"group": "Earlier drawings"`; app.js lists grouped entries after the ranking under their own heading and ranks them among themselves (`c.rank`, `c.rankOf`). The validator checks that `group` is non-empty text.
- **Triangular grid (S16).** `#tri-grid` switch under the figure calls `Figure.setTriangular(on)`; `drawGrid` then draws lines at 0°, 60°, 120° (node spacing = the square grid's step, via `px`, so it follows the math convention), class `.tri` with its own `--grid-tri-*` colors. Ticks on the drawing's y axis sit on the rows and read as multiples of √3 (`ticks()` in figure.js). Background only. Note section `#packing` in index.html.
- **Methods.** Optional `method` + `alternatives` on an entry (docs/adding-a-construction.md, "Optional second (or third) method"). `alternativeEntries()` in `js/geometry.js` merges each alternative over the entry; `js/app.js` builds `c.methods` (main drawing first), keeps `state.method`, and `methodBuild()` / `view()` pick what is drawn; `.method-switch` in `css/style.css`. Every method must draw the same angle, which `tools/validate.mjs` enforces.
- **Browser smoke test (S17).** `tools/smoke.mjs` (one file, serves the root itself, Playwright from `npm install --no-save`; the version is pinned in the `browser` job of `.github/workflows/validate.yml` only). Locally: `PLAYWRIGHT_MODULE=<path to playwright> node tools/smoke.mjs`.
- **Finale (Completed card).** `finaleCircles(c)` in geometry.js (pure; validator calls it) reads the optional `finale` field (docs/adding-a-construction.md, "Optional finale"). `Figure.show(count, completed, animate, {finale})`: `goStep` passes `finale` on Completed only; the view eases out (`zoomTo`, `fitView`), then `drawFinale` draws `.finale` paths and `.finale-compass` compasses with CSS `--d`/`--t`; the next circle starts when the pen has turned G. Leaving Completed refits unless the reader moved the view.
- **Export (S11).** `js/export.js` (pure, shared with the validator): `svgDocument(c)`, `geogebraCommands(c)` (list), `geogebraScript(c)` (the copied line: one `Execute({…})`, since GeoGebra drops the line breaks of a pasted block). Row `.export` with `#export-print`, `#export-svg`, `#export-ggb`; print sheet `#print-sheet` filled on `beforeprint`. `tools/ggb-replay.mjs` replays the commands in the validator.

## House style (owner's conventions)

- Author: **Giacomo Aureo**. Use this name in credits, READMEs and page text.
- Capital **Φ = 1.618…** (golden ratio), small **φ = 0.618…** (= 1/Φ). So G = 360° × φ² = 360° / Φ². In code, `PHI` is Φ.
- Links that leave the page open in a new tab (`target="_blank" rel="noopener"`); in-page anchors don't.
- No absolute claims ("no gaps", "never"). Outside sources such as Freitas 2021 are reported as the source's claim, not settled fact.
- Point names are the labels on the figure and in the exports. Avoid `G`, `X`, `Y` and `P1`–`P5` as point names, and show the label of any point a caption names. When a label changes, add a row to `docs/label-changes.md` in the same PR.
- **↻ Replay.** Any page with a landing hero animation or quick opening display gets a `↻ Replay` button beside it, like Golden Angle's seed pattern (`#seeds-replay` in golden-angle: cancel and play each of the element's `getAnimations({subtree: true})`; hide the button where `getAnimations` is missing or reduced motion is set). Future pages include it from their first build.
- **Fonts.** System font stacks only (`--serif`, `--sans` in `css/style.css`). No Google Fonts or other third-party font, script or tracking requests.
- **Drawing direction (owner's rule, 12 Dec 2026).** Circles, arcs and spirals are drawn clockwise, and a figure that goes round goes round clockwise. The shared engine does it (`js/figure.js`): a full circle starts at the top and the compass turns clockwise; an arc runs clockwise from its `a1` end to its `a0` end; the Completed finale carries each arc on clockwise. A mirror view turns the other way because it is the figure's mirror image (Golden Angle's math convention, the spiral page's Counter-clockwise switch). Hero drawings, logos and share cards follow the same rule.
- **Letters (new figures, 12 Dec 2026).** Points take letters in a defined sequence, stated in the page's legend: O is the center; the rest go clockwise from the top (or the upper left), one ring at a time (outer points, then inner), in drawing order where that agrees; skip I; a stage's helper points take the last letters. Pages built before this rule keep their letters.
- **Symmetric figures (12 Dec 2026).** Where a figure is symmetric and one side is enough (listed cuts, worked values, highlighted parts), show the top-right portion: the right half for a left–right mirror, the top half for an up–down mirror, the top-right quarter for both. Say on the page that the other side is its mirror image.

## Ground rules

- **Logo and tab icon (22 Dec 2026).** `favicon.svg`, `favicon.png` and `apple-touch-icon.png` are one drawing: the golden angle in cream and the rest of the turn in gold on green. The page shows `favicon.svg` beside its name. All the Sacred Geometry logos are one family drawn by `tools/make-icons.py` in the golden-section repo (`python3 tools/make-icons.py golden-angle ../golden-angle`); change them there, not by hand.
- No build step. Static HTML, CSS and JavaScript that GitHub Pages serves from the root of `main`. A library only from a CDN, pinned to an exact version.
- Content lives in data files, not in page code, so adding an item never needs a code change. Document every data format in `CONTRIBUTING.md`.
- Keep exact values (surds, fractions) in the data and compute decimals from them. Say which unit every number uses.
- Fast and readable on a 375 px phone and in dark mode; every control works from the keyboard.
- Search large files and read only the ranges you need. Never read a large file whole.

## Session loop

The owner plans work in a private ledger. Its link is at the top of every brief. One step is one session and one pull request.

- **Start:** the owner pastes `Ledger: <link>`, `/start-session S<n>` and a brief (`.claude/commands/start-session.md`).
- **End:** `/end-session` rewrites `docs/HANDOFF.md` and prints a `ledger-sync` JSON block. The owner pastes it into the ledger (`.claude/commands/end-session.md`).
- **Private steps:** the brief only points to the ledger. Read the item there with the claude-artifacts tools: `read_artifact` for the page, then `db_get` on `ga-items/S<n>`. If you can't reach it, stop and ask. Nothing from a private step goes into this repo, a commit message, a branch name or a PR.
- Step list: `docs/BUILD-PLAN.md` (public steps only). Current state: `docs/HANDOFF.md`.

## Outside audits

Outside audits and readings from NVIDIA and the OpenRouter free tier are set up for this environment. Run them at milestones (the brief says so on the last step of a phase) and before a Pages release, not every session. Use discretion: not every note is correct or relevant. Check each note against the code, fix what holds up, report real problems as new issues in `ledger-sync`, and list dismissed notes with a one-line reason. Send no private ledger content to them.

## Model and effort

The owner sets these before pasting the brief. Opus 5.5 · high: a figure engine or geometry built for the first time, page architecture. Sonnet 5.5 · high: validators, many items at once. Sonnet 5.5 · medium: most features and ports. Haiku 5.5 · low: docs and small text changes.

## Uploads

Changes to two or more files from chat arrive as a zip. `.github/workflows/unpack-zip.yml` unpacks any `*.zip` pushed to the root of `main` into the repo, then deletes it.
