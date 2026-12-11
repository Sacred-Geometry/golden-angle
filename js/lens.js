// Precision lens: zooms in on the tip of the constructed ray by powers of ten until the
// true golden-angle ray separates from it. Shows a scale bar in degrees and arcseconds
// and, for comparison, the width of a pencil line. Geometry lives in lens-math.js.

import { fmtSci, minus } from './geometry.js';
import {
  MAX_LEVEL, SEPARATE_PX, PENCIL_MM, PENCIL_RAY_MM,
  lensModel, lensScale, gapPixels, separationLevel, niceAngle,
} from './lens-math.js';

const NS = 'http://www.w3.org/2000/svg';
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
const HEIGHT = 210;
const STEP_MS = 520;

function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

/** 0.036, 10, 3600, or 3.6 × 10⁻⁵ — two significant figures, no sign. */
function plain(v) {
  if (v >= 0.001 && v < 1e6) return Number(v.toPrecision(2)).toLocaleString('en-US', { maximumFractionDigits: 6 });
  const [m, e] = v.toExponential(1).split('e');
  return `${m.replace(/\.0$/, '')} × 10${sup(Number(e))}`;
}
const sci = (v) => fmtSci(v).replace(/^\+/, '');
const levelText = (k) => (k === 0 ? '×1' : `×10${sup(k)}`);

export class Lens {
  /** `root` holds an <svg>, .lens-level, .lens-caption and the buttons .lens-out, .lens-in and .lens-replay. */
  constructor(root) {
    this.root = root;
    this.svg = root.querySelector('svg');
    this.levelOut = root.querySelector('.lens-level');
    this.caption = root.querySelector('.lens-caption');
    this.btnOut = root.querySelector('.lens-out');
    this.btnIn = root.querySelector('.lens-in');
    this.btnReplay = root.querySelector('.lens-replay');
    this.c = null;
    this.model = null;
    this.level = 0;
    this.target = 0;
    this.timer = null;
    this.width = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');

    this.btnOut.addEventListener('click', () => this.go(this.level - 1));
    this.btnIn.addEventListener('click', () => this.go(this.level + 1));
    this.btnReplay.addEventListener('click', () => this.play());
    root.addEventListener('keydown', (e) => {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); this.go(this.level + 1); }
      if (e.key === '-') { e.preventDefault(); this.go(this.level - 1); }
    });
    new ResizeObserver(() => this.render()).observe(this.svg);
  }

  /** Look at construction `c`, whose finished rays are `L` grid units long. The same construction keeps its level. */
  set(c, L, { play = false } = {}) {
    if (c !== this.c) {
      this.stop();
      this.c = c;
      this.model = lensModel(c.result, L);
      this.level = 0;
      this.render();
      play = true;
    }
    this.root.hidden = false;
    if (play) this.play();
    else this.render();
  }

  hide() { this.stop(); this.root.hidden = true; }

  /** Highest level offered: one past the first level where the gap shows. */
  get max() {
    const s = separationLevel(this.model, this.width || 300);
    return Math.min(MAX_LEVEL, (s ?? MAX_LEVEL - 1) + 1);
  }

  /** The level where the gap first shows, at the current width. */
  get separation() { return separationLevel(this.model, this.width || 300); }

  go(level) {
    this.stop();
    this.level = Math.max(0, Math.min(level, this.max));
    this.render();
  }

  /** Start at ×1 and zoom ten times at a time until the gap shows (or jump there if motion is reduced). */
  play() {
    this.stop();
    this.measure();
    this.target = this.separation ?? MAX_LEVEL;
    this.level = 0;
    if (this.reduced.matches) this.level = this.target;
    this.render();
    if (this.level >= this.target) return;
    this.timer = setInterval(() => {
      this.level += 1;
      if (this.level >= this.target) this.stop();
      this.render();
    }, STEP_MS);
  }

  /** Current lens width in px (0 while hidden). */
  measure() {
    const w = this.svg.getBoundingClientRect().width;
    if (w >= 40) this.width = w;
    return this.width;
  }

  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  // ---------- drawing ----------

  render() {
    if (!this.model || this.root.hidden) return;
    const W = this.measure();
    if (!W) return;
    const H = HEIGHT;
    const { model, level } = this;
    const S = lensScale(model, W, level);
    const tx = 0.72 * W; // the tip of the constructed ray
    const cy = H / 2;
    const d = model.delta;
    const sinD = Math.sin(d);
    const clamp = (v) => Math.max(-20, Math.min(W + 20, v));
    const clampY = (v) => Math.max(-20, Math.min(H + 20, v));

    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.setAttribute('height', H);
    this.svg.replaceChildren();
    const g = el('g', {}, this.svg);

    // Pencil line: the width a sharp pencil gives, with the ray drawn about 100 mm long.
    const x0 = clamp(tx - model.L * S);
    const pw = model.pencil * S;
    const py0 = clampY(cy - pw / 2);
    const py1 = clampY(cy + pw / 2);
    el('rect', { x: x0, y: py0, width: Math.max(tx - x0, 0), height: Math.max(py1 - py0, 0), class: 'lens-pencil' }, g);

    // Constructed ray (ends at the tip).
    el('path', { d: `M${x0} ${cy}H${tx}`, class: 'lens-ray lens-built' }, g);

    // True golden-angle ray: from the vertex, same length, turned back by the error.
    // Position at distance s along it: u = s·cos δ − L (along), v = −s·sin δ (sideways).
    const sTip = model.L;
    const sLeft = Math.max(0, (model.L - (tx + 20) / S) / Math.cos(d));
    const px = (s) => tx + (s * Math.cos(d) - model.L) * S;
    const tipX = tx - 2 * Math.sin(d / 2) ** 2 * model.L * S; // L·(cos δ − 1), without losing digits
    const trueY = (s) => cy - s * sinD * S;
    el('path', { d: `M${clamp(px(sLeft))} ${clampY(trueY(sLeft))}L${tipX} ${clampY(trueY(sTip))}`, class: 'lens-ray lens-true' }, g);

    // Tips.
    el('circle', { cx: tx, cy, r: 4.5, class: 'lens-tip lens-tip-built' }, g);
    el('circle', { cx: tipX, cy: clampY(trueY(sTip)), r: 3.5, class: 'lens-tip lens-tip-true' }, g);

    // Ray labels sit on the side each ray lies on.
    const trueAbove = d > 0;
    el('text', { x: 10, y: cy + (trueAbove ? 22 : -12), class: 'lens-label built' }, g).textContent = 'constructed ray';
    const yl = Math.max(16, Math.min(H - 8, clampY(trueY(sLeft)) + (trueAbove ? -9 : 20)));
    el('text', { x: 10, y: yl, class: 'lens-label true' }, g).textContent = 'true golden-angle ray';

    // Scale bar: the sideways size of a small angle, seen from the vertex, at the distance of the tip.
    const bar = niceAngle(model, S);
    const bx = W - 16;
    const by1 = H - 14;
    const by0 = by1 - bar.px;
    el('path', { d: `M${bx - 5} ${by0}H${bx + 5}M${bx} ${by0}V${by1}M${bx - 5} ${by1}H${bx + 5}`, class: 'lens-bar' }, g);
    const bt = el('text', { x: bx - 10, y: (by0 + by1) / 2 - 2, class: 'lens-bar-label', 'text-anchor': 'end' }, g);
    bt.textContent = minus(`${plain(bar.deg)}°`);
    el('tspan', { x: bx - 10, dy: '1.25em' }, bt).textContent = minus(`= ${plain(bar.deg * 3600)}″`);

    this.writeText(bar, S);
  }

  writeText(bar, S) {
    const { model, level, c } = this;
    const r = c.result;
    const px = gapPixels(model, this.width, level);
    const apart = px >= SEPARATE_PX;
    const pencil = model.pencilFraction >= 1.5
      ? `about ${Number(model.pencilFraction.toPrecision(2)).toLocaleString('en-US')} times the width of the pencil line`
      : model.pencilFraction >= 0.5
      ? 'about the width of the pencil line'
      : `about 1/${Number(((1 / model.pencilFraction)).toPrecision(2)).toLocaleString('en-US')} of the pencil line’s width`;

    this.levelOut.textContent = levelText(level);
    this.btnOut.disabled = level <= 0;
    this.btnIn.disabled = level >= this.max;
    this.svg.setAttribute('aria-label',
      `Precision lens on the tip of ${c.name}, magnified ${levelText(level)}. ${apart ? 'The true golden-angle ray is visibly apart from the constructed ray.' : 'The two rays still look like one line.'}`);

    const err = `${sci(Math.abs(r.error))}° (${sci(Math.abs(r.errorArcsec))}″)`;
    this.caption.innerHTML = '';
    const p = (html) => { const e = document.createElement('p'); e.innerHTML = html; this.caption.appendChild(e); };
    p(apart
      ? `<strong>At ${levelText(level)} the two rays are apart.</strong> At the tip the true golden-angle ray lies ${sci(model.gap)} grid units ${model.delta > 0 ? 'to the counter-clockwise side' : 'to the clockwise side'} of the constructed one: an angle error of ${err}.`
      : `<strong>At ${levelText(level)} the rays still look like one line.</strong> They differ by ${err}, which is ${sci(model.gap)} grid units at the tip, or ${plain(px)} px here. Zoom in with +, or press Replay.`);
    p(`The grey band is a ${PENCIL_MM} mm pencil line on a ray drawn ${PENCIL_RAY_MM} mm long (${plain(model.pencil)} grid units wide). The gap is ${pencil}. The scale bar is the sideways size of ${minus(plain(bar.deg))}° (${minus(plain(bar.deg * 3600))}″) at the tip.`);
  }
}
