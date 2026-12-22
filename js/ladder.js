// "Precision ladder": a dot plot of each construction's angle error on a log scale.

import { fmtSci, fmtArcsec, minus, GOLDEN_ANGLE } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const decade = (e) => (e >= -2 ? `${10 ** e}°` : `10${String(e).split('').map((c) => SUP[c]).join('')}°`);

/**
 * The accuracy lines of the chart: 99%+, 99.9%+, 99.99%+ … one per extra nine (accuracy = 100 × (1 − error ÷ G)).
 * The list follows the data. It runs up to the level the most precise construction reaches and stops there, so no
 * line ever sits beyond the most precise dot; a finer submission adds its own lines without a code change.
 * On a phone every second level is kept, counting back from the finest, so the labels do not touch and the finest
 * line is always there.
 * Returns [{ nines, error, label }] from the coarsest level to the finest.
 */
export function accuracyLevels(minError, narrow = false) {
  const levels = [];
  for (let nines = 2; nines <= 15; nines++) {
    const error = GOLDEN_ANGLE * 10 ** -nines; // the error that exactly meets this level
    if (error < minError) break; // finer than the finest construction: no line
    levels.push({ nines, error, label: `${nines === 2 ? '99' : `99.${'9'.repeat(nines - 2)}`}%+` });
  }
  return narrow ? levels.filter((l) => (levels.length - 1 - (l.nines - 2)) % 2 === 0) : levels;
}

export class Ladder {
  constructor(host, tooltip, { onSelect }) {
    this.host = host;
    this.tooltip = tooltip;
    this.onSelect = onSelect;
    this.list = [];
    this.selected = null;
    new ResizeObserver(() => this.render()).observe(host);
  }

  set(list) { this.list = list; this.render(); }
  select(id) { this.selected = id; this.render(); }

  render() {
    const width = this.host.clientWidth;
    if (!width || !this.list.length) return;
    const narrow = width < 560;
    const rowH = 38;
    const top = 78;
    const left = narrow ? 44 : 254;
    const right = narrow ? 64 : 92;
    const height = top + this.list.length * rowH + 50;
    const errs = this.list.map((c) => Math.abs(c.result.error)).filter((e) => e > 0);
    const lo = Math.floor(Math.log10(Math.min(...errs)));
    // The right edge is 1° (10⁰); it only moves out if some construction's error is larger than that.
    const hi = Math.max(Math.ceil(Math.log10(Math.max(...errs))), 0);
    const x = (e) => left + ((Math.log10(e) - lo) / (hi - lo)) * (width - left - right);

    const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'ladder-svg', role: 'group',
      'aria-label': 'Dot plot of each construction’s angle error on a logarithmic scale; the table below lists the same values.' });
    const plotBottom = top + this.list.length * rowH;

    // Pencil band: a careful paper drawing holds about 0.01° to 0.05°.
    const bx0 = x(0.01);
    const bx1 = Math.min(x(0.05), width - right + 20);
    el('rect', { x: bx0, y: top - 8, width: bx1 - bx0, height: plotBottom - top + 8, class: 'band' }, svg);
    el('text', { x: bx0 - 6, y: top - 14, class: 'band-label', 'text-anchor': 'end' }, svg).textContent = narrow ? 'pencil limit' : 'limit of a careful pencil drawing';

    // One arcsecond.
    const as = x(1 / 3600);
    el('path', { d: `M${as} ${top - 24}V${plotBottom}`, class: 'arcsec' }, svg);
    if (!narrow) el('text', { x: as, y: top - 30, class: 'band-label', 'text-anchor': 'middle' }, svg).textContent = '1 arcsecond';

    // Decade grid + axis labels.
    for (let e = lo; e <= hi; e++) {
      el('path', { d: `M${x(10 ** e)} ${top - 8}V${plotBottom}`, class: 'decade' }, svg);
      if (narrow && (hi - e) % 2) continue; // on a phone, label every second decade so the labels don't touch
      el('text', { x: x(10 ** e), y: plotBottom + 20, class: 'axis-label', 'text-anchor': 'middle' }, svg).textContent = minus(decade(e));
    }

    // Accuracy lines: 99%+, 99.9%+, … (accuracy = 100 × (1 − error ÷ G)). Labels alternate in height so they never touch.
    accuracyLevels(Math.min(...errs), narrow).forEach(({ error: e, label }, i) => {
      if (e < 10 ** lo || e > 10 ** hi) return;
      const ly = top - (i % 2 ? 48 : 62);
      el('path', { d: `M${x(e)} ${ly + 4}V${plotBottom}`, class: 'acc-line' }, svg);
      el('text', { x: x(e), y: ly, class: 'acc-label', 'text-anchor': 'middle' }, svg).textContent = label;
    });

    this.list.forEach((c, i) => {
      const cy = top + i * rowH + rowH / 2;
      const err = Math.abs(c.result.error);
      const row = el('g', { class: `row${c.id === this.selected ? ' is-selected' : ''}`, tabindex: 0, role: 'button',
        'aria-label': `${c.label} ${narrow ? '' : `${c.name} `}${fmtSci(c.result.error)}° from the golden angle${narrow ? `, ${c.name}` : ''}. Open it with the precision lens.` }, svg);
      el('rect', { x: 0, y: cy - rowH / 2, width, height: rowH, class: 'row-hit' }, row);
      el('path', { d: `M${left} ${cy}H${width - right + 40}`, class: 'guide' }, row);
      const badge = el('text', { x: 8, y: cy + 5, class: 'row-badge' }, row);
      badge.textContent = `${c.label} `; // the space keeps the row’s text and its accessible name alike
      if (!narrow) el('text', { x: 44, y: cy + 5, class: 'row-name' }, row).textContent = `${c.name} `;
      el('circle', { cx: x(err), cy, r: 6, class: 'dot' }, row);
      el('text', { x: x(err) + 12, y: cy + 5, class: 'row-value' }, row).textContent = `${fmtSci(c.result.error)}°`;

      const show = () => this.showTip(c, x(err), cy);
      row.addEventListener('pointerenter', show);
      row.addEventListener('focus', show);
      row.addEventListener('pointerleave', () => this.hideTip());
      row.addEventListener('blur', () => this.hideTip());
      row.addEventListener('click', () => this.onSelect(c.id));
      row.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.onSelect(c.id); }
      });
    });

    el('text', { x: left, y: height - 4, class: 'axis-note' }, svg).textContent = narrow ? '← closer to G · log scale' : '← closer to the golden angle  ·  size of the angle error, log scale';
    this.host.replaceChildren(svg);
  }

  showTip(c, px, py) {
    const t = this.tooltip;
    t.innerHTML = `<strong>${c.label} · ${c.name}</strong>
      <span>Angle ${c.result.angle.toFixed(9)}°</span>
      <span>Error ${fmtSci(c.result.error)}° (${fmtArcsec(c.result.errorArcsec)})</span>
      <span>Grid ${c.grid ?? '—'}${c.tools ? ` · ${c.tools}` : ''}</span>
      <span class="tip-hint">Click to open it with the precision lens</span>`;
    t.hidden = false;
    const w = this.host.clientWidth;
    t.style.left = `${Math.min(px + 14, w - t.offsetWidth - 4)}px`;
    t.style.top = `${py + 14}px`;
  }

  hideTip() { this.tooltip.hidden = true; }
}
