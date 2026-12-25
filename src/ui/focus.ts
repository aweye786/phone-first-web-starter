/**
 * Runs `remove`, which takes `region` or something inside it off the page.
 *
 * The rule: if focus was inside `region`, it moves to the main content, rather
 * than falling back to `<body>`. Focus that was anywhere else stays where it is.
 */
export function removeKeepingFocus(region: Element, remove: () => void): void {
  const hadFocus = region.contains(document.activeElement);
  remove();
  // No scrolling: the reader has not asked to go anywhere.
  if (hadFocus) document.getElementById('main')?.focus({ preventScroll: true });
}
