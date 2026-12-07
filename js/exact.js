// "Exact with other tools": tabs, a small figure and a step player for each
// method. Captions come from data/exact-methods.json; drawings from
// js/exact-drawings.js.

import { DRAWINGS } from './exact-drawings.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 600;
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const LABEL_OFFSETS = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };

export async function initExact(root) {
  const tabs = root.querySelector('.exact-tabs');
  const svg = root.querySelector('.exact-figure');
  const panel = root.querySelector('.exact-panel');
  let methods;
  try {
    const res = await fetch('data/exact-methods.json', { cache: 'no-cache' });
    methods = (await res.json()).methods.filter((m) => DRAWINGS[m.id]);
  } catch (err) {
    panel.innerHTML = `<p class="error">Could not load <code>data/exact-methods.json</code>.</p>`;
    return;
  }
  let current = null;
  let step = 0;

  tabs.replaceChildren(...methods.map((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick';
    b.dataset.id = m.id;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="pick-text"><span class="pick-name">${esc(m.name)}</span><span class="pick-meta">${m.steps.length} steps</span></span>`;
    b.addEventListener('click', () => choose(m.id));
    return b;
  }));

  function choose(id) {
    current = methods.find((m) => m.id === id);
    tabs.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    go(0);
  }

  function go(i) {
    const n = current.steps.length;
    step = Math.max(0, Math.min(i, n - 1));
    draw(svg, DRAWINGS[current.id], step);
    const dots = current.steps.map((_, k) => `<button type="button" class="dot${k < step ? ' past' : ''}${k === step ? ' now' : ''}${k === n - 1 ? ' end' : ''}" data-step="${k}" aria-label="Step ${k + 1}"></button>`).join('');
    const last = step === n - 1;
    panel.innerHTML = `
      <h4>${esc(current.name)}</h4>
      <p class="summary">${esc(current.summary)}</p>
      <p class="eyebrow">${last ? 'Step ' + (step + 1) + ' of ' + n + ' · exact' : 'Step ' + (step + 1) + ' of ' + n}</p>
      <p class="step-text" aria-live="polite">${esc(current.steps[step].text)}</p>
      <div class="dots">${dots}</div>
      <div class="step-nav">
        <button type="button" class="secondary" data-go="${step - 1}" ${step === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> Back</button>
        ${last
          ? `<button type="button" class="primary" data-go="0">Replay</button>`
          : `<button type="button" class="primary" data-go="${step + 1}">Next <span aria-hidden="true">→</span></button>`}
      </div>
      ${current.note ? `<p class="hint">${esc(current.note)}</p>` : ''}`;
    panel.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.go))));
    panel.querySelectorAll('.dots .dot').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
    svg.setAttribute('aria-label', `${current.name}, step ${step + 1} of ${n}: ${current.steps[step].text}`);
  }

  root.addEventListener('keydown', (e) => {
    if (!current || e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(step + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(step - 1); }
  });

  if (methods.length) choose(methods[0].id);
}

/** Draw steps 0…upTo of one method into the svg. */
function draw(svg, method, upTo) {
  const [x0, x1, y0, y1] = method.view;
  const k = W / (x1 - x0);
  const H = (y1 - y0) * k;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.replaceChildren();
  const X = (x) => (x - x0) * k;
  const Y = (y) => (y1 - y) * k;
  const layers = { shapes: mk('g', {}, svg), wedges: mk('g', {}, svg), points: mk('g', {}, svg) };
  // Faint axes through O, as on the main figure.
  if (x0 < 0 && x1 > 0) mk('path', { d: `M${X(0)} 0V${H}`, class: 'axis' }, layers.shapes);
  if (y0 < 0 && y1 > 0) mk('path', { d: `M0 ${Y(0)}H${W}`, class: 'axis' }, layers.shapes);

  const last = method.steps.length - 1;
  method.steps.forEach((fn, i) => {
    if (i > upTo) return;
    const isNew = i === upTo;
    const cls = (style) => `shape style-${style}${isNew ? ' is-new enter' : ''}`;
    const g = {
      path(pts, style) {
        mk('path', { d: pts.map((p, j) => `${j ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(''), class: cls(style), pathLength: 1 }, layers.shapes);
      },
      seg(p, q, style) { this.path([p, q], style); },
      circle(cx, cy, r, style) {
        const R = r * k;
        mk('path', { d: `M${X(cx) + R} ${Y(cy)}A${R} ${R} 0 1 0 ${X(cx) - R} ${Y(cy)}A${R} ${R} 0 1 0 ${X(cx) + R} ${Y(cy)}`, class: cls(style), pathLength: 1 }, layers.shapes);
      },
      arc(cx, cy, r, b0, b1, style) {
        const R = r * k;
        const p0 = bearingPt(X(cx), Y(cy), R, b0);
        const p1 = bearingPt(X(cx), Y(cy), R, b1);
        mk('path', { d: `M${p0.x} ${p0.y}A${R} ${R} 0 ${b1 - b0 > 180 ? 1 : 0} 1 ${p1.x} ${p1.y}`, class: cls(style), pathLength: 1 }, layers.shapes);
      },
      point(x, y, label, pos = 'ne') {
        const grp = mk('g', { class: `point${isNew ? ' is-new enter' : ''}` }, layers.points);
        mk('circle', { cx: X(x), cy: Y(y), r: 4.5, class: 'dot' }, grp);
        const [ox, oy] = LABEL_OFFSETS[pos] || LABEL_OFFSETS.ne;
        mk('text', { x: X(x) + ox * 10, y: Y(y) + oy * 11 + 5, class: 'label', 'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle' }, grp).textContent = label;
      },
      wedge(cx, cy, rPx, b0, b1, label, variant = '') {
        const grp = mk('g', { class: `result${isNew ? ' enter' : ''}${variant ? ' ' + variant : ''}` }, layers.wedges);
        const c = { x: X(cx), y: Y(cy) };
        const p0 = bearingPt(c.x, c.y, rPx, b0);
        const p1 = bearingPt(c.x, c.y, rPx, b1);
        mk('path', { d: `M${c.x} ${c.y}L${p0.x} ${p0.y}A${rPx} ${rPx} 0 ${b1 - b0 > 180 ? 1 : 0} 1 ${p1.x} ${p1.y}Z`, class: 'wedge' }, grp);
        const mid = (b0 + b1) / 2;
        const lp = bearingPt(c.x, c.y, rPx + 14, mid);
        const s = Math.sin((mid * Math.PI) / 180);
        mk('text', { x: lp.x, y: lp.y + 5, class: 'angle-label', 'text-anchor': s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle' }, grp).textContent = label;
      },
    };
    fn(g, i === last);
  });
  mk('circle', { cx: X(0), cy: Y(0), r: 4, class: 'origin-dot' }, layers.points);
}

function bearingPt(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

function mk(name, attrs, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
}
