// Hero figure: seeds placed one after another, each turned by a divergence angle α.
// At α = G they pack evenly; nudge α and spokes appear.

import { GOLDEN_ANGLE, minus } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const N = 610; // a Fibonacci number

export function initPhyllotaxis(svg, slider, readout, resetButton, replayButton) {
  const size = 400;
  svg.setAttribute('viewBox', `${-size / 2} ${-size / 2} ${size} ${size}`);
  const c = (size / 2 - 8) / Math.sqrt(N);
  const dots = [];
  for (let n = 1; n <= N; n++) {
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', (1.2 + 3.2 * Math.sqrt(n / N)).toFixed(2));
    dot.style.setProperty('--i', n);
    dot.style.opacity = (0.35 + 0.65 * (n / N)).toFixed(2);
    svg.appendChild(dot);
    dots.push(dot);
  }

  const draw = (alpha) => {
    const a = (alpha * Math.PI) / 180;
    for (let n = 1; n <= N; n++) {
      const r = c * Math.sqrt(n);
      dots[n - 1].setAttribute('cx', (r * Math.sin(n * a)).toFixed(2));
      dots[n - 1].setAttribute('cy', (-r * Math.cos(n * a)).toFixed(2));
    }
    const diff = alpha - GOLDEN_ANGLE;
    readout.innerHTML = Math.abs(diff) < 0.005
      ? `α = G ≈ <strong>${GOLDEN_ANGLE.toFixed(2)}°</strong>` // G is exact; only the decimals are rounded
      : `α = <strong>${alpha.toFixed(2)}°</strong> <span class="muted">(G ${minus((diff > 0 ? '+ ' : '- ') + Math.abs(diff).toFixed(2))}°)</span>`;
  };

  slider.min = '130';
  slider.max = '145';
  slider.step = '0.01';
  slider.value = GOLDEN_ANGLE.toFixed(2);
  slider.addEventListener('input', () => {
    const v = Number(slider.value);
    draw(Math.abs(v - GOLDEN_ANGLE) < 0.006 ? GOLDEN_ANGLE : v); // snap to the exact G
  });
  resetButton.addEventListener('click', () => { slider.value = GOLDEN_ANGLE.toFixed(2); draw(GOLDEN_ANGLE); });
  draw(GOLDEN_ANGLE);

  // Replay the opening: restart each seed's fade-in (CSS, staggered by --i) from the first seed,
  // at whatever angle the slider shows. With reduced motion there is no animation, and CSS hides it.
  if (replayButton) {
    if (!svg.getAnimations) replayButton.hidden = true;
    else replayButton.addEventListener('click', () => {
      for (const anim of svg.getAnimations({ subtree: true })) { anim.cancel(); anim.play(); }
    });
  }
}
