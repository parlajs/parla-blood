const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Shows that the text of `element` is new. */
export function fadeIn(element: Element): void {
  // A drag would restart the fade at every step, and the text would stay dim
  if (!calm.matches && element.getAnimations().length === 0) {
    element.animate({ opacity: [0.35, 1], translate: ['0 0.2rem', '0 0'] }, 200);
  }
}
