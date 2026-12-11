// Page controller: loads data/constructions.json, builds the picker, the
// figure, the info panel with its step player, and the precision ladder.

import { buildConstruction, scaleEntry, alternativeEntries, GOLDEN_ANGLE, fmtSci, fmtAccuracy, fmtDistance, minus } from './geometry.js';
import { Figure } from './figure.js';
import { Ladder } from './ladder.js';
import { Lens } from './lens.js';
import { initPhyllotaxis } from './phyllotaxis.js';
import { initCalipers, drawGoldenCircle } from './calipers.js';
import { initExact } from './exact.js';
import { initStaged } from './staged.js';
import { initBisection } from './bisection.js';
import { svgDocument, geogebraCommands, geogebraScript } from './export.js';

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const state = {
  list: [],
  current: null,
  big: false, // show the ×10 drawing where a construction has one
  method: 0, // which way of drawing the open construction (0 = its main drawing); see c.methods
  playing: false,
  timer: null,
  math: false, // counterclockwise from +x
  step: null, // null = overview (finished figure); 0…n-1 = walking the steps; n = completed
};

const figure = new Figure($('#figure'), { readout: $('#readout') });
const lens = new Lens($('#lens'));

/**
 * Narrow layout (one column, the same 820 px breakpoint as css/style.css): the panel moves inside the stage,
 * right under the drawing, so the step text and its Back / Next buttons sit next to the figure instead of
 * below the figure's switches, export row and conventions. Wide layout: back beside the stage.
 */
const narrow = window.matchMedia('(max-width: 820px)');
function placePanel() {
  const panel = $('#panel');
  const focused = panel.contains(document.activeElement) ? document.activeElement : null;
  if (narrow.matches) $('#zoom-fit').parentElement.after(panel); // after the zoom buttons, so they come first in tab order
  else $('#figure').closest('.stage').after(panel);
  focused?.focus({ preventScroll: true });
}
placePanel();
narrow.addEventListener('change', placePanel);

const ladder = new Ladder($('#ladder'), $('#ladder-tip'), { onSelect: (id) => { select(id); $('#explorer').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });

initPhyllotaxis($('#phyllotaxis'), $('#alpha'), $('#alpha-readout'), $('#alpha-reset'), $('#seeds-replay'));
initCalipers($('#calipers'), $('#calipers-open'), $('#calipers-readout'));
drawGoldenCircle($('#golden-circle'));
initExact($('#exact-tools'));
initStaged($('#staged'));
initBisection($('#bisection'));

// Links that leave the page open in a new tab, including any added later from data.
function openExternalLinksInNewTab(root = document) {
  root.querySelectorAll('a[href]').forEach((a) => {
    if (a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
  });
}
openExternalLinksInNewTab();
new MutationObserver(() => openExternalLinksInNewTab()).observe(document.body, { childList: true, subtree: true });
$('#g-value').textContent = `${GOLDEN_ANGLE.toFixed(8)}…°`;

$('#zoom-in').addEventListener('click', () => figure.zoom(1.5));
$('#zoom-out').addEventListener('click', () => figure.zoom(1 / 1.5));
$('#zoom-fit').addEventListener('click', () => figure.fit(false));

load();

async function load() {
  let data;
  try {
    const res = await fetch('data/constructions.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    $('#panel').innerHTML = `<p class="error">Could not load <code>data/constructions.json</code> (${esc(err.message)}).
      If you opened this file directly, serve the folder instead: <code>python3 -m http.server</code>.</p>`;
    return;
  }

  const broken = [];
  for (const entry of data.constructions || []) {
    try {
      const c = buildConstruction(entry);
      const big = scaleEntry(entry);
      if (big) c.big = buildConstruction(big);
      // Other ways to draw it ("alternatives"): c.methods lists every build, the main drawing first.
      const alts = alternativeEntries(entry);
      if (alts.length) {
        c.methods = [c, ...alts.map((a) => {
          const m = buildConstruction(a);
          const mb = scaleEntry(a);
          if (mb) m.big = buildConstruction(mb);
          return m;
        })];
      }
      state.list.push(c);
    } catch (err) { broken.push(err.message); console.error(err); }
  }
  // Ranked constructions first, then each named group (data field "group"); every list is ordered by |error|.
  const groupOrder = [];
  for (const c of state.list) if (c.group && !groupOrder.includes(c.group)) groupOrder.push(c.group);
  const groupIndex = (c) => (c.group ? groupOrder.indexOf(c.group) + 1 : 0);
  state.list.sort((a, b) => groupIndex(a) - groupIndex(b) || Math.abs(a.result.error) - Math.abs(b.result.error));
  const sizes = new Map();
  state.list.forEach((c) => sizes.set(c.group || '', (sizes.get(c.group || '') || 0) + 1));
  const seen = new Map();
  state.list.forEach((c) => {
    const key = c.group || '';
    seen.set(key, (seen.get(key) || 0) + 1);
    c.rank = seen.get(key);
    c.rankOf = sizes.get(key);
  });
  state.list.forEach((c) => {
    for (const m of c.methods || [c]) {
      m.rank = c.rank; m.rankOf = c.rankOf;
      if (m.big) { m.big.rank = c.rank; m.big.rankOf = c.rankOf; }
    }
  });

  if (broken.length) {
    const box = $('#data-errors');
    box.hidden = false;
    box.innerHTML = `<strong>Some constructions could not be drawn:</strong><ul>${broken.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`;
  }

  renderPicker();
  renderTable();
  ladder.set(state.list);
  $('#count').textContent = sizes.get('') || 0;

  const fromHash = hashId();
  select(state.list.some((c) => c.id === fromHash) ? fromHash : state.list[0]?.id, { updateHash: false });
}

function renderPicker() {
  const ul = $('#picker');
  let lastGroup = '';
  ul.replaceChildren(...state.list.flatMap((c) => {
    const items = [];
    if ((c.group || '') !== lastGroup && c.group) {
      const h = document.createElement('li');
      h.className = 'pick-group';
      h.textContent = c.group;
      items.push(h);
    }
    lastGroup = c.group || '';
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="pick" data-id="${esc(c.id)}" aria-pressed="false">
        <span class="badge">${esc(c.label)}</span>
        <span class="pick-text"><span class="pick-name">${esc(c.name)}</span>
        <span class="pick-meta">${fmtAccuracy(c.result.error)} · ${fmtSci(c.result.error)}° · grid ${esc(c.grid ?? '—')}</span></span>
      </button>`;
    li.firstElementChild.addEventListener('click', () => select(c.id));
    items.push(li);
    return items;
  }));
}

function renderTable() {
  let lastGroup = '';
  $('#ranking-table tbody').innerHTML = state.list.map((c) => {
    const head = c.group && c.group !== lastGroup ? `<tr class="group-row"><th colspan="7" scope="rowgroup">${esc(c.group)}</th></tr>` : '';
    lastGroup = c.group || '';
    return head + `<tr>
      <td>${c.rank}</td>
      <td><a href="#${esc(c.id)}">${esc(c.label)} · ${esc(c.name)}</a></td>
      <td class="num">${c.result.angle.toFixed(9)}°</td>
      <td class="num">${fmtSci(c.result.error)}°</td>
      <td class="num">${arcsec(c.result.errorArcsec)}</td>
      <td class="num">${fmtAccuracy(c.result.error)}</td>
      <td class="num">${esc(c.grid ?? '—')}</td>
    </tr>`;
  }).join('');
}

// A hash with a stray % would make decodeURIComponent throw; read it as it is then.
function hashId() { const h = location.hash.slice(1); try { return decodeURIComponent(h); } catch { return h; } }

window.addEventListener('hashchange', () => {
  const id = hashId();
  if (state.list.some((c) => c.id === id) && id !== state.current?.id) select(id, { updateHash: false });
});

function select(id, { updateHash = true } = {}) {
  const c = state.list.find((x) => x.id === id);
  if (!c) return;
  stopPlay();
  state.current = c;
  state.method = 0;
  state.step = null;
  document.querySelectorAll('#picker .pick').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  if (updateHash) history.replaceState(null, '', `#${encodeURIComponent(id)}`);
  figure.set(view());
  ladder.select(id);
  showOverview(true);
}

// ---------- precision lens ----------

/** The lens belongs to the finished figure: it opens when a construction is shown or completed. */
function showLens() {
  lens.set(methodBuild(), figure.resultRays().L);
}

// ---------- panel ----------

// Two significant figures, never in e-notation (toPrecision(2) writes 210 as 2.1e+2).
const arcsec = (v) => `${minus((v >= 0 ? '+' : '') + (Math.abs(v) < 0.01 ? v.toPrecision(1) : Math.abs(v) >= 100 ? String(Number(v.toPrecision(2))) : v.toPrecision(2)))}″`;

function tier(err) {
  const e = Math.abs(err);
  if (e < 0.01) return ['fine', 'Finer than most pencil drawings can show'];
  if (e < 0.05) return ['edge', 'At the limit of a careful paper drawing'];
  return ['coarse', 'Visible in a careful drawing'];
}

/** The build for the open way of drawing: the construction itself, or the chosen one of its other methods. */
function methodBuild() { return state.current.methods?.[state.method] || state.current; }

/** What is drawn now: the open method's unit drawing, or its ×10 one when that is on and it has one. */
function view() { const m = methodBuild(); return state.big && m.big ? m.big : m; }

/** Name for screen readers: the construction, and its method when it has more than one. */
const fullName = (c) => (state.current.methods ? `${c.name}, ${c.method}` : c.name);

/** One button per way of drawing the open construction; nothing when it has only one. */
function methodSwitch() {
  const ms = state.current.methods;
  if (!ms) return '';
  return `<div class="method-switch" role="group" aria-label="Method of construction">${ms.map((m, i) =>
    `<button type="button" class="secondary" data-method="${i}" aria-pressed="${i === state.method}">${esc(m.method)}</button>`).join('')}</div>`;
}
function bindMethodSwitch() {
  document.querySelectorAll('#panel .method-switch button').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.method);
    if (i === state.method) return;
    const wasDone = state.step !== null && state.step >= view().steps.length;
    stopPlay();
    state.method = i;
    figure.set(view());
    if (state.step === null) showOverview(false);
    else { state.step = null; goStep(wasDone ? view().steps.length : 0, { quiet: true }); } // the methods have different steps
    document.querySelector('#panel .method-switch [aria-pressed="true"]')?.focus({ preventScroll: true });
  }));
}

const BIG_SWITCH = '<label class="switch"><input type="checkbox" id="x10"> <span>Draw at ×10 for paper</span></label>';
function bindBigSwitch() {
  const box = $('#x10');
  if (!box) return;
  box.checked = state.big;
  box.addEventListener('change', () => {
    state.big = box.checked;
    stopPlay();
    figure.set(view());
    if (state.step === null) showOverview(false);
    else { const i = state.step; state.step = null; goStep(i, { quiet: true }); }
  });
}

function showOverview(animate) {
  stopPlay();
  const c = view();
  const r = c.result;
  const [tierClass, tierText] = tier(r.error);
  figure.show(c.steps.length, true, animate);
  showLens();
  $('#figure').setAttribute('aria-label', `${fullName(c)}: finished construction, angle ${r.angle.toFixed(7)} degrees.`);
  $('#panel').innerHTML = `
    <div class="panel-head">
      <span class="badge large">${esc(c.label)}</span>
      <div>
        <p class="eyebrow">${c.group ? `${esc(c.group)} · ` : 'Rank '}${c.rank} of ${c.rankOf}</p>
        <h3>${esc(c.name)}</h3>
        ${c.formula ? `<p class="formula">${esc(c.formula)}</p>` : ''}
      </div>
    </div>
    ${methodSwitch()}
    <p class="summary">${esc(c.summary)}</p>
    <dl class="stats">
      <div><dt>Angle drawn</dt><dd class="num">${r.angle.toFixed(7)}°</dd></div>
      <div><dt>Accuracy</dt><dd class="num">${fmtAccuracy(r.error)}</dd></div>
      <div><dt>Error</dt><dd class="num">${fmtSci(r.error)}° <span class="muted">${arcsec(r.errorArcsec)}</span></dd></div>
      <div><dt>1 mm off after</dt><dd class="num">${fmtDistance(r.oneMillimetreAt)}</dd></div>
      <div><dt>Grid</dt><dd>${esc(c.grid ?? '—')} units</dd></div>
      ${c.tools ? `<div><dt>Uses</dt><dd>${esc(c.tools)}</dd></div>` : ''}
      <div><dt>Steps</dt><dd>${c.steps.length}</dd></div>
    </dl>
    <p class="tier tier-${tierClass}">${tierText}</p>
    ${methodBuild().big ? BIG_SWITCH : ''}
    <button type="button" class="primary" id="start-steps">See steps to construct <span aria-hidden="true">→</span></button>
    ${c.notes?.length ? `<details class="notes"><summary>Why it works</summary>${c.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</details>` : ''}
    <p class="credit">${esc(c.credit)}</p>`;
  $('#start-steps').addEventListener('click', () => goStep(0));
  bindBigSwitch();
  bindMethodSwitch();
}

// ---------- Play ----------

const PLAY_MS = 3000; // a steady pace: one step every three seconds

function stopPlay() {
  state.playing = false;
  clearTimeout(state.timer);
  const b = $('#play');
  if (b) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = PLAY_LABEL; }
}
const PLAY_LABEL = '<span aria-hidden="true">▶</span> Play';
const PAUSE_LABEL = '<span aria-hidden="true">❚❚</span> Pause';

function startPlay() {
  state.playing = true;
  // From the last step or the end, play from the top.
  if (state.step === null || state.step >= view().steps.length) goStep(0, { auto: true });
  else schedule();
  const b = $('#play');
  if (b) { b.setAttribute('aria-pressed', 'true'); b.innerHTML = PAUSE_LABEL; b.focus({ preventScroll: true }); }
}

function schedule() {
  clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    if (!state.playing) return;
    goStep(state.step + 1, { auto: true });
  }, PLAY_MS);
}

function togglePlay() { if (state.playing) stopPlay(); else startPlay(); }

/**
 * Keep the drawing and the Back / Next buttons on screen after a step change, with the least scrolling.
 * The buttons stick to the bottom of the panel (CSS `#panel .step-nav`), so once the panel's top is on screen
 * they are too, however long the step text is.
 * Wide layout (panel sticky beside the figure): the precision lens under the figure hides while the steps play,
 * which shortens the page by about 400 px and can leave the viewport in the next section; bring the figure back
 * (none when it is already on screen), then make sure the sticky panel has reached its place under the header.
 * Narrow layout (panel right under the figure, placePanel()): if the figure's top is off screen or the buttons
 * are below the fold, put the figure's top just under the header; the buttons then stick to the screen's bottom.
 * The scroll is instant and happens in the same frame as the change, so nothing is seen to jump.
 */
function keepStepInView({ wide, figureMoved }) {
  const header = document.querySelector('.site-header');
  const top = (header ? header.getBoundingClientRect().bottom : 0) + 6; // just below the sticky header
  const bottom = window.innerHeight - 6;
  const slack = 24; // a sliver of the figure's edge out of view is not worth a scroll
  const fig = () => $('#figure').getBoundingClientRect();
  const nav = () => $('#panel .step-nav')?.getBoundingClientRect();
  const scroll = (dy) => { if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'instant' }); };
  if (wide) {
    if (figureMoved) {
      const f = fig();
      if (f.top < top - slack) scroll(f.top - top); // above the header: scroll up to its top
      else if (f.bottom > bottom + slack) scroll(Math.min(f.bottom - bottom, f.top - top)); // below the fold: show its bottom, never push its top under the header
    }
    const n = nav();
    if (n && n.bottom > bottom + 1) scroll(n.bottom - bottom); // the panel has not reached its sticky place yet
  } else {
    const f = fig(), n = nav();
    if (f.top < top - slack || (n && n.bottom > bottom + 1)) scroll(f.top - top);
  }
}

function goStep(i, { auto = false, quiet = false } = {}) {
  const c = view();
  // The panel and the lens change height when the steps start; keepStepInView() at the end puts the figure and
  // the Back / Next buttons back on screen. Play's own steps (`auto`) leave the scroll alone once playing.
  const wide = getComputedStyle($('#panel')).position === 'sticky';
  const lensWasShown = !$('#lens').hidden;
  if (!auto && !quiet) stopPlay();
  const n = c.steps.length;
  i = Math.max(0, Math.min(i, n));
  if (i === state.step && !quiet) return;
  const forward = state.step === null || i > state.step;
  state.step = i;
  if (quiet) { /* redraw in place */ }
  const done = i === n;
  figure.show(done ? n : i + 1, done, forward && !quiet, { finale: done }); // Completed: zoom out, finish the circles
  if (done) showLens(); else lens.hide();

  const dots = c.steps.map((_, k) => `<button type="button" class="dot${k < i ? ' past' : ''}${k === i ? ' now' : ''}" data-step="${k}" aria-label="Step ${k + 1}"${k === i ? ' aria-current="step"' : ''}></button>`).join('')
    + `<button type="button" class="dot end${done ? ' now' : ''}" data-step="${n}" aria-label="Completed"${done ? ' aria-current="step"' : ''}></button>`;

  if (!done) {
    $('#figure').setAttribute('aria-label', `${fullName(c)}, step ${i + 1} of ${n}: ${c.steps[i].caption}`);
    $('#panel').innerHTML = `
      <div class="panel-head compact"><span class="badge">${esc(c.label)}</span><h3>${esc(c.name)}</h3></div>
      ${methodSwitch()}
      <p class="eyebrow">Step ${i + 1} of ${n}</p>
      <p class="step-text" aria-live="polite">${esc(c.steps[i].caption)}</p>
      <div class="dots">${dots}</div>
      <div class="step-nav">
        <button type="button" class="secondary" id="back" ${i === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> Back</button>
        <button type="button" class="primary" id="next">${i === n - 1 ? 'Complete' : 'Next'} <span aria-hidden="true">→</span></button>
        <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
      </div>
      ${methodBuild().big ? BIG_SWITCH : ''}
      <button type="button" class="link" id="exit">Show the finished construction</button>
      <p class="hint">Tip: use the ← → keys; P plays or pauses.</p>`;
    $('#next').addEventListener('click', () => goStep(i + 1));
    $('#back').addEventListener('click', () => goStep(i - 1));
    $('#exit').addEventListener('click', () => { state.step = null; showOverview(false); });
    $('#play').addEventListener('click', togglePlay);
    bindBigSwitch();
    bindMethodSwitch();
    if (state.playing) { $('#play').setAttribute('aria-pressed', 'true'); $('#play').innerHTML = PAUSE_LABEL; schedule(); $('#play').focus({ preventScroll: true }); }
    else $('#next').focus({ preventScroll: true });
  } else {
    stopPlay();
    const r = c.result;
    $('#figure').setAttribute('aria-label', `${fullName(c)}: completed, angle ${r.angle.toFixed(7)} degrees.`);
    $('#panel').innerHTML = `
      <div class="panel-head compact"><span class="badge">${esc(c.label)}</span><h3>${esc(c.name)}</h3></div>
      ${methodSwitch()}
      <p class="completed" aria-live="polite"><span class="check" aria-hidden="true">✓</span> Completed</p>
      <p class="big-angle num">${r.angle.toFixed(7)}°</p>
      <p class="compare">Golden angle <span class="num">${GOLDEN_ANGLE.toFixed(7)}°</span><br>
        Error <span class="num">${fmtSci(r.error)}°</span> <span class="muted">(${arcsec(r.errorArcsec)})</span></p>
      <div class="dots">${dots}</div>
      <div class="step-nav">
        <button type="button" class="secondary" id="back"><span aria-hidden="true">←</span> Back</button>
        <button type="button" class="secondary" id="replay">Replay</button>
        <button type="button" class="primary" id="done">Done</button>
        <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
      </div>
      ${methodBuild().big ? BIG_SWITCH : ''}`;
    $('#play').addEventListener('click', () => { state.step = null; startPlay(); });
    bindBigSwitch();
    bindMethodSwitch();
    $('#back').addEventListener('click', () => goStep(n - 1));
    $('#replay').addEventListener('click', () => { state.step = null; goStep(0); });
    $('#done').addEventListener('click', () => { state.step = null; showOverview(false); });
    $('#done').focus({ preventScroll: true });
  }
  if (!quiet) $('#panel').scrollTop = 0; // wide layout: a new step's text starts at its top
  if (!quiet && (!auto || lensWasShown)) keepStepInView({ wide, figureMoved: lensWasShown && $('#lens').hidden });
  document.querySelectorAll('#panel .dots .dot').forEach((b) => b.addEventListener('click', () => goStep(Number(b.dataset.step))));
}

document.addEventListener('keydown', (e) => {
  if (state.step === null || !state.current) return;
  if (e.target.closest('input, textarea, select, #exact-tools')) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return; // Alt+← is the browser's Back; Ctrl+P prints
  // P also works with focus on Next, Play or a dot (goStep focuses Next), as the hint says.
  if (e.key === 'ArrowRight') { e.preventDefault(); goStep(state.step + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); goStep(state.step - 1); }
  if (e.key === 'Escape') { state.step = null; showOverview(false); }
  if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (state.step >= view().steps.length) { state.step = null; } togglePlay(); }
});

// ---------- angle convention (D2) ----------

const mathBox = $('#math-mode');
mathBox.addEventListener('change', () => {
  state.math = mathBox.checked;
  figure.setMath(state.math);
  $('#convention').textContent = state.math
    ? 'counterclockwise from the +x ray (the figure is mirrored in the line y = x, so OU lies along +x)'
    : 'clockwise from the upward ray';
});

// ---------- background grid: square or triangular ----------

const triBox = $('#tri-grid');
triBox.addEventListener('change', () => figure.setTriangular(triBox.checked));

// ---------- export: print sheet, SVG, GeoGebra commands (S11) ----------

const exportStatus = (text) => {
  const out = $('#export-status');
  out.textContent = text;
  clearTimeout(exportStatus.timer);
  exportStatus.timer = setTimeout(() => { out.textContent = ''; }, 4000);
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page that is not secure: select a hidden field and copy.
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    box.remove();
    return ok;
  }
}

/** Fills the hidden print sheet from the construction that is open (the ×10 drawing when it is on). */
function buildPrintSheet() {
  const c = view();
  if (!c) return;
  const r = c.result;
  $('#print-sheet').innerHTML = `
    <h1>${esc(c.label)} · ${esc(c.name)}${state.current.methods ? ` (${esc(c.method)})` : ''}</h1>
    <p class="ps-sub">Golden Angle: ${state.current.group ? `${esc(state.current.group)} · ` : 'rank '}${state.current.rank} of ${state.current.rankOf}${c.formula ? ` · ${esc(c.formula)}` : ''}</p>
    <div class="ps-figure">${svgDocument(c)}</div>
    <dl>
      <div><dt>Angle drawn</dt><dd class="num">${r.angle.toFixed(7)}°</dd></div>
      <div><dt>Golden angle</dt><dd class="num">${GOLDEN_ANGLE.toFixed(7)}°</dd></div>
      <div><dt>Error</dt><dd class="num">${fmtSci(r.error)}° (${arcsec(r.errorArcsec)})</dd></div>
      <div><dt>Accuracy</dt><dd class="num">${fmtAccuracy(r.error)}</dd></div>
      <div><dt>1 mm off after</dt><dd class="num">${fmtDistance(r.oneMillimetreAt)}</dd></div>
      <div><dt>Grid</dt><dd>${esc(c.grid ?? '—')} units</dd></div>
    </dl>
    <h2>Steps</h2>
    <ol>${c.steps.map((st) => `<li>${esc(st.caption)}</li>`).join('')}</ol>
    ${c.tools ? `<p><strong>Uses:</strong> ${esc(c.tools)}</p>` : ''}
    <p class="ps-foot">${esc(c.credit)}<br>Golden Angle by Giacomo Aureo · ${esc(location.origin + location.pathname)}#${encodeURIComponent(state.current.id)}</p>`;
}

// Ctrl+P and the browser's own Print menu use the same sheet.
window.addEventListener('beforeprint', buildPrintSheet);
$('#export-print').addEventListener('click', () => { buildPrintSheet(); window.print(); });
$('#export-svg').addEventListener('click', async () => {
  if (!state.current) return;
  exportStatus(await copyText(svgDocument(view())) ? 'SVG copied.' : 'Could not copy. Your browser blocked the clipboard.');
});
$('#export-ggb').addEventListener('click', async () => {
  if (!state.current) return;
  const n = geogebraCommands(view()).length;
  exportStatus(await copyText(geogebraScript(view())) ? `Copied one Execute command that runs ${n} steps. In GeoGebra, paste it into a single input row and press Enter.` : 'Could not copy. Your browser blocked the clipboard.');
});
