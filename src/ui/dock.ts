/**
 * Stops the dock (notices and tab bar) covering whatever has focus.
 *
 * Its height is published as `--dock-height`, which `scroll-padding-bottom` uses
 * when the browser scrolls a control into view. A notice can also appear on top
 * of a control that already has focus, so that control is scrolled clear.
 */
export function keepFocusClearOfDock(dock: HTMLElement, main: HTMLElement): void {
  new ResizeObserver(() => {
    const { top: dockTop, height } = dock.getBoundingClientRect();
    document.documentElement.style.setProperty('--dock-height', `${Math.ceil(height)}px`);

    // `main` itself is focused after navigation; scrolling to it would be a jump.
    const focused = document.activeElement;
    if (!focused || focused === main || !main.contains(focused)) return;

    // Leave alone a control that the reader has scrolled off the screen.
    const { top, bottom } = focused.getBoundingClientRect();
    if (bottom > dockTop && top < window.innerHeight) focused.scrollIntoView({ block: 'nearest' });
  }).observe(dock);
}
