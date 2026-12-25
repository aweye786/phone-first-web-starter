import { describe, expect, it } from 'vitest';
import tokens from '../src/styles/tokens.css?raw';

/** The declarations inside the rule that starts with `selector`. */
function declarations(selector: string): string[] {
  const body = tokens.split(`${selector} {`)[1]?.split('}')[0] ?? '';
  return body
    .split(';')
    .map((line) => line.trim())
    .filter(Boolean);
}

describe('design tokens', () => {
  it('uses the same dark values for the device setting and the manual choice', () => {
    const fromDevice = declarations(":root:not([data-theme='light'])");

    expect(fromDevice.length).toBeGreaterThan(0);
    expect(declarations(":root[data-theme='dark']")).toEqual(fromDevice);
  });
});
