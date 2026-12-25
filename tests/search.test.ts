import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppContext } from '../src/screens/screen';
import { search } from '../src/screens/search';
import { FakePage, type FakeElement } from './fakes';

let page: FakePage;

beforeEach(() => {
  page = new FakePage();
  vi.stubGlobal('document', page);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  search.render(page.main as unknown as HTMLElement, {} as AppContext);

  function find(matches: (element: FakeElement) => boolean): FakeElement {
    const element = page.main.descendants().find(matches);
    if (!element) throw new Error('The screen is missing an element');
    return element;
  }

  return {
    form: find((element) => element.tag === 'form'),
    input: find((element) => element.tag === 'input'),
    status: find((element) => element.attributes.get('role') === 'status'),
  };
}

describe('the search field', () => {
  it('sits in a search form, so that Enter submits it', () => {
    const { form, input } = setup();

    expect(form.attributes.get('role')).toBe('search');
    expect(form.contains(input)).toBe(true);
  });

  it('on submit, leaves the field for the result count without reloading', () => {
    const { form, input, status } = setup();
    input.focus();
    const submit = new Event('submit', { cancelable: true });

    form.dispatchEvent(submit);

    expect(submit.defaultPrevented).toBe(true);
    // Moving focus off the field is what puts the on-screen keyboard away.
    expect(page.activeElement).toBe(status);
    expect(status.attributes.get('tabindex')).toBe('-1');
  });
});
