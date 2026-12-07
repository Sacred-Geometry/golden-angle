// "Precision ladder": a dot plot of each construction's angle error on a log scale.

import { fmtSci, minus } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const decade = (e) => (e >= -2 ? `${10 ** e}°` : `10${String(e).split('').map((c) => SUP[c]).join('')}°`);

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
    const top = 46;
    const left = narrow ? 44 : 230;
    const right = narrow ? 64 : 92;
    const height = top + this.list.length * rowH + 50;
    const errs = this.list.map((c) => Math.abs(c.result.error)).filter((e) => e > 0);
    const lo = Math.floor(Math.log10(Math.min(...errs)));
    const hi = Math.max(Math.ceil(Math.log10(Math.max(...errs))), -1);
    const x = (e) => left + ((Math.log10(e) - lo) / (hi - lo)) * (width - left - right);

    const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'ladder-svg', role: 'img',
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
      el('text', { x: x(10 ** e), y: plotBottom + 20, class: 'axis-label', 'text-anchor': 'middle' }, svg).textContent = minus(decade(e));
    }

    this.list.forEach((c, i) => {
      const cy = top + i * rowH + rowH / 2;
      const err = Math.abs(c.result.error);
      const row = el('g', { class: `row${c.id === this.selected ? ' is-selected' : ''}`, tabindex: 0, role: 'button',
        'aria-label': `${c.name}: error ${fmtSci(c.result.error)} degrees. Open it with the precision lens.` }, svg);
      el('rect', { x: 0, y: cy - rowH / 2, width, height: rowH, class: 'row-hit' }, row);
      el('path', { d: `M${left} ${cy}H${width - right + 40}`, class: 'guide' }, row);
      const badge = el('text', { x: 8, y: cy + 5, class: 'row-badge' }, row);
      badge.textContent = c.label;
      if (!narrow) el('text', { x: 44, y: cy + 5, class: 'row-name' }, row).textContent = c.name;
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
      <span>Error ${fmtSci(c.result.error)}° (${minus((c.result.errorArcsec >= 0 ? '+' : '') + c.result.errorArcsec.toPrecision(2))}″)</span>
      <span>Grid ${c.grid ?? '—'}${c.tools ? ` · ${c.tools}` : ''}</span>
      <span class="tip-hint">Click to open it with the precision lens</span>`;
    t.hidden = false;
    const w = this.host.clientWidth;
    t.style.left = `${Math.min(px + 14, w - t.offsetWidth - 4)}px`;
    t.style.top = `${py + 14}px`;
  }

  hideTip() { this.tooltip.hidden = true; }
}
