// Precision lens: the numbers behind it. Pure functions, no DOM, shared with Node
// (tools/validate.mjs checks that every construction's gap shows).
//
// The lens looks at the tip of the constructed ray. Its picture is turned so that
// the constructed ray runs left to right and ends at the tip. At ×1 the whole ray
// fits the lens; each level zooms by another factor of ten. The true golden-angle
// ray starts at the same vertex and has the same length, but it points a tiny angle
// (the error) to one side, so near the tip it sits a small distance away from the
// constructed ray. All lengths here are in grid units.

export const MAX_LEVEL = 12; // ×10¹²
export const SEPARATE_PX = 10; // the two rays count as apart when their center lines are this far apart
export const RAY_FRACTION = 0.62; // at ×1 the ray is this fraction of the lens width
export const PENCIL_MM = 0.3; // width of a sharp pencil line
export const PENCIL_RAY_MM = 100; // the ray is taken to be drawn this long on paper
export const PENCIL_RATIO = PENCIL_MM / PENCIL_RAY_MM; // pencil width ÷ ray length

const RAD = Math.PI / 180;

/** What the lens needs from a built construction. `L` is the drawn ray length. */
export function lensModel(result, L) {
  const delta = result.error * RAD; // radians, positive = constructed ray turned further clockwise
  return {
    L,
    delta,
    gap: L * Math.abs(Math.sin(delta)), // sideways distance between the two ray tips
    pencil: L * PENCIL_RATIO, // width of the pencil line, in grid units
    pencilFraction: Math.abs(Math.sin(delta)) / PENCIL_RATIO, // gap ÷ pencil width
  };
}

/** Pixels per grid unit at a level, for a lens `width` px wide. */
export function lensScale(model, width, level) {
  return ((RAY_FRACTION * width) / model.L) * 10 ** level;
}

/** Distance in px between the two ray tips at a level. */
export function gapPixels(model, width, level) {
  return model.gap * lensScale(model, width, level);
}

/** The first level (0…MAX_LEVEL) at which the true ray is clear of the constructed one, or null. */
export function separationLevel(model, width = 300) {
  for (let k = 0; k <= MAX_LEVEL; k++) if (gapPixels(model, width, k) >= SEPARATE_PX) return k;
  return null;
}

/** 1, 2 or 5 × 10ⁿ degrees (up to 50°): the smallest whose sideways size at the tip is at least `minPx`. */
export function niceAngle(model, scale, minPx = 56) {
  const px = (deg) => model.L * Math.tan(deg * RAD) * scale;
  let deg = 1e-14;
  for (let n = -14; n <= 1; n++) {
    for (const m of [1, 2, 5]) {
      deg = m * 10 ** n;
      if (px(deg) >= minPx) return { deg, px: px(deg) };
    }
  }
  return { deg, px: px(deg) }; // lens too narrow for a full-size bar: the largest angle, at its true length
}
