# Contributing

New constructions are welcome. Each one is a single entry in `data/constructions.json`; the page
draws it and measures its angle, so no code changes are needed.

- **Format and step-by-step guide:** [docs/adding-a-construction.md](docs/adding-a-construction.md)
- **Check your entry:** `node tools/validate.mjs` (also runs on every pull request)
- **Preview:** `python3 -m http.server 8000`, then open `http://localhost:8000/#your-id`

Not comfortable editing JSON? [Open an issue](https://github.com/Sacred-Geometry/golden-angle/issues/new)
with the steps and a drawing, and it can be added for you.
