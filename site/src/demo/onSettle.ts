/** Calls `render` where a drag of `input` stops, not at every step it passes, as Parla's showcase does. */
export function onSettle(input: HTMLInputElement, render: () => void): void {
  let settle: ReturnType<typeof setTimeout> | undefined;
  input.addEventListener('input', () => {
    clearTimeout(settle);
    settle = setTimeout(render, 120);
  });
}
