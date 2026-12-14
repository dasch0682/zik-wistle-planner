import { readFileSync } from 'node:fs';
import { expect } from 'vitest';

/** Loads a Java reference output, path relative to fixtures/java/. */
export function loadFixture<T = any>(path: string): T {
  const url = new URL(`../../fixtures/java/${path}`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8')) as T;
}

/** Default relative tolerance against Java. Loosen only locally, with the measured deviation in a comment. */
export const REL_TOL = 1e-12;

export function relativeError(actual: number, expected: number): number {
  if (actual === expected) return 0;
  return Math.abs(actual - expected) / Math.max(Math.abs(actual), Math.abs(expected));
}

export function expectClose(actual: number, expected: number, label = '', relTol = REL_TOL): void {
  const error = relativeError(actual, expected);
  expect(error <= relTol, `${label}: got ${actual}, Java ${expected}, relative error ${error}`).toBe(true);
}
