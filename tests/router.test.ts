import { describe, expect, it, vi } from 'vitest';
import { pathFromHash, startRouter, type RouterWindow } from '../src/router/router';

const routes = [{ path: '/' }, { path: '/search' }] as const;

function fakeWindow(initialHash = '') {
  const listeners = new Set<() => void>();
  const location = { hash: initialHash };

  return {
    location,
    history: {
      replaceState: vi.fn((_data: unknown, _unused: string, url: string) => {
        location.hash = url;
      }),
    },
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    navigate(hash: string) {
      location.hash = hash;
      for (const listener of listeners) listener();
    },
  } satisfies RouterWindow & { navigate(hash: string): void };
}

function start(initialHash = '') {
  const target = fakeWindow(initialHash);
  const onChange = vi.fn();
  const stop = startRouter({ routes, onChange, target });
  return { target, onChange, stop };
}

describe('pathFromHash', () => {
  it.each([
    ['', '/'],
    ['#', '/'],
    ['#/', '/'],
    ['#/search', '/search'],
    ['#/search/', '/search'],
    ['#/search?q=fig', '/search'],
    // Browsers report spaces and non-ASCII characters percent-encoded.
    ['#/saved%20items', '/saved items'],
    ['#/caf%C3%A9', '/café'],
    ['#/100%', '/100%'],
  ])('reads %j as %j', (hash, path) => {
    expect(pathFromHash(hash)).toBe(path);
  });

  it('ignores in-page anchors', () => {
    expect(pathFromHash('#help')).toBeNull();
  });
});

describe('startRouter', () => {
  it('shows the route in the address on first load', () => {
    const { onChange } = start('#/search');

    expect(onChange).toHaveBeenCalledExactlyOnceWith(routes[1], { isInitial: true });
  });

  it('follows later navigation', () => {
    const { target, onChange } = start();

    target.navigate('#/search');

    expect(onChange).toHaveBeenLastCalledWith(routes[1], { isInitial: false });
  });

  it('sends unknown paths home and corrects the address', () => {
    const { target, onChange } = start('#/missing');

    expect(onChange).toHaveBeenCalledExactlyOnceWith(routes[0], { isInitial: true });
    expect(target.location.hash).toBe('#/');
  });

  it('stays on the current screen for in-page anchors', () => {
    const { target, onChange } = start('#/search');

    target.navigate('#help');

    expect(onChange).toHaveBeenCalledOnce();
    expect(target.history.replaceState).not.toHaveBeenCalled();
  });

  it('does not render the same screen twice', () => {
    const { target, onChange } = start('#/search');

    target.navigate('#/search/');

    expect(onChange).toHaveBeenCalledOnce();
  });

  it('can be stopped', () => {
    const { target, onChange, stop } = start();

    stop();
    target.navigate('#/search');

    expect(onChange).toHaveBeenCalledOnce();
  });
});
