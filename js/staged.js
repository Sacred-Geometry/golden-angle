// "Trisecting in stages": a table built from data/staged-angles.json.
// Angle, error and stage counts are computed here, never stored.

import { GOLDEN_ANGLE, fmtNum, fmtSci } from './geometry.js';

// Split den into 2^a · 3^b, or null if it has another factor.
export function stages(den) {
  let a = 0, b = 0;
  while (den % 2 === 0) { den /= 2; a++; }
  while (den % 3 === 0) { den /= 3; b++; }
  return den === 1 ? { a, b } : null;
}

export async function initStaged(root) {
  let data;
  try {
    const res = await fetch('data/staged-angles.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    root.innerHTML = '<p class="error">Could not load <code>data/staged-angles.json</code>.</p>';
    return;
  }
  const rows = data.angles.map(({ num, den }) => {
    const s = stages(den);
    const angle = (360 * num) / den;
    return { num, den, s, angle, err: angle - GOLDEN_ANGLE };
  }).filter((r) => r.s);
  root.innerHTML = `<div class="table-scroll" tabindex="0" role="region" aria-label="Trisecting in stages table"><table class="staged">
    <caption class="muted small">Angles reachable with bisecting and trisecting, nearest to G ≈ ${fmtNum(GOLDEN_ANGLE, 6)}°. Every angle in degrees.</caption>
    <thead><tr><th>Fraction of a turn</th><th>Bisections · trisections</th><th>Angle</th><th>Error</th></tr></thead>
    <tbody>${rows.map((r) => `<tr>
      <td class="num">${r.num} / ${r.den}</td>
      <td class="num">${r.s.a} · ${r.s.b}</td>
      <td class="num">${fmtNum(r.angle, 6)}°</td>
      <td class="num">${fmtSci(r.err)}°</td></tr>`).join('')}</tbody></table></div>`;
}
