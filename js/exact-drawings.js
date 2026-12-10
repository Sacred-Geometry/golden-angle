// Step drawings for "Exact with other tools". Pure functions, no DOM: each
// step draws through the small interface `g` that js/exact.js supplies, so
// tools/validate.mjs can import this file and check the step counts.
//
// Captions live in data/exact-methods.json. Each method there needs an entry
// here with the same id and the same number of steps.
//
// Coordinates have y up. Bearings are degrees clockwise from straight up,
// the same convention as the constructions.

import { GOLDEN_ANGLE, PHI } from './geometry.js';

const phi = PHI - 1; // φ ≈ 0.618
const phi2 = 1 - phi; // φ² ≈ 0.382, the share of a full turn that G takes
const G = GOLDEN_ANGLE;
const rad = (d) => (d * Math.PI) / 180;
const polar = (r, bearingDeg, c = { x: 0, y: 0 }) => ({
  x: c.x + r * Math.sin(rad(bearingDeg)),
  y: c.y + r * Math.cos(rad(bearingDeg)),
});

// ---------- Archimedean spiral ----------

const R = 1;
const spiralPt = (deg) => polar((R * deg) / 360, deg);
const spiral = (to) => Array.from({ length: Math.ceil(to / 2) + 1 }, (_, i) => spiralPt(Math.min(i * 2, to)));

// ---------- Quadratrix of Hippias (in the square below the right-hand ray) ----------

// Turning clockwise from the right-hand ray by θ while the line drops by depth d = θ/90°.
const quadPt = (deg) => {
  const d = deg / 90;
  const x = deg < 1e-6 ? 2 / Math.PI : d / Math.tan(rad(deg));
  return { x, y: -d };
};
const quadratrix = Array.from({ length: 91 }, (_, i) => quadPt(Math.max(i, 1e-7)));
const depth = 4 * phi2 - 1; // 0.527864…, built from √5
const quadAngle = depth * 90; // 47.5078°
const X = quadPt(quadAngle);

// ---------- Rolling the circle ----------

const L = 2 * Math.PI; // circumference of a unit circle
const C = { x: 0, y: 1 };
const cycloid = Array.from({ length: 121 }, (_, i) => {
  const t = (i / 120) * L;
  return { x: t - Math.sin(t), y: 1 - Math.cos(t) };
});
const Q = polar(1, G, C);

export const DRAWINGS = {
  spiral: {
    view: [-0.95, 1.1, -0.95, 1.15],
    steps: [
      (g) => {
        g.path(spiral(360), 'main');
        g.point(0, 1, 'E', 'e');
      },
      (g) => {
        g.seg({ x: 0, y: 0 }, { x: 0, y: phi2 }, 'part-b');
        g.seg({ x: 0, y: phi2 }, { x: 0, y: 1 }, 'part-a');
        g.point(0, phi2, 'F', 'w');
      },
      (g) => {
        g.circle(0, 0, phi2, 'main');
      },
      (g, done) => {
        const q = spiralPt(G);
        g.seg({ x: 0, y: 0 }, q, done ? 'result' : 'main');
        g.point(q.x, q.y, 'Q', 'se');
        if (done) g.wedge(0, 0, 34, 0, G, `G ≈ ${G.toFixed(5)}°`);
      },
    ],
  },

  quadratrix: {
    view: [-0.3, 1.2, -1.12, 0.6],
    steps: [
      (g) => {
        g.path([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }], 'light');
        // One snapshot of the motion: radius at 30°, line at depth 1/3, meeting on the curve.
        const p = quadPt(30);
        g.seg({ x: 0, y: 0 }, polar(1.05, 120), 'guide');
        g.seg({ x: 0, y: p.y }, { x: 1, y: p.y }, 'guide');
        g.path(quadratrix, 'main');
        g.point(1, 0, 'A', 'ne');
        g.point(0, -1, 'C', 'sw');
      },
      (g) => {
        g.seg({ x: 0, y: 0 }, { x: 0, y: -depth }, 'compass');
        g.point(0, -depth, 'D', 'w');
      },
      (g) => {
        g.seg({ x: 0, y: -depth }, { x: 1, y: -depth }, 'main');
        g.point(X.x, X.y, 'X', 'ne');
        g.seg({ x: 0, y: 0 }, { x: X.x * 2, y: X.y * 2 }, 'main');
        g.wedge(0, 0, 46, 90, 90 + quadAngle, `${quadAngle.toFixed(4)}°`, 'small');
      },
      (g, done) => {
        g.seg({ x: 0, y: 0 }, { x: 0, y: 0.5 }, done ? 'result' : 'main');
        g.point(0, 0.5, 'U', 'w');
        if (done) {
          g.seg({ x: 0, y: 0 }, { x: X.x * 2, y: X.y * 2 }, 'result');
          g.wedge(0, 0, 72, 0, G, `G ≈ 90° + ${quadAngle.toFixed(4)}°`);
        }
      },
    ],
  },

  rolling: {
    view: [-1.3, 7.7, -0.9, 2.5],
    steps: [
      (g) => {
        g.seg({ x: -1.2, y: 0 }, { x: 7.6, y: 0 }, 'light');
        g.circle(0, 1, 1, 'main');
        g.circle(L, 1, 1, 'light');
        g.path(cycloid, 'guide');
        g.seg({ x: 0, y: 0 }, { x: L, y: 0 }, 'main');
        g.point(0, 0, 'S', 's');
        g.point(L, 0, 'E', 's');
      },
      (g) => {
        g.seg({ x: 0, y: 0 }, { x: L * phi2, y: 0 }, 'part-b');
        g.seg({ x: L * phi2, y: 0 }, { x: L, y: 0 }, 'part-a');
        g.point(L * phi2, 0, 'F', 's');
      },
      (g, done) => {
        g.arc(C.x, C.y, 1, 0, G, 'part-b');
        g.seg(C, { x: 0, y: 2 }, done ? 'result' : 'main');
        g.seg(C, Q, done ? 'result' : 'main');
        g.point(0, 2, 'T', 'n');
        g.point(Q.x, Q.y, 'Q', 'e');
        g.point(C.x, C.y, 'C', 'w');
        if (done) g.wedge(C.x, C.y, 26, 0, G, 'G');
      },
    ],
  },
};
