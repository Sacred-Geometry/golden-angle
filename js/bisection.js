// "Repeated bisection": how close n halvings of 180° get to G. Pure arithmetic, shared with the validator.
// After n bisections the angles you can make are multiples of 180°/2^n, so the nearest one is off by at most 90°/2^n.

import { GOLDEN_ANGLE, fmtNum, fmtSci, fmtSize } from './geometry.js';

export function bisectionRow(n) {
  const unit = 180 / 2 ** n;
  const m = Math.round(GOLDEN_ANGLE / unit);
  const angle = m * unit;
  return { n, unit, m, angle, error: angle - GOLDEN_ANGLE, bound: unit / 2 };
}

export async function initBisection(root) {
  let data;
  try {
    const res = await fetch('data/bisection-steps.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    root.innerHTML = '<p class="error">Could not load <code>data/bisection-steps.json</code>.</p>';
    return;
  }
  const rows = data.n.map(bisectionRow);
  root.innerHTML = `<div class="table-scroll" tabindex="0" role="region" aria-label="Repeated bisection table"><table class="staged">
    <caption class="muted small">Nearest multiple of 180°/2<sup>n</sup> to G ≈ ${fmtNum(GOLDEN_ANGLE, 6)}°. Every angle in degrees.</caption>
    <thead><tr><th>Bisections n</th><th>Step 180°/2<sup>n</sup></th><th>Best multiple</th><th>Angle</th><th>Error</th><th>Bound 90°/2<sup>n</sup></th></tr></thead>
    <tbody>${rows.map((r) => `<tr>
      <td class="num">${r.n}</td>
      <td class="num">${fmtSize(r.unit)}°</td>
      <td class="num">${r.m}</td>
      <td class="num">${fmtNum(r.angle, 12)}°</td>
      <td class="num">${fmtSci(r.error)}°</td>
      <td class="num">${fmtSize(r.bound)}°</td></tr>`).join('')}</tbody></table></div>`;
}
