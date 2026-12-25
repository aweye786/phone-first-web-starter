import type { KeyValueStore } from '../src/lib/storage';

export function memoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const values = new Map(Object.entries(initial));
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => values.set(key, value),
  };
}

/**
 * Just enough of the DOM to run the notice and screen code in Node. Removing the
 * focused element moves focus to `body`, as browsers do.
 */
export class FakeElement extends EventTarget {
  readonly children: (FakeElement | string)[] = [];
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  private parent: FakeElement | null = null;
  textContent = '';
  value = '';
  hidden = false;

  constructor(
    readonly tag: string,
    private readonly page: FakePage,
  ) {
    super();
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  append(...nodes: (FakeElement | string)[]): void {
    for (const node of nodes) this.insert(node, this.children.length);
  }

  prepend(...nodes: (FakeElement | string)[]): void {
    nodes.forEach((node, index) => {
      this.insert(node, index);
    });
  }

  replaceChildren(...nodes: (FakeElement | string)[]): void {
    for (const child of [...this.children]) {
      if (typeof child !== 'string') child.remove();
    }
    this.children.length = 0;
    this.append(...nodes);
  }

  remove(): void {
    if (!this.parent) return;
    if (this.contains(this.page.activeElement)) this.page.activeElement = this.page.body;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }

  contains(node: unknown): boolean {
    return node === this || this.elements().some((child) => child.contains(node));
  }

  /** Every descendant, in document order. */
  descendants(): FakeElement[] {
    return this.elements().flatMap((child) => [child, ...child.descendants()]);
  }

  /** Supports only selectors of the form `[data-some-name]`. */
  querySelector(selector: string): FakeElement | null {
    const key = selector
      .slice('[data-'.length, -1)
      .replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase());
    return this.descendants().find((element) => key in element.dataset) ?? null;
  }

  focus(): void {
    this.page.activeElement = this;
  }

  click(): void {
    this.dispatchEvent(new Event('click'));
  }

  private elements(): FakeElement[] {
    return this.children.filter((child) => typeof child !== 'string');
  }

  private insert(node: FakeElement | string, index: number): void {
    if (typeof node !== 'string') node.parent = this;
    this.children.splice(index, 0, node);
  }
}

/** A stand-in `document` holding an empty `<main id="main">`. */
export class FakePage {
  readonly body: FakeElement = new FakeElement('body', this);
  readonly main: FakeElement = new FakeElement('main', this);
  activeElement: FakeElement = this.body;

  constructor() {
    this.main.setAttribute('id', 'main');
    this.body.append(this.main);
  }

  createElement(tag: string): FakeElement {
    return new FakeElement(tag, this);
  }

  getElementById(id: string): FakeElement | null {
    return this.body.descendants().find((element) => element.attributes.get('id') === id) ?? null;
  }

  button(label: string): FakeElement {
    const match = this.body
      .descendants()
      .find((element) => element.tag === 'button' && element.children.includes(label));
    if (!match) throw new Error(`No button labelled ${label}`);
    return match;
  }
}
