#!/usr/bin/env node
// Checks data/constructions.json: every construction must build, every name
// must resolve, and each computed angle must match its "expected" value.
//
//   node tools/validate.mjs            check and print the ranking
//   node tools/validate.mjs --quiet    check only
//
// It runs the same geometry engine as the page (js/geometry.js).

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildConstruction, scaleEntry, GOLDEN_ANGLE, fmtSci } from '../js/geometry.js';
import { DRAWINGS } from '../js/exact-drawings.js';
import { stages } from '../js/staged.js';
import { svgDocument, geogebraCommands } from '../js/export.js';
import { replay } from './ggb-replay.mjs';
import { lensModel, separationLevel, MAX_LEVEL } from '../js/lens-math.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const REQUIRED = ['id', 'label', 'name', 'summary', 'credit', 'steps'];
const DEFAULT_TOLERANCE = 1e-6; // degrees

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
        const env = replay(cmds);
        const got = env.get('angleDrawn');
        if (Math.abs(got - cc.result.angle) > 1e-9) problems.push(`Construction ${name}: the ${tag}GeoGebra commands give ${got.toFixed(10)}° but the page gives ${cc.result.angle.toFixed(10)}°.`);
        const svg = svgDocument(cc);
        if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>') || /NaN|undefined|Infinity/.test(svg)) problems.push(`Construction ${name}: the ${tag}SVG export has a bad number.`);
      } catch (err) {
        problems.push(`Construction ${name}: ${tag}export failed: ${err.message}`);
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
      'error (″)': c.result.errorArcsec.toPrecision(2),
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

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(`  • ${p}`);
  process.exit(1);
}
console.log(`\nAll ${built.length} constructions build and match their expected angles; exact-method steps match their drawings.`);
