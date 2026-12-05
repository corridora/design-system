// Marketing motion actions: scroll reveal and a one-time number count.
// Both are progressive enhancements: server-rendered content is fully visible, nothing moves with
// prefers-reduced-motion or without IntersectionObserver, and only transform/opacity animate (no layout shift).
// Durations, easing and distances come from the marketing motion tokens in tokens.css.

export interface RevealOptions {
  /** Elements to reveal, relative to the node (querySelectorAll with :scope). Default: the node itself. */
  targets?: string;
  /** Extra stagger steps before the first target (e.g. 1 to follow a sibling). */
  delay?: number;
  /** Highest stagger step, so long lists don't keep readers waiting. */
  maxSteps?: number;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Fades and lifts content in the first time it scrolls into view, staggering `targets`.
 * Content already on screen when the page loads is left as rendered (no flash).
 */
export function reveal(node: HTMLElement, options: RevealOptions = {}) {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window) || reduced()) return;
  if (node.getBoundingClientRect().top < innerHeight) return;
  const { targets, delay = 0, maxSteps = 5 } = options;
  const elements = targets ? [...node.querySelectorAll<HTMLElement>(targets)] : [node];
  const timing = 'var(--marketing-reveal-duration) var(--marketing-ease)';
  elements.forEach((element, index) => {
    const step = `calc(var(--marketing-reveal-stagger) * ${Math.min(index + delay, maxSteps)})`;
    element.style.opacity = '0';
    element.style.transform = 'translateY(var(--marketing-reveal-distance))';
    element.style.transition = `opacity ${timing} ${step}, transform ${timing} ${step}`;
  });
  const cleanup = (element: HTMLElement) => (event: TransitionEvent) => {
    if (event.target !== element || event.propertyName !== 'transform') return;
    element.style.removeProperty('transition');
  };
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    for (const element of elements) {
      element.addEventListener('transitionend', cleanup(element), { once: true });
      element.style.removeProperty('opacity');
      element.style.removeProperty('transform');
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  observer.observe(node);
  return { destroy: () => observer.disconnect() };
}

export interface CountOptions {
  /** Starting value as displayed, e.g. "1.3 s"; the node's own text (e.g. "410 ms") is the end value. */
  from: string;
}

const units: Record<string, number> = { ms: 1, s: 1000, min: 60000 };
const parse = (text: string) => {
  const match = /^\s*([\d.,]+)\s*([^\d\s]*)\s*$/.exec(text);
  return match ? { value: Number(match[1].replace(/,/g, '')), unit: match[2], decimals: (match[1].split('.')[1] ?? '').length } : undefined;
};

/**
 * Counts a figure from `from` to its rendered value once, when it first becomes visible
 * (including inside a scrolled or fading preview). Width is reserved for the widest frame.
 */
export function countUp(node: HTMLElement, { from }: CountOptions) {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window) || reduced()) return;
  const final = node.textContent ?? '', end = parse(final), start = parse(from);
  if (!end || !start) return;
  // Express the start in the end's unit when both are durations (1.3 s → 1300 ms).
  const startValue = start.unit === end.unit ? start.value
    : start.unit in units && end.unit in units ? start.value * units[start.unit] / units[end.unit] : undefined;
  if (startValue === undefined || startValue === end.value) return;
  const format = (value: number) => `${value.toFixed(end.decimals)}${end.unit ? ` ${end.unit}` : ''}`;
  // Reserve the widest frame up front (tabular digits), so the row never reflows while counting.
  node.style.display = 'inline-block';
  node.style.fontVariantNumeric = 'tabular-nums';
  node.style.textAlign = 'end';
  node.textContent = format(Math.max(startValue, end.value));
  node.style.minWidth = `${node.getBoundingClientRect().width}px`;
  node.textContent = final;
  const duration = parseFloat(getComputedStyle(node).getPropertyValue('--marketing-count-duration')) || 900;
  let frame = 0;
  const run = () => {
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration), eased = 1 - Math.pow(1 - t, 3);
      node.textContent = t < 1 ? format(startValue + (end.value - startValue) * eased) : final;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    node.textContent = format(startValue);
    frame = requestAnimationFrame(tick);
  };
  // Wait until the figure is actually visible: on screen and past any entrance fade of its ancestors.
  const visible = () => typeof node.checkVisibility !== 'function' || node.checkVisibility({ opacityProperty: true });
  const waitVisible = () => { if (visible()) run(); else frame = requestAnimationFrame(waitVisible); };
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    waitVisible();
  });
  observer.observe(node);
  return { destroy: () => { observer.disconnect(); cancelAnimationFrame(frame); } };
}
