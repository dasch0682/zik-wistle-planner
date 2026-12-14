// BrentOptimizer has no fixture of its own. Here: functions with known minima, the
// "best point" rule, the goal type and errors. Comparison to the Java output is done
// through PlayingRange.
import { describe, expect, it } from 'vitest';
import {
  BrentOptimizer,
  NotStrictlyPositiveException,
  NumberIsTooSmallException,
  OutOfRangeException,
  SearchInterval,
} from '../../src/engine/math/BrentOptimizer.ts';
import {
  NumberIsTooLargeException,
  TooManyEvaluationsException,
  type UnivariateFunction,
} from '../../src/engine/math/BrentSolver.ts';

const fn = (value: (x: number) => number): UnivariateFunction => ({ value });

describe('BrentOptimizer', () => {
  // PlayingRange settings: new BrentOptimizer(0.0001, 0.0001), MaxEval(50),
  // SearchInterval(lo, hi, 0.5 * (lo + hi)).
  const rel = 0.0001;
  const abs = 0.0001;

  const cases: [string, (x: number) => number, number, number, number][] = [
    ['(x - 1)^2', (x) => (x - 1) * (x - 1), -3, 5, 1],
    ['cos x', Math.cos, 2, 5, Math.PI],
    ['x^4 - 3x', (x) => x ** 4 - 3 * x, 0, 2, Math.cbrt(0.75)],
    ['exp x - 2x', (x) => Math.exp(x) - 2 * x, -1, 3, Math.LN2],
    ['|x - 0.3|', (x) => Math.abs(x - 0.3), 0, 1, 0.3],
    ['frequency-like: ((x - 523.25) / 100)^2', (x) => ((x - 523.25) / 100) ** 2, 400, 700, 523.25],
  ];

  it.each(cases)('finds the minimum of %s', (_label, f, lo, hi, xMin) => {
    const optimizer = new BrentOptimizer(rel, abs);
    const result = optimizer.optimize('MINIMIZE', fn(f), 50, new SearchInterval(lo, hi, 0.5 * (lo + hi)));
    // On Brent's stopping criterion, the bracket [a, b] around x is within 2 tol1 of x,
    // with tol1 = rel |x| + abs.
    const tol2 = 2 * (rel * Math.abs(result.getPoint()) + abs);
    expect(Math.abs(result.getPoint() - xMin)).toBeLessThanOrEqual(tol2);
    expect(result.getValue()).toBe(f(result.getPoint()));
    expect(optimizer.getEvaluations()).toBeLessThanOrEqual(50);
    expect(optimizer.getMaxEvaluations()).toBe(50);
  });

  it('finds a maximum with MAXIMIZE and reports the unnegated value', () => {
    const optimizer = new BrentOptimizer(rel, abs);
    const f = (x: number) => Math.sin(x);
    const result = optimizer.optimize('MAXIMIZE', fn(f), 50, new SearchInterval(0, 3));
    expect(Math.abs(result.getPoint() - Math.PI / 2)).toBeLessThanOrEqual(2 * (rel * Math.PI / 2 + abs));
    expect(result.getValue()).toBe(f(result.getPoint()));
  });

  it('returns the best point evaluated, never worse than the start', () => {
    const optimizer = new BrentOptimizer(rel, abs);
    const seen: [number, number][] = [];
    const f = (x: number) => {
      const y = (x - 0.7) ** 2 + 0.1 * Math.sin(20 * x);
      seen.push([x, y]);
      return y;
    };
    const result = optimizer.optimize('MINIMIZE', fn(f), 50, new SearchInterval(0, 2, 1));
    const bestValue = Math.min(...seen.map(([, y]) => y));
    expect(result.getValue()).toBe(bestValue);
    expect(seen.length).toBe(optimizer.getEvaluations());
    expect(seen[0]).toEqual([1, f(1)]);
  });

  it('allows exactly maxEval evaluations, then throws before evaluating', () => {
    const optimizer = new BrentOptimizer(rel, abs);
    let calls = 0;
    const f = fn((x) => {
      calls += 1;
      return (x - 1) * (x - 1);
    });
    expect(() => optimizer.optimize('MINIMIZE', f, 3, new SearchInterval(-3, 5))).toThrow(
      TooManyEvaluationsException,
    );
    expect(calls).toBe(3);
  });

  it('is reusable: counters are reset on each call', () => {
    const optimizer = new BrentOptimizer(rel, abs);
    const f = fn((x) => (x - 1) * (x - 1));
    const first = optimizer.optimize('MINIMIZE', f, 50, new SearchInterval(-3, 5));
    const evaluations = optimizer.getEvaluations();
    const second = optimizer.optimize('MINIMIZE', f, 50, new SearchInterval(-3, 5));
    expect(second.getPoint()).toBe(first.getPoint());
    expect(optimizer.getEvaluations()).toBe(evaluations);
  });

  it('validates its constructor arguments', () => {
    expect(() => new BrentOptimizer(Number.EPSILON, 1e-4)).toThrow(NumberIsTooSmallException);
    expect(() => new BrentOptimizer(2 * Number.EPSILON, 1e-4)).not.toThrow();
    expect(() => new BrentOptimizer(1e-4, 0)).toThrow(NotStrictlyPositiveException);
  });
});

describe('SearchInterval', () => {
  it('defaults the start to the middle and validates its bounds', () => {
    const interval = new SearchInterval(2, 6);
    expect([interval.getMin(), interval.getMax(), interval.getStartValue()]).toEqual([2, 6, 4]);
    expect(() => new SearchInterval(6, 2)).toThrow(NumberIsTooLargeException);
    expect(() => new SearchInterval(2, 2)).toThrow(NumberIsTooLargeException);
    expect(() => new SearchInterval(2, 6, 7)).toThrow(OutOfRangeException);
    expect(new SearchInterval(2, 6, 6).getStartValue()).toBe(6);
  });
});
