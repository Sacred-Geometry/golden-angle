#!/usr/bin/env node
// Checks data/constructions.json: every construction must build, every name
// must resolve, and each computed angle must match its "expected" value.
//
//   node tools/validate.mjs            check and print the ranking
//   node tools/validate.mjs --quiet    check only
//
// It runs the same geometry engine as the page (js/geometry.js).

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildConstruction, scaleEntry, alternativeEntries, finaleCircles, exactValue, GOLDEN_ANGLE, fmtSci, fmtArcsec } from '../js/geometry.js';
import { DRAWINGS } from '../js/exact-drawings.js';
import { stages } from '../js/staged.js';
import { bisectionRow } from '../js/bisection.js';
import { svgDocument, geogebraCommands, geogebraScript } from '../js/export.js';
import { replay, unpackExecute } from './ggb-replay.mjs';
import { lensModel, separationLevel, MAX_LEVEL } from '../js/lens-math.js';
import { accuracyLevels } from '../js/ladder.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const REQUIRED = ['id', 'label', 'name', 'summary', 'credit', 'steps'];
const DEFAULT_TOLERANCE = 1e-9; // degrees; L6's error is 7e-8°, so a looser default could not catch a slip in the finest entries

let data;
try {
  data = JSON.parse(await readFile(join(root, 'data/constructions.json'), 'utf8'));
} catch (err) {
  console.error(`data/constructions.json is not valid JSON:\n  ${err.message}`);
  process.exit(1);
}

const problems = [];
const built = [];
const seen = new Set();

if (!Array.isArray(data.constructions)) problems.push('The file needs a "constructions" list.');

for (const entry of data.constructions || []) {
  const name = entry && entry.id ? `"${entry.id}"` : '(no id)';
  if (entry && entry.group !== undefined && (typeof entry.group !== 'string' || !entry.group.trim())) problems.push(`Construction ${name}: "group" must be a non-empty text.`);
  for (const key of REQUIRED) if (!entry || entry[key] === undefined) problems.push(`Construction ${name} is missing "${key}".`);
  if (entry && entry.id) {
    if (!/^[A-Za-z0-9_-]+$/.test(entry.id)) problems.push(`Construction ${name}: "id" may use only letters, digits, - and _ (it becomes the page link #${entry.id}).`);
    if (seen.has(entry.id)) problems.push(`Two constructions share the id ${name}.`);
    seen.add(entry.id);
  }
  try {
    const c = buildConstruction(entry);
    finaleCircles(c); // the optional "finale" names real arcs (throws a readable error if not)
    const exp = entry.expected && entry.expected.angle;
    if (typeof exp === 'number') {
      const tol = entry.expected.tolerance ?? DEFAULT_TOLERANCE;
      if (Math.abs(c.result.angle - exp) > tol) {
        problems.push(`Construction ${name}: computed angle ${c.result.angle.toFixed(10)}° but "expected" says ${exp}° (tolerance ${tol}°).`);
      }
    }
    // The precision lens must be able to show this construction's gap (at a 300 px wide lens).
    const r = c.result;
    const L = Math.max(Math.hypot(r.from.x - r.vertex.x, r.from.y - r.vertex.y), Math.hypot(r.to.x - r.vertex.x, r.to.y - r.vertex.y));
    c.lensLevel = separationLevel(lensModel(r, L), 300);
    if (c.lensLevel === null) problems.push(`Construction ${name}: the precision lens cannot separate the two rays within ×10^${MAX_LEVEL} (error ${r.error}°).`);
    built.push(c);
    // Export: the GeoGebra commands must draw the same angle again, and the SVG must be well formed.
    for (const [tag, cc] of [['', c], ['×10 ', (() => { const b = scaleEntry(entry); return b && buildConstruction(b); })()]]) {
      if (!cc) continue;
      try {
        const cmds = geogebraCommands(cc);
        // The page copies one Execute line; it must hold the same commands, and each command must be
        // something GeoGebra reads (no line breaks, no double quotes, no Unicode minus).
        const script = geogebraScript(cc);
        if (/[\n\r]/.test(script)) problems.push(`Construction ${name}: the ${tag}GeoGebra Execute line holds a line break.`);
        if (JSON.stringify(unpackExecute(script)) !== JSON.stringify(cmds)) problems.push(`Construction ${name}: the ${tag}GeoGebra Execute line does not unpack to its commands.`);
        for (const l of cmds) if (/\u2212/.test(l)) problems.push(`Construction ${name}: the ${tag}GeoGebra command "${l}" uses a Unicode minus.`);
        const env = replay(script);
        const got = env.get('angleDrawn');
        if (Math.abs(got - cc.result.angle) > 1e-9) problems.push(`Construction ${name}: the ${tag}GeoGebra commands give ${got.toFixed(10)}° but the page gives ${cc.result.angle.toFixed(10)}°.`);
        const svg = svgDocument(cc);
        if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>') || /NaN|undefined|Infinity/.test(svg)) problems.push(`Construction ${name}: the ${tag}SVG export has a bad number.`);
      } catch (err) {
        problems.push(`Construction ${name}: ${tag}export failed: ${err.message}`);
      }
    }
    // Other methods of the same construction: each must build, meet its own \"expected\" value, draw the same
    // angle as the main drawing, and export cleanly.
    for (const alt of alternativeEntries(entry)) {
      const aname = `${name} (method \"${alt.method}\")`;
      const a = buildConstruction(alt);
      finaleCircles(a);
      const aexp = alt.expected && alt.expected.angle;
      if (typeof aexp === 'number') {
        const tol = alt.expected.tolerance ?? DEFAULT_TOLERANCE;
        if (Math.abs(a.result.angle - aexp) > tol) problems.push(`Construction ${aname}: computed angle ${a.result.angle.toFixed(10)}° but \"expected\" says ${aexp}° (tolerance ${tol}°).`);
      }
      if (Math.abs(a.result.angle - c.result.angle) > 1e-9) {
        problems.push(`Construction ${aname}: draws ${a.result.angle.toFixed(10)}° but the main drawing gives ${c.result.angle.toFixed(10)}°. A method that draws a different angle is a different construction.`);
      }
      const ar = a.result;
      const aL = Math.max(Math.hypot(ar.from.x - ar.vertex.x, ar.from.y - ar.vertex.y), Math.hypot(ar.to.x - ar.vertex.x, ar.to.y - ar.vertex.y));
      if (separationLevel(lensModel(ar, aL), 300) === null) problems.push(`Construction ${aname}: the precision lens cannot separate the two rays within ×10^${MAX_LEVEL}.`);
      for (const [tag, cc] of [['', a], ['×10 ', (() => { const b = scaleEntry(alt); return b && buildConstruction(b); })()]]) {
        if (!cc) continue;
        try {
          const got = replay(geogebraScript(cc)).get('angleDrawn');
          if (Math.abs(got - cc.result.angle) > 1e-9) problems.push(`Construction ${aname}: the ${tag}GeoGebra commands give ${got.toFixed(10)}° but the page gives ${cc.result.angle.toFixed(10)}°.`);
          const svg = svgDocument(cc);
          if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>') || /NaN|undefined|Infinity/.test(svg)) problems.push(`Construction ${aname}: the ${tag}SVG export has a bad number.`);
        } catch (err) {
          problems.push(`Construction ${aname}: ${tag}export failed: ${err.message}`);
        }
      }
    }
    const big = scaleEntry(entry);
    if (big) {
      const b = buildConstruction(big);
      if (Math.abs(b.result.angle - c.result.angle) > 1e-9) {
        problems.push(`Construction ${name}: the "scaled" drawing gives ${b.result.angle.toFixed(10)}° but the unit drawing gives ${c.result.angle.toFixed(10)}°.`);
      }
    }
  } catch (err) {
    problems.push(err.message);
  }
}

if (!quiet && built.length) {
  console.log(`Golden angle G = ${GOLDEN_ANGLE.toFixed(12)}°\n`);
  const rows = built
    .sort((a, b) => Math.abs(a.result.error) - Math.abs(b.result.error))
    .map((c, i) => ({
      rank: i + 1,
      id: c.id,
      name: c.name,
      angle: c.result.angle.toFixed(10),
      'error (°)': fmtSci(c.result.error),
      'error (″)': fmtArcsec(c.result.errorArcsec),
      steps: c.steps.length,
      lens: c.lensLevel === null ? '—' : `×10^${c.lensLevel}`,
    }));
  console.table(rows);
}

// "Exact with other tools": each method in data/exact-methods.json needs a drawing with as many steps.
try {
  const exact = JSON.parse(await readFile(join(root, 'data/exact-methods.json'), 'utf8'));
  for (const m of exact.methods || []) {
    const d = DRAWINGS[m.id];
    if (!d) problems.push(`Exact method "${m.id}" has no drawing in js/exact-drawings.js.`);
    else if (d.steps.length !== (m.steps || []).length) {
      problems.push(`Exact method "${m.id}": ${(m.steps || []).length} captions in data/exact-methods.json but ${d.steps.length} drawn steps in js/exact-drawings.js.`);
    }
  }
} catch (err) {
  problems.push(`data/exact-methods.json: ${err.message}`);
}

// Exact numbers ("5√3/2", "sqrt(172)") in "at", "radius" and line "x"/"y": the reader must
// give these values and refuse text it can't read.
{
  const r3 = Math.sqrt(3);
  const good = [['5√3/2', (5 * r3) / 2], ['−5√3', -5 * r3], ['20 − √172', 20 - Math.sqrt(172)], ['(1 + √5)/2', (1 + Math.sqrt(5)) / 2],
    ['2(1 + √5)', 2 * (1 + Math.sqrt(5))], ['7 + 3/2', 8.5], ['10 * (5√3/2)', 25 * r3], ['-3^2', -9], [12, 12]];
  for (const [text, want] of good) {
    let got;
    try { got = exactValue(text); } catch (err) { got = err.message; }
    if (!(Math.abs(got - want) < 1e-12)) problems.push(`exact numbers: "${text}" should read as ${want}, got ${got}.`);
  }
  for (const text of ['', 'abc', 'sqrt 3', '(1 + 2', '2 3', '1/0']) {
    try { exactValue(text); problems.push(`exact numbers: "${text}" should be refused.`); } catch { /* refused, as it should be */ }
  }
}

// Precision chart: the accuracy lines (99%+, 99.9%+, …) follow the data. They reach the level of the most precise
// construction and no further, with no gap on the way, so no dashed line ever sits beyond the finest dot.
{
  const minError = Math.min(...built.map((c) => Math.abs(c.result.error)).filter((e) => e > 0));
  if (Number.isFinite(minError)) {
    const lines = accuracyLevels(minError);
    const finest = lines.at(-1);
    if (!lines.length) problems.push('precision chart: no accuracy lines were made.');
    else {
      if (lines.some((l) => l.error < minError)) problems.push('precision chart: an accuracy line sits beyond the most precise construction.');
      if (lines.some((l, i) => l.nines !== i + 2)) problems.push('precision chart: the accuracy lines skip a level.');
      if (GOLDEN_ANGLE * 10 ** -(finest.nines + 1) >= minError) problems.push('precision chart: the most precise construction reaches a level that has no accuracy line.');
    }
    if (!quiet) console.log(`Precision chart: accuracy lines up to ${finest?.label} (most precise error ${fmtSci(minError)}°).`);
  }
}

// "Trisecting in stages": every denominator must be 2^a · 3^b.
try {
  const st = JSON.parse(await readFile(join(root, 'data/staged-angles.json'), 'utf8'));
  for (const { num, den } of st.angles || []) {
    if (!stages(den)) problems.push(`data/staged-angles.json: denominator ${den} is not 2^a · 3^b.`);
    else if (!Number.isInteger(num) || num <= 0 || num >= den) problems.push(`data/staged-angles.json: ${num}/${den} is not a fraction of a turn.`);
  }
} catch (err) {
  problems.push(`data/staged-angles.json: ${err.message}`);
}


// "Repeated bisection": error within 90°/2^n, shrinking with n; the 32-bisection example quoted in index.html.
try {
  const bs = JSON.parse(await readFile(join(root, 'data/bisection-steps.json'), 'utf8'));
  let prev = Infinity;
  for (const n of bs.n) {
    if (!Number.isInteger(n) || n < 1 || n > 50) { problems.push(`data/bisection-steps.json: n = ${n} is not a whole number from 1 to 50.`); continue; }
    const r = bisectionRow(n);
    if (Math.abs(r.error) > r.bound * (1 + 1e-12)) problems.push(`bisection n = ${n}: error ${r.error} exceeds 90°/2^n.`);
    if (r.bound >= prev) problems.push('data/bisection-steps.json: n must be listed in increasing order.');
    prev = r.bound;
  }
  const r32 = bisectionRow(32);
  const page = await readFile(join(root, 'index.html'), 'utf8');
  if (!page.includes(String(r32.m)) || !page.includes(r32.angle.toFixed(12))) problems.push('index.html: the 32-bisection example does not match the arithmetic.');
} catch (err) {
  problems.push(`data/bisection-steps.json: ${err.message}`);
}


// Static table (every construction, grouped like the page) inside <noscript> in index.html: generated from the data, so it cannot drift.
// `node tools/validate.mjs --write` rewrites it; without --write a stale block is a problem.
try {
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const byError = (x, y) => Math.abs(x.result.error) - Math.abs(y.result.error);
  const groups = ['', ...new Set(built.filter((c) => c.group).map((c) => c.group))];
  const rows = groups.map((g) => {
    const list = built.filter((c) => (c.group || '') === g).sort(byError);
    const head = g ? `            <tr class="group-row"><th colspan="7" scope="rowgroup">${esc(g)}</th></tr>\n` : '';
    return head + list.map((c, i) => `            <tr><td>${i + 1}</td><td>${esc(c.label)} · ${esc(c.name)}</td><td>${esc(c.tools ?? '—')}</td><td class="num">${c.result.angle.toFixed(6)}°</td><td class="num">${fmtSci(c.result.error)}°</td><td class="num">${fmtArcsec(c.result.errorArcsec)}</td><td class="num">${esc(c.grid ?? '—')}</td></tr>`).join('\n');
  }).join('\n');
  const html = `<!-- static-top:start -->
        <div class="table-scroll"><table>
          <caption>All constructions, most precise first (angle measured clockwise from the upward ray; G ≈ ${GOLDEN_ANGLE.toFixed(6)}°)</caption>
          <thead><tr><th>#</th><th>Construction</th><th>Tools</th><th class="num">Angle</th><th class="num">Error</th><th class="num">Arcsec</th><th class="num">Grid</th></tr></thead>
          <tbody>
${rows}
          </tbody>
        </table></div>
        <!-- static-top:end -->`;
  const page = await readFile(join(root, 'index.html'), 'utf8');
  const a = page.indexOf('<!-- static-top:start -->'), b = page.indexOf('<!-- static-top:end -->');
  if (a < 0 || b < 0) problems.push('index.html: the static-top markers are missing.');
  else {
    const next = page.slice(0, a) + html + page.slice(b + '<!-- static-top:end -->'.length);
    if (next !== page) {
      if (process.argv.includes('--write')) { await writeFile(join(root, 'index.html'), next); console.log('index.html: static table updated.'); }
      else problems.push('index.html: the static top list in <noscript> is out of date. Run: node tools/validate.mjs --write');
    }
  }
} catch (err) {
  problems.push(`static table: ${err.message}`);
}

// README ranking table: generated from the data in the same way, so it cannot fall behind.
try {
  const start = '<!-- ranking:start -->', end = '<!-- ranking:end -->';
  const readme = await readFile(join(root, 'README.md'), 'utf8');
  const a = readme.indexOf(start), b = readme.indexOf(end);
  if (a < 0 || b < 0) problems.push('README.md: the ranking markers are missing.');
  else {
    const rows = built.filter((c) => !c.group).sort((x, y) => Math.abs(x.result.error) - Math.abs(y.result.error))
      .map((c, i) => `| ${i + 1} | ${c.label} | ${c.name} | ${c.result.angle.toFixed(10)} | ${fmtSci(c.result.error)} |`);
    const table = ['| Rank | Id | Construction | Angle (°) | Error (°) |', '| ---: | --- | --- | ---: | ---: |', ...rows].join('\n');
    const next = `${readme.slice(0, a)}${start}\n${table}\n${readme.slice(b)}`;
    if (next !== readme) {
      if (process.argv.includes('--write')) { await writeFile(join(root, 'README.md'), next); console.log('README.md: ranking updated.'); }
      else problems.push('README.md: the ranking table is out of date. Run: node tools/validate.mjs --write');
    }
  }
} catch (err) {
  problems.push(`README ranking: ${err.message}`);
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(`  • ${p}`);
  process.exit(1);
}
console.log(`\nAll ${built.length} constructions build and match their expected angles; exact-method steps match their drawings.`);
