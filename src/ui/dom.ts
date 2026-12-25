type Attributes = Record<string, string | boolean | undefined>;

/**
 * Creates an element. Strings are added as text, never parsed as HTML, so user
 * input is safe to pass in.
 *
 * A `true` attribute is added without a value; `false` and `undefined` are left out.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);

  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) element.setAttribute(name, '');
    else if (typeof value === 'string') element.setAttribute(name, value);
  }

  element.append(...children);
  return element;
}
