# Adding a construction

Every construction on the page is one entry in [`data/constructions.json`](../data/constructions.json).
You describe the steps and what each step draws. The page computes the coordinates, draws the
figure, measures the angle and slots the construction into the ranking. You never type in the
error yourself.

## Conventions

- Unit grid, vertex **O = (0, 0)**. `O` always exists; you don't define it.
- The angle is measured **clockwise from the upward ray** (+y) to the result ray **OQ**. The page has a switch for the math convention (counterclockwise from +x); it reflects the figure in the line y = x for display, so data is always written in the convention above.
- The golden angle is G = 360° × φ² = 360° / Φ² = 137.50776405…°, where Φ = 1.618… and
  φ = 0.618… (capital Φ for the golden ratio, small φ for its reciprocal, everywhere on the site).
- Credit the site's author as **Giacomo Aureo**.
- **Names are labels.** A point's name is shown on the figure, so keep names short and unambiguous: avoid `G` (the golden angle), `X` and `Y` (they read as axes) and `P1`–`P5` (badges of the earlier drawings). If a caption names a point, the point must show its label; if its label is hidden (`"label": false`), the caption should not name it. When you rename a point in an existing entry, add a row to [label-changes.md](label-changes.md) in the same pull request.

## Quick start

1. Copy an existing entry that looks similar (for example `"D"`, two circles) and paste it as a
   new item in the `"constructions"` list. Mind the commas between entries.
2. Give it a unique `id` (letters, digits, `-`, `_`). It becomes the page link `#id`.
3. Edit the steps.
4. Check it:

   ```sh
   node tools/validate.mjs
   ```

   It prints the ranking with every computed angle, or explains exactly which step is wrong.
   On GitHub the same check runs automatically on every push and pull request.
5. Preview it:

   ```sh
   python3 -m http.server 8000
   # open http://localhost:8000/#your-id
   ```

   (Opening `index.html` straight from disk won't work: browsers block loading the data file that way.)

## Entry fields

| Field | Required | What it is |
| --- | --- | --- |
| `id` | yes | Unique id, used in the link `#id`. |
| `label` | yes | Short badge text, 1–3 characters (`A`, `L1`, …). |
| `name` | yes | Title shown on the button and panel. |
| `summary` | yes | One or two sentences under the title. |
| `credit` | yes | Who found it, or where it comes from. |
| `steps` | yes | The ordered list of steps (below). |
| `group` | no | A group name such as `"Earlier drawings"`. Entries without one form the main ranking; entries with one are listed under that heading (picker, table, ladder), ranked among themselves. |
| `formula` | no | The key relation, e.g. `cos G ≈ (√2 − 11) / 13` (use ≈ unless it holds exactly). |
| `grid` | no | Largest coordinate or radius used. |
| `tools` | no | Plain description, e.g. `2 circles, 1 line`. |
| `notes` | no | List of paragraphs shown under "Why it works". |
| `result` | no | `{ "vertex": "O", "from": "U", "to": "Q" }`. Which points make the finished angle. `vertex` defaults to `O`, `to` defaults to `Q`, and without `from` the reference is the upward ray. |
| `expected` | no | `{ "angle": 137.5077… }`. The validator fails if the computed angle drifts from this by more than `tolerance` (default 1e-9°, so give about ten decimals). Add it once your construction is right, so later edits can't silently break it. |
| `finale` | no | What the step player draws after the last step (below, "Optional finale"). Left out: every arc is drawn round to a full circle. |

## Steps

```json
{
  "text": "Draw the horizontal line through L. It meets Γ on the right at Q ≈ {Q}.",
  "draw": [
    { "line": "h", "through": "L", "dir": "horizontal" },
    { "point": "Q", "on": ["h", "Γ"], "pick": "right" }
  ]
}
```

`text` is the caption. `draw` lists what appears in that step, in order. Each item has exactly
one *kind* key (`point`, `circle`, `line`, `segment`, `ray`); its value is the item's name, which
later items use to refer to it. A point's name is also its label on the figure.

Anywhere a point is expected you can give a name (`"T"`) or raw coordinates (`[0, 20]`).

### Exact numbers

A coordinate, a `radius` or a line's `x`/`y` can be a plain number or text that keeps the value
exact, so surds and fractions stay in the data and the page computes the decimals:

```json
{ "point": "P", "at": ["7 + 3/2", "3√3/2"] }
{ "circle": "k", "center": "P", "radius": "sqrt(172)" }
{ "line": "h", "y": "√3/2" }
```

Allowed: numbers, `+ − × ÷ * / · ^`, brackets, `√x` or `sqrt(x)`. A factor written before `√` or
a bracket multiplies it (`5√3`, `2(1 + √5)`). This is how a point of the triangular grid is
written: node (a, b) sits at `[a + b/2, b·√3/2]` grid units, e.g. `["5/2", "5√3/2"]` for
(a, b) = (0, 5). Text that can't be read stops the validator with a message naming the item.
Hovering a point on the figure shows its exact form next to the decimals; the GeoGebra commands
carry the decimals (15 significant digits).

### point

| Form | Meaning |
| --- | --- |
| `{ "point": "S", "at": [2, 7] }` | A fixed point. |
| `{ "point": "Q", "on": ["κ", "Γ"], "pick": "right" }` | Where two circles/lines meet. |

`pick` chooses between two crossings: `"right"`, `"left"`, `"upper"`, `"lower"`,
`{ "near": "U" }` or `{ "far": "U" }`. It can be left out when there is only one crossing.

### circle

| Form | Meaning |
| --- | --- |
| `{ "circle": "Γ", "center": "O", "radius": 19 }` | Numeric radius. |
| `{ "circle": "κ", "center": "C", "through": "E" }` | Through a point. |
| `{ "circle": "κ", "center": "T", "compass": ["T", "S"] }` | Radius = distance between two points (a compass opened from T to S). |

Add `"arc": { "around": "H", "sweep": 50 }` to draw only a 50° arc centered on the direction of H,
like a compass swing. `around` may name a point defined later in the same step. The page draws every circle
and arc clockwise (house rule): a full circle from the top, an arc clockwise across the direction of `around`.

### line, segment, ray

| Form | Meaning |
| --- | --- |
| `{ "line": "x=1", "x": 1 }` | Vertical grid line. |
| `{ "line": "y=−1", "y": -1 }` | Horizontal grid line. |
| `{ "line": "h", "through": "H", "dir": "horizontal" }` | Horizontal (or `"vertical"`) through a point. |
| `{ "line": "l", "through": ["A", "B"] }` | Through two points. |
| `{ "segment": "OQ", "from": "O", "to": "Q" }` | Segment. |
| `{ "ray": "OQ", "from": "O", "through": "Q" }` | Ray to the edge of the view. |

Segments and rays can also be used in `on` (they act as full lines there).

### Optional look

- `"style"`: `"main"` (default), `"light"` (thin helper), `"compass"` (dashed gold: a compass
  opening), `"grid"` (dotted: an existing grid line), `"hidden"` (used in `on` but not drawn).
- `"labelAt"` on points: `n`, `ne` (default), `e`, `se`, `s`, `sw`, `w`, `nw`.
- `"label"` on points: different text from the name, or `false` for no label.

### Optional ×10 drawing

An entry can add a `scaled` block, which gives the page a "Draw at ×10 for paper" switch:

```json
"scaled": { "factor": 10, "label": "×10 drawing", "grid": 60,
            "notes": ["…"], "steps": ["caption 1", "caption 2", "…"] }
```

The page multiplies every `at`, `radius` and line `x`/`y` by `factor` (exact text stays exact: `"√3/2"` becomes `"10 * (√3/2)"`). `steps` gives one caption per step with the scaled numbers (same count as `steps`; omit it to keep the originals). `grid` and `notes` are optional overrides. The validator builds the scaled drawing and checks that it gives the same angle.

### Optional finale

When the steps reach **Completed**, the figure zooms out to fit, then the compass draws the remaining circles one
after another: each arc carries on clockwise from where it stopped, round to a full circle. The pen turns at a steady pace, and
the next circle starts when the pen has turned the golden angle (or when it closes, if that is sooner). The overview
keeps the drawing as it is. With reduced motion the circles appear at once.

- Left out: every arc of the drawing (not `hidden`) is completed, in drawing order. A drawing with no arcs, such as
  the three-circles one, has no finale.
- `"finale": false`: none.
- `"finale": { "complete": ["κ", "ρ"], "closingCircle": true }`: `complete` lists the arcs to finish, in order
  (`[]` for none; left out = every arc). `closingCircle: true` adds, last, a circle centered on the angle's vertex
  through its end point, drawn clockwise from the first ray as the angle is measured, so the pen passes the end
  point after turning G. The lattice-point entries use it.

The validator checks that `complete` names arcs of the drawing. An alternative method inherits the entry's `finale`
unless it gives its own.

### Optional second (or third) method

A construction that can be drawn in more than one way keeps both in one entry. The entry names its own drawing with
`method`, and `alternatives` lists the other ways (one or more; the pentagram P3 has three methods). The card then shows one button per method above the summary, in the
overview, while stepping and on the Completed card.

```json
"method": "Pentagram, as submitted",
"alternatives": [
  { "method": "Shortcut: a √5 height",
    "formula": "…", "summary": "…", "grid": 20, "tools": "2 circles, 1 line",
    "credit": "…", "notes": ["…"],
    "expected": { "angle": 137.3975360045 },
    "result": { "vertex": "O", "from": "D", "to": "P" },
    "steps": [ { "text": "…", "draw": [ … ] } ] }
]
```

- Each alternative needs its own `method` name (different from the others), `steps` and `result`: its points have their own names.
- Anything else it leaves out (`formula`, `summary`, `grid`, `tools`, `credit`, `notes`, `expected`) is the entry's. An alternative can have its own `scaled` block; the main drawing's `scaled` block is not inherited.
- Every method must draw the **same angle** (within 10⁻⁹°). A way of drawing a different angle is a different construction: give it its own entry. The validator checks this, and builds, exports and lens-checks every method.
- Rank, name, badge, chart dot and `#id` link belong to the entry, so all methods share them. The chosen method is not part of the page link.
- Keep point names the same across methods where they mean the same thing (O, D, P above), so the final angle reads alike.

### Caption placeholders

| Placeholder | Becomes |
| --- | --- |
| `{Q}` | Coordinates of point Q, e.g. `(8.7810, −9.5858)` |
| `{len:T,S}` | Distance T–S |
| `{angle:U,O,P}` | Clockwise angle from OU to OP |
| `{result}` / `{error}` | Final angle / error |

## "Exact with other tools" walkthroughs

These use curves that compass and straightedge can't draw (a spiral, the quadratrix, a rolled
circle), so they aren't in `data/constructions.json`. Their captions live in
[`data/exact-methods.json`](../data/exact-methods.json) (`id`, `name`, `summary`, `steps[].text`,
optional `note`) and can be edited freely. Each id has a matching drawing in
`js/exact-drawings.js` with the same number of steps; `node tools/validate.mjs` checks that they
line up. Adding a new tool therefore needs a drawing there as well as a JSON entry.

## Repeated-bisection table

[`data/bisection-steps.json`](../data/bisection-steps.json) is `{"version":1,"n":[1,2,3,…]}`: the numbers of bisections (whole numbers 1–50, increasing) listed in the table under "Repeated bisection". The rest is computed by `bisectionRow(n)` in `js/bisection.js`: the step 180°/2ⁿ, the nearest multiple of it to G, and the error, which the validator checks stays within 90°/2ⁿ. These rows are explanation only and never enter the ranking.

## When the page says a construction "could not be drawn"

The page lists the reason above the explorer and skips that entry; the rest still work. The
same message comes out of `node tools/validate.mjs`. Typical causes: a name used before it is
defined, two items with the same name, circles that don't meet, or a missing `pick` where two
crossings exist.

## Which lattice points are listed

The ranking lists a lattice point (a point (x, −y) on the grid joined to O) only if it is a continued-fraction convergent of tan(180° − G) and its error is under 0.02°, the order of a careful pencil drawing. Multiples such as (655, −715), which lie on the same ray as (131, −143), and non-convergents such as (199, −217) are left out. By this rule the page lists (11, −12), (120, −131), (131, −143), (3133, −3420), (3264, −3563) and (6397, −6983). Submissions apply the same check.

## What happens to a submission

Most people use the [Submit a construction](https://github.com/Sacred-Geometry/golden-angle/issues/new?template=construction.yml) form
(`.github/ISSUE_TEMPLATE/construction.yml`); it opens an issue labeled `construction`. Pull requests that add an entry directly are welcome too and skip steps 1–3.

1. **Read.** A maintainer redraws the steps from the plain-words description and the drawing. Unclear steps are asked about in the issue.
2. **Check.** The maintainer writes the entry (this guide) and runs `node tools/validate.mjs`. The angle on the page is the computed one; if it differs from the claimed angle, the issue says so. A lattice point (a point (x, −y) joined to O) is listed only under the rule in "Which lattice points are listed".
3. **Decide.** The entry is added if it can be drawn with compass and straightedge and its steps are clear. It is ranked by its error, so a less accurate construction still has a place if it is simpler or new. A source the submitter names is reported as that source's claim, not as settled fact.
4. **Add.** The entry goes in through a pull request that mentions the issue, with the credit as asked (`credit` field; "Giacomo Aureo" only for the site's own work). The issue is closed when the pull request is merged.

## Export (print, SVG, GeoGebra)

Under the figure, **Export** offers three things for the construction that is open (the ×10 drawing when that switch is on). All three are generated from the draw items, so a new entry gets them with no extra work.

- **Print sheet** prints the figure, the numbered steps and the accuracy on one page (also what Ctrl + P prints).
- **Copy SVG** puts a standalone SVG of the finished figure on the clipboard. It always uses the default convention (clockwise from the upward ray), whatever the math switch says.
- **Copy GeoGebra commands** copies one line, `Execute({"…", "…"})`, that holds the commands in order: each draw item, then `angleDrawn`, `golden` and `angleError`. Paste it into a single input row of GeoGebra (Classic, Graphing, Geometry or the Calculator Suite) and press Enter. GeoGebra's input takes one command per row and drops the line breaks of a pasted block, which is why the commands travel inside one `Execute` (`geogebraScript(c)` in `js/export.js`; `geogebraCommands(c)` gives the plain list). A command must not contain a double quote; the validator checks this and replays the unpacked line. Meetings use `Intersect(a, b, (x, y))` with the computed point as the starting guess (GeoGebra then solves it numerically, so its last digits can differ from the page). The page treats a segment, ray or arc as the whole line or circle it lies on, GeoGebra does not, so each one that takes part in a meeting also gets a hidden whole line or circle (`whole_1`, …). Names GeoGebra would misread (`A1`, `e`, `x=1`) are renamed (`A_1`, `obj_1`).

`node tools/validate.mjs` replays the commands for every construction (`tools/ggb-replay.mjs`) and fails if they do not give the page's angle, or if the SVG holds a bad number.
