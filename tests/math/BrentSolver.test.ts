// BrentSolver has no fixture of its own. Here: functions with known roots, endpoint
// behaviour and errors. Comparison to the Java output is done through PlayingRange.
import { describe, expect, it } from 'vitest';
import {
  BrentSolver,
  NoBracketingException,
  NumberIsTooLargeException,
  TooManyEvaluationsException,
  type UnivariateFunction,
} from '../../src/engine/math/BrentSolver.ts';
import { loadFixture } from '../support/fixtures.ts';

const fn = (value: (x: number) => number): UnivariateFunction => ({ value });

describe('BrentSolver', () => {
  it('has the commons-math3 default accuracies recorded in fixtures/java/index.json', () => {
    const defaults = loadFixture('index.json').header.brentSolverDefaults;
    const solver = new BrentSolver();
    expect(solver.getAbsoluteAccuracy()).toBe(defaults.absoluteAccuracy);
    expect(solver.getRelativeAccuracy()).toBe(defaults.relativeAccuracy);
    expect(solver.getFunctionValueAccuracy()).toBe(defaults.functionValueAccuracy);
  });

  const cases: [string, (x: number) => number, number, number, number][] = [
    ['x^2 - 2', (x) => x * x - 2, 0, 2, Math.SQRT2],
    ['cos x', Math.cos, 0, 3, Math.PI / 2],
    ['exp x - 2', (x) => Math.exp(x) - 2, -1, 3, Math.LN2],
    ['sin x near pi', Math.sin, 3, 4, Math.PI],
    ['x^3 - 8 (root in [start, max])', (x) => x * x * x - 8, 0, 3, 2],
    ['steep 1e6 (x - 0.123)', (x) => 1e6 * (x - 0.123), 0, 10, 0.123],
    ['frequency-like: 440 - x', (x) => 440 - x, 300, 700, 440],
  ];

  it.each(cases)('finds the root of %s', (_label, f, min, max, root) => {
    const solver = new BrentSolver();
    const x = solver.solve(50, fn(f), min, max);
    // Brent's stopping criterion: |x - root| <= 2 eps |x| + t.
    const tol = 2 * solver.getRelativeAccuracy() * Math.abs(x) + solver.getAbsoluteAccuracy();
    expect(Math.abs(x - root)).toBeLessThanOrEqual(tol);
    expect(solver.getEvaluations()).toBeLessThanOrEqual(50);
    expect(solver.getMaxEvaluations()).toBe(50);
    expect(solver.getMin()).toBe(min);
    expect(solver.getMax()).toBe(max);
    expect(solver.getStartValue()).toBe(min + 0.5 * (max - min));
  });

  it('uses an explicit start value', () => {
    const solver = new BrentSolver();
    const x = solver.solve(50, fn((x) => x * x - 2), 0, 2, 1.9);
    expect(Math.abs(x - Math.SQRT2)).toBeLessThanOrEqual(1e-6);
    expect(solver.getStartValue()).toBe(1.9);
  });

  it('returns the start value exactly when |f(start)| <= functionValueAccuracy', () => {
    const solver = new BrentSolver();
    expect(solver.solve(50, fn((x) => x - 0.5 + 5e-16), 0, 1)).toBe(0.5);
    expect(solver.getEvaluations()).toBe(1);
  });

  it('returns min exactly when f(min) is zero', () => {
    const solver = new BrentSolver();
    expect(solver.solve(50, fn((x) => x), 0, 1)).toBe(0);
    expect(solver.getEvaluations()).toBe(2);
  });

  it('returns max exactly when f(max) is zero', () => {
    const solver = new BrentSolver();
    expect(solver.solve(50, fn((x) => x - 1), 0, 1)).toBe(1);
    expect(solver.getEvaluations()).toBe(3);
  });

  it('throws NoBracketingException when the endpoints and start have the same sign', () => {
    const solver = new BrentSolver();
    let error: unknown;
    try {
      solver.solve(50, fn((x) => x * x + 1), -1, 2);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(NoBracketingException);
    const nb = error as NoBracketingException;
    expect([nb.lo, nb.hi, nb.fLo, nb.fHi]).toEqual([-1, 2, 2, 5]);
    expect(solver.getEvaluations()).toBe(3);
  });

  it('throws NoBracketingException for two roots inside the interval with the start outside them', () => {
    // f(0) > 0, f(0.5) > 0, f(1) > 0, roots at 0.7 and 0.9.
    const f = fn((x) => (x - 0.7) * (x - 0.9));
    expect(() => new BrentSolver().solve(50, f, 0, 1)).toThrow(NoBracketingException);
  });

  it('throws NumberIsTooLargeException when min < start < max does not hold', () => {
    const f = fn((x) => x);
    expect(() => new BrentSolver().solve(50, f, 1, 1)).toThrow(NumberIsTooLargeException);
    expect(() => new BrentSolver().solve(50, f, 2, 1)).toThrow(NumberIsTooLargeException);
    expect(() => new BrentSolver().solve(50, f, 0, 1, 1)).toThrow(NumberIsTooLargeException);
    expect(() => new BrentSolver().solve(50, f, 0, 1, -1)).toThrow(NumberIsTooLargeException);
  });

  it('throws TooManyEvaluationsException beyond maxEval evaluations', () => {
    const f = fn((x) => x * x - 2);
    // Start 1, min 0 and max 2 take 3 evaluations: the third one exceeds maxEval = 2.
    expect(() => new BrentSolver().solve(2, f, 0, 2)).toThrow(TooManyEvaluationsException);
    // maxEval evaluations are allowed: maxEval = 3 reaches the iterations, then fails.
    expect(() => new BrentSolver().solve(3, f, 0, 2)).toThrow(TooManyEvaluationsException);
  });

  it('resets the evaluation count at each solve', () => {
    const solver = new BrentSolver();
    solver.solve(50, fn((x) => x * x - 2), 0, 2);
    const first = solver.getEvaluations();
    solver.solve(50, fn((x) => x * x - 2), 0, 2);
    expect(solver.getEvaluations()).toBe(first);
  });
});
