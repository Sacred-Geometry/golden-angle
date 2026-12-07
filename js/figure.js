// Draws a built construction into an <svg> on a coordinate grid.
// Math coordinates have y pointing up; the screen has y pointing down.

import { fmtNum, minus } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const LABEL_OFFSETS = {
  n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1],
  s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1],
};

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

/** 1, 2, 5, 10, 20, 50, … — the first one at least `min`. */
function niceStep(min) {
  const p = 10 ** Math.floor(Math.log10(min));
  for (const m of [1, 2, 5, 10]) if (m * p >= min) return m * p;
  return 10 * p;
}

export class Figure {
  constructor(svg, { readout } = {}) {
    this.svg = svg;
    this.readout = readout;
    this.c = null;
    this.shown = 0; // how many steps are visible
    this.completed = false;
    this.view = { cx: 0, cy: 0, scale: 20 };
    this.size = { w: 600, h: 600 };
    this.userMoved = false;

    this.layers = {};
    for (const name of ['grid', 'axes', 'shapes', 'angle', 'points']) {
      this.layers[name] = el('g', { class: `layer-${name}` }, svg);
    }

    new ResizeObserver(() => this.resize()).observe(svg);
    this.resize();
    this.bindPointer();
  }

  resize() {
    const r = this.svg.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.size = { w: r.width, h: r.height };
    this.svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    if (!this.userMoved) this.fit(false);
    else this.render(false);
  }

  /** Show a construction. */
  set(c) {
    this.c = c;
    this.userMoved = false;
    this.fit(false);
  }

  /** Show steps [0, count) ; completed adds the measured angle. */
  show(count, completed, animate = true) {
    this.shown = count;
    this.completed = completed;
    this.render(animate);
  }

  // ---------- view ----------

  toX(x) { return this.size.w / 2 + (x - this.view.cx) * this.view.scale; }
  toY(y) { return this.size.h / 2 - (y - this.view.cy) * this.view.scale; }
  fromScreen(px, py) {
    return {
      x: this.view.cx + (px - this.size.w / 2) / this.view.scale,
      y: this.view.cy - (py - this.size.h / 2) / this.view.scale,
    };
  }

  bounds() {
    const b = { x0: 0, x1: 0, y0: 0, y1: 0 };
    const add = (x, y) => {
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    };
    if (!this.c) return { x0: -10, x1: 10, y0: -10, y1: 10 };
    for (const o of this.c.objects.values()) {
      if (o.style === 'hidden') continue;
      if (o.kind === 'point') add(o.x, o.y);
      else if (o.kind === 'segment' || o.kind === 'ray') { add(o.a.x, o.a.y); add(o.b.x, o.b.y); }
      else if (o.kind === 'circle') {
        if (o.arcMid !== undefined) {
          for (let k = 0; k <= 8; k++) {
            const t = o.arcMid - o.arcSweep / 2 + (o.arcSweep * k) / 8;
            add(o.cx + o.r * Math.cos(t), o.cy + o.r * Math.sin(t));
          }
        } else { add(o.cx - o.r, o.cy - o.r); add(o.cx + o.r, o.cy + o.r); }
      }
    }
    const { F, T } = this.resultRays();
    add(F.x, F.y); add(T.x, T.y);
    return b;
  }

  fit(animate = false) {
    const b = this.bounds();
    const bw = Math.max(b.x1 - b.x0, 1);
    const bh = Math.max(b.y1 - b.y0, 1);
    const pad = 46; // px, room for labels
    const scale = Math.min((this.size.w - 2 * pad) / bw, (this.size.h - 2 * pad) / bh);
    this.view = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, scale: Math.max(scale, 0.05) };
    this.userMoved = false;
    this.render(animate);
  }

  zoom(factor, px = this.size.w / 2, py = this.size.h / 2) {
    const before = this.fromScreen(px, py);
    this.view.scale = Math.min(Math.max(this.view.scale * factor, 0.02), 1e6);
    const after = this.fromScreen(px, py);
    this.view.cx += before.x - after.x;
    this.view.cy += before.y - after.y;
    this.userMoved = true;
    this.render(false);
  }

  bindPointer() {
    let drag = null;
    this.svg.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // let touch scroll the page
      drag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cy: this.view.cy };
      this.svg.setPointerCapture(e.pointerId);
      this.svg.classList.add('is-dragging');
    });
    this.svg.addEventListener('pointermove', (e) => {
      const r = this.svg.getBoundingClientRect();
      if (this.readout && e.pointerType !== 'touch') {
        const p = this.fromScreen(e.clientX - r.left, e.clientY - r.top);
        const d = Math.max(0, Math.min(4, Math.ceil(-Math.log10(1 / this.view.scale)) + 1));
        this.readout.textContent = minus(`x ${p.x.toFixed(d)}   y ${p.y.toFixed(d)}`);
      }
      if (!drag) return;
      this.view.cx = drag.cx - (e.clientX - drag.x) / this.view.scale;
      this.view.cy = drag.cy + (e.clientY - drag.y) / this.view.scale;
      this.userMoved = true;
      this.render(false);
    });
    const end = () => { drag = null; this.svg.classList.remove('is-dragging'); };
    this.svg.addEventListener('pointerup', end);
    this.svg.addEventListener('pointercancel', end);
    this.svg.addEventListener('pointerleave', () => { if (this.readout) this.readout.textContent = ''; });
    // Pinch on a trackpad (or Ctrl/⌘ + wheel) zooms; a plain wheel scrolls the page.
    this.svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = this.svg.getBoundingClientRect();
      this.zoom(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
  }

  // ---------- drawing ----------

  render(animate) {
    for (const g of Object.values(this.layers)) g.replaceChildren();
    this.drawGrid();
    if (!this.c) return;
    const current = this.completed ? -1 : this.shown - 1;
    for (const o of this.c.objects.values()) {
      if (o.builtin || o.style === 'hidden') continue;
      if (o.step >= this.shown) continue;
      const isNew = o.step === current;
      const cls = ['shape', `style-${o.style}`, isNew ? 'is-new' : '', isNew && animate ? 'enter' : ''].join(' ');
      if (o.kind === 'point') this.drawPoint(o, cls);
      else this.drawShape(o, cls);
    }
    this.drawPoint(this.c.objects.get('O'), 'shape style-main origin');
    if (this.completed) this.drawAngle(animate);
  }

  drawGrid() {
    const { w, h } = this.size;
    const s = this.view.scale;
    const minor = niceStep(18 / s);
    const major = niceStep(90 / s);
    const tl = this.fromScreen(0, 0);
    const br = this.fromScreen(w, h);
    const g = this.layers.grid;
    const ax = this.layers.axes;
    const lines = (step, cls) => {
      let d = '';
      for (let x = Math.ceil(tl.x / step) * step; x <= br.x; x += step) d += `M${this.toX(x).toFixed(1)} 0V${h}`;
      for (let y = Math.ceil(br.y / step) * step; y <= tl.y; y += step) d += `M0 ${this.toY(y).toFixed(1)}H${w}`;
      el('path', { d, class: cls }, g);
    };
    if (minor * s >= 6) lines(minor, 'grid-minor');
    lines(major, 'grid-major');

    // Axes through O, with tick labels kept on screen.
    const ox = this.toX(0);
    const oy = this.toY(0);
    el('path', { d: `M0 ${oy}H${w}M${ox} 0V${h}`, class: 'axis' }, ax);
    const ly = Math.min(Math.max(oy + 14, 14), h - 6);
    const lx = Math.min(Math.max(ox - 6, 30), w - 4);
    for (let x = Math.ceil(tl.x / major) * major; x <= br.x; x += major) {
      if (Math.abs(x) < major / 2) continue;
      el('text', { x: this.toX(x), y: ly, class: 'tick', 'text-anchor': 'middle' }, ax).textContent = fmtNum(x, 2);
    }
    for (let y = Math.ceil(br.y / major) * major; y <= tl.y; y += major) {
      if (Math.abs(y) < major / 2) continue;
      el('text', { x: lx, y: this.toY(y) + 4, class: 'tick', 'text-anchor': 'end' }, ax).textContent = fmtNum(y, 2);
    }
  }

  /** Visible rectangle in math coordinates, with a margin. */
  rect(margin = 40) {
    const a = this.fromScreen(-margin, -margin);
    const b = this.fromScreen(this.size.w + margin, this.size.h + margin);
    return { x0: a.x, x1: b.x, y0: b.y, y1: a.y };
  }

  /** Clip the line p + t·d to the view: returns [tMin, tMax] or null. */
  clip(p, d, tMin = -Infinity, tMax = Infinity) {
    const r = this.rect();
    for (const [pv, dv, lo, hi] of [[p.x, d.x, r.x0, r.x1], [p.y, d.y, r.y0, r.y1]]) {
      if (Math.abs(dv) < 1e-15) { if (pv < lo || pv > hi) return null; continue; }
      let t1 = (lo - pv) / dv;
      let t2 = (hi - pv) / dv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
    }
    return tMin <= tMax ? [tMin, tMax] : null;
  }

  pathLine(p, d, t0, t1) {
    return `M${this.toX(p.x + t0 * d.x)} ${this.toY(p.y + t0 * d.y)}L${this.toX(p.x + t1 * d.x)} ${this.toY(p.y + t1 * d.y)}`;
  }

  drawShape(o, cls) {
    let d = '';
    if (o.kind === 'circle') {
      const cx = this.toX(o.cx);
      const cy = this.toY(o.cy);
      const r = o.r * this.view.scale;
      if (o.arcMid !== undefined) {
        const a0 = o.arcMid - o.arcSweep / 2;
        const a1 = o.arcMid + o.arcSweep / 2;
        const large = o.arcSweep > Math.PI ? 1 : 0;
        d = `M${cx + r * Math.cos(a0)} ${cy - r * Math.sin(a0)}A${r} ${r} 0 ${large} 0 ${cx + r * Math.cos(a1)} ${cy - r * Math.sin(a1)}`;
      } else {
        d = `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}`;
      }
    } else if (o.kind === 'line') {
      const t = this.clip({ x: o.x, y: o.y }, { x: o.dx, y: o.dy });
      if (!t) return;
      d = this.pathLine({ x: o.x, y: o.y }, { x: o.dx, y: o.dy }, t[0], t[1]);
    } else if (o.kind === 'segment') {
      d = `M${this.toX(o.a.x)} ${this.toY(o.a.y)}L${this.toX(o.b.x)} ${this.toY(o.b.y)}`;
    } else if (o.kind === 'ray') {
      const dir = { x: o.b.x - o.a.x, y: o.b.y - o.a.y };
      const t = this.clip(o.a, dir, 0);
      if (!t) return;
      d = this.pathLine(o.a, dir, 0, t[1]);
    }
    el('path', { d, class: cls, pathLength: 1 }, this.layers.shapes);
  }

  drawPoint(o, cls) {
    const x = this.toX(o.x);
    const y = this.toY(o.y);
    const g = el('g', { class: `${cls} point` }, this.layers.points);
    el('title', {}, g).textContent = `${o.id} = (${minus(o.x.toFixed(6))}, ${minus(o.y.toFixed(6))})`;
    el('circle', { cx: x, cy: y, r: 4.5, class: 'dot' }, g);
    const label = o.label === undefined ? o.id : o.label;
    if (label === false || label === '') return;
    const [ox, oy] = LABEL_OFFSETS[o.spec?.labelAt] || (o.builtin ? LABEL_OFFSETS.sw : LABEL_OFFSETS.ne);
    el('text', {
      x: x + ox * 10,
      y: y + oy * 10 + 5,
      class: 'label',
      'text-anchor': ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle',
    }, g).textContent = label;
  }

  /** The two rays of the finished angle, drawn to the same length. */
  resultRays() {
    const r = this.c.result;
    const V = r.vertex;
    const len = (P) => Math.hypot(P.x - V.x, P.y - V.y);
    const L = Math.max(len(r.from), len(r.to));
    const stretch = (P) => ({ x: V.x + ((P.x - V.x) * L) / len(P), y: V.y + ((P.y - V.y) * L) / len(P) });
    return { V, F: stretch(r.from), T: stretch(r.to), L };
  }

  drawAngle(animate) {
    const r = this.c.result;
    const { V, F, T, L } = this.resultRays();
    const g = el('g', { class: `result${animate ? ' enter' : ''}` }, this.layers.angle);
    const vx = this.toX(V.x);
    const vy = this.toY(V.y);
    const rad = Math.min(Math.max(L * this.view.scale * 0.22, 28), 72);
    const unit = (P) => { const dx = this.toX(P.x) - vx; const dy = this.toY(P.y) - vy; const n = Math.hypot(dx, dy); return [dx / n, dy / n]; };
    const [fx, fy] = unit(F);
    const [tx, ty] = unit(T);
    const large = r.angle > 180 ? 1 : 0;
    el('path', {
      d: `M${vx} ${vy}L${vx + fx * rad} ${vy + fy * rad}A${rad} ${rad} 0 ${large} 1 ${vx + tx * rad} ${vy + ty * rad}Z`,
      class: 'wedge',
    }, g);
    el('path', { d: `M${this.toX(F.x)} ${this.toY(F.y)}L${vx} ${vy}L${this.toX(T.x)} ${this.toY(T.y)}`, class: 'result-ray', pathLength: 1 }, g);
    // The precision lens looks at this tip.
    el('circle', { cx: this.toX(T.x), cy: this.toY(T.y), r: 11, class: 'lens-ring' }, g);
    // Label on the bisector, outside the wedge.
    const fromBearing = Math.atan2(F.x - V.x, F.y - V.y);
    const mid = fromBearing + ((r.angle / 2) * Math.PI) / 180;
    const lx = vx + Math.sin(mid) * (rad + 14);
    const ly = vy - Math.cos(mid) * (rad + 14);
    el('text', {
      x: lx,
      y: ly + 5,
      class: 'angle-label',
      'text-anchor': Math.sin(mid) > 0.2 ? 'start' : Math.sin(mid) < -0.2 ? 'end' : 'middle',
    }, g).textContent = `${r.angle.toFixed(7)}°`;
  }
}
