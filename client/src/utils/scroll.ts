/**
 * Scrolls the window to `top` (in px from the top of the document) - smoothly, unless the
 * visitor asked the system for reduced motion, in which case it jumps. Negative values are
 * clamped to the top. Browser only: call it from an event handler.
 */
export function scrollWindowTo(top: number) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: Math.max(top, 0), behavior: prefersReducedMotion ? "auto" : "smooth" });
}
