// BOBYQAOptimizer against fixtures/java/math/bobyqa.json: commons-math3 3.6.1 BOBYQA run by the
// Java program on test functions, with WIDesigner-like settings (2n+1 points, radius rule of
// BaseObjectiveFunction). Each evaluated point and value, the evaluation count, the final point
// and value are compared.
import { describe, expect, it } from 'vitest';
import {
  BOBYQAOptimizer,
  MathIllegalStateException,
  type MultivariateFunction,
  SimpleBounds,
  StartPointOutOfBoundsException,
} from '../../src/engine/math/BOBYQAOptimizer.ts';
import { NumberIsTooSmallException, OutOfRangeException } from '../../src/engine/math/BrentOptimizer.ts';
import { TooManyEvaluationsException } from '../../src/engine/math/BrentSolver.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

interface Stage {
  function: string;
  formula: string;
  goal: 'MINIMIZE';
  maxEval: number;
  initialGuess: number[];
  lower: number[];
  upper: number[];
  exception: string | null;
  exceptionMax?: number;
  exceptionMessage?: string;
  evaluations: number;
  point: number[] | null;
  value: number | null;
  evaluatedValues: number[];
  evaluatedPoints: number[][];
}

interface Case {
  id: string;
  note: string;
  nInterpolationPoints: number;
  initialTrustRegionRadius: number;
  stoppingTrustRegionRadius: number;
  stages: Stage[];
}

const fixture = loadFixture<{ cases: Case[] }>('math/bobyqa.json');

// Test functions of tools/java-fixtures/src/zik/fixtures/BobyqaFixtures.java, same operation order.
function rosenbrock(x: number[]): number {
  const a = x[1]! - x[0]! * x[0]!;
  const b = 1 - x[0]!;
  return 100 * a * a + b * b;
}

function coupledQuadratic(c: number[], w: number[]): (x: number[]) => number {
  return (x) => {
    const n = x.length;
    const d: number[] = [];
    for (let i = 0; i < n; i++) {
      d.push(x[i]! - c[i]!);
    }
    let f = 0;
    for (let i = 0; i < n; i++) {
      f += w[i]! * d[i]! * d[i]!;
    }
    for (let i = 0; i < n - 1; i++) {
      f += d[i]! * d[i + 1]!;
    }
    return f;
  };
}

function powellSingular(x: number[]): number {
  const a = x[0]! + 10 * x[1]!;
  const b = x[2]! - x[3]!;
  const c = x[1]! - 2 * x[2]!;
  const d = x[0]! - x[3]!;
  return a * a + 5 * (b * b) + c * c * (c * c) + 10 * (d * d * (d * d));
}

// Quadratic g.x + 0.5 x'Hx, plus sum x^4 (kind 1) or sum |x - 0.25| (kind 2).
function polynomial(kind: 0 | 1 | 2, h: number[][], g: number[]): (x: number[]) => number {
  return (x) => {
    const n = x.length;
    let f = 0;
    for (let i = 0; i < n; i++) {
      f += g[i]! * x[i]!;
      for (let j = 0; j < n; j++) {
        f += 0.5 * h[i]![j]! * x[i]! * x[j]!;
      }
    }
    if (kind === 1) {
      for (let i = 0; i < n; i++) {
        f += x[i]! * x[i]! * x[i]! * x[i]!;
      }
    }
    if (kind === 2) {
      for (let i = 0; i < n; i++) {
        f += Math.abs(x[i]! - 0.25);
      }
    }
    return f;
  };
}

const functions: Record<string, (x: number[]) => number> = {
  rosenbrock,
  'quadratic-6d': coupledQuadratic([0.25, 0.03, 0.025, -0.001, 0.04, 0.007], [2, 3, 4, 5, 6, 7]),
  'quadratic-6d-first-stage': coupledQuadratic([0.45, 0.02, 0.035, 0.01, 0.02, 0.005], [2, 2, 2, 2, 2, 2]),
  'quadratic-4d': coupledQuadratic([0.3, 0.8, 1.5, -0.2], [1, 2, 3, 4]),
  'powell-singular': powellSingular,
  'poly-a': polynomial(
    2,
    [
      [-1.875, 0, 0.5, -0.875, 0.5],
      [0, -1, -1.75, 1.875, 0.875],
      [0.5, -1.75, 0.25, -1.5, 1.75],
      [-0.875, 1.875, -1.5, 0.25, 1.625],
      [0.5, 0.875, 1.75, 1.625, -0.75],
    ],
    [-0.125, -0.5, 0.5, 0.375, 1.875],
  ),
  'poly-b': polynomial(
    1,
    [
      [1.625, -0.375, -1.75, -0.25, -0.75, 0.25],
      [-0.375, 1.5, 1.125, -0.75, 0.375, -2],
      [-1.75, 1.125, -0.25, 1.25, -1.25, -0.75],
      [-0.25, -0.75, 1.25, 1.75, 0.5, -0.75],
      [-0.75, 0.375, -1.25, 0.5, 0, 1.375],
      [0.25, -2, -0.75, -0.75, 1.375, -1.125],
    ],
    [-1.375, 0.25, 1.25, 1.375, 0.5, 1.375],
  ),
  'poly-c': polynomial(
    2,
    [
      [1.375, -0.875, 0.5, -0.5, 0.125],
      [-0.875, -1.5, -2, -1.75, -0.875],
      [0.5, -2, 1.875, 0.5, 1.625],
      [-0.5, -1.75, 0.5, -1.375, -1.5],
      [0.125, -0.875, 1.625, -1.5, -0.75],
    ],
    [-0.625, 0.625, -1.875, 1.5, 1],
  ),
  'poly-d': polynomial(
    2,
    [
      [2, 0.125, -1.25, 1.25, -1.25],
      [0.125, -1, -1.625, -1.875, 0.125],
      [-1.25, -1.625, 0.5, -2, 0],
      [1.25, -1.875, -2, 0, -0.875],
      [-1.25, 0.125, 0, -0.875, 0],
    ],
    [-0.625, -0.625, -0.25, 0, 0.625],
  ),
  'poly-e': polynomial(
    1,
    [
      [-1.875, 1.125, 1.625, 1, 1.25, 1.875],
      [1.125, -0.625, -1.375, 1.25, 1, -0.75],
      [1.625, -1.375, -1.875, 1.75, 0.125, -1.25],
      [1, 1.25, 1.75, -2, 1.625, 1.875],
      [1.25, 1, 0.125, 1.625, -0.25, -1.5],
      [1.875, -0.75, -1.25, 1.875, -1.5, 0.625],
    ],
    [-1.125, 0.125, -1.25, 1.75, 0.125, -0.25],
  ),
};

function recorder(f: (x: number[]) => number) {
  const points: number[][] = [];
  const values: number[] = [];
  const fn: MultivariateFunction = {
    value(x) {
      const v = f(x);
      points.push(x.slice());
      values.push(v);
      return v;
    },
  };
  return { fn, points, values };
}

describe('BOBYQAOptimizer against commons-math3 3.6.1', () => {
  it('has the expected cases', () => {
    expect(fixture.cases.map((c) => c.id)).toEqual([
      'rosenbrock-2d',
      'rosenbrock-2d-6-points',
      'quadratic-6d-active-bounds',
      'quadratic-4d-start-near-bounds',
      'powell-singular-4d',
      'rosenbrock-2d-too-many-evaluations',
      'two-stage-6d',
      'poly-a-5d',
      'poly-b-6d',
      'poly-c-5d',
      'poly-d-5d',
      'poly-e-6d-trust-region-failure',
    ]);
  });

  it.each(fixture.cases.map((c) => [c.id, c] as const))('%s', (_id, c) => {
    // One optimizer for all the stages, as in ObjectiveFunctionOptimizer.runBobyqa.
    const optimizer = new BOBYQAOptimizer(c.nInterpolationPoints, c.initialTrustRegionRadius, c.stoppingTrustRegionRadius);
    let previousPoint: number[] | null = null;
    for (const [s, stage] of c.stages.entries()) {
      const f = functions[stage.function];
      expect(f, stage.function).toBeDefined();
      const rec = recorder(f!);
      // The fixture records the start point and MaxEval actually used.
      if (s > 0 && previousPoint) {
        expect(stage.initialGuess).toEqual(previousPoint);
      }
      const bounds = new SimpleBounds(stage.lower, stage.upper);
      const label = `${c.id} stage ${s}`;

      if (stage.exception === null) {
        const result = optimizer.optimize('MINIMIZE', rec.fn, stage.maxEval, stage.initialGuess, bounds);
        expect(optimizer.getEvaluations(), `${label}: evaluations`).toBe(stage.evaluations);
        compareSequence(label, rec, stage);
        const point = result.getPoint();
        expect(point.length).toBe(stage.point!.length);
        point.forEach((x, i) => expectClose(x, stage.point![i]!, `${label}: point[${i}]`));
        expectClose(result.getValue(), stage.value!, `${label}: value`);
        expect(point).toEqual(stage.point);
        expect(result.getValue()).toBe(stage.value);
        previousPoint = point;
      } else {
        let error: unknown = null;
        try {
          optimizer.optimize('MINIMIZE', rec.fn, stage.maxEval, stage.initialGuess, bounds);
        } catch (e) {
          error = e;
        }
        if (stage.exception === 'TooManyEvaluationsException') {
          expect(error).toBeInstanceOf(TooManyEvaluationsException);
          // Incrementor: the count is incremented before the check, so it ends at maxEval + 1.
          expect(stage.evaluations).toBe(stage.maxEval + 1);
        } else {
          expect(stage.exception).toBe('MathIllegalStateException');
          expect(error).toBeInstanceOf(MathIllegalStateException);
          expect((error as Error).message).toBe(stage.exceptionMessage);
        }
        expect(optimizer.getEvaluations(), `${label}: evaluations`).toBe(stage.evaluations);
        compareSequence(label, rec, stage);
        previousPoint = null;
      }
    }
  });
});

function compareSequence(label: string, rec: { points: number[][]; values: number[] }, stage: Stage): void {
  expect(rec.values.length, `${label}: number of evaluated points`).toBe(stage.evaluatedValues.length);
  let nonIdentical = 0;
  rec.values.forEach((v, k) => {
    rec.points[k]!.forEach((x, i) => {
      const java = stage.evaluatedPoints[k]![i]!;
      expectClose(x, java, `${label}: evaluation ${k}, x[${i}]`);
      if (!Object.is(x, java)) nonIdentical++;
    });
    expectClose(v, stage.evaluatedValues[k]!, `${label}: evaluation ${k}, value`);
    if (!Object.is(v, stage.evaluatedValues[k]!)) nonIdentical++;
  });
  // Measured 2026-12-14: every evaluated point and value is bit-identical to the Java run
  // (same operation order, test functions using only +, -, *, abs). Keep it that way.
  expect(nonIdentical, `${label}: values not bit-identical to Java`).toBe(0);
}

describe('BOBYQAOptimizer checks', () => {
  const quad = { value: (x: number[]) => x.reduce((acc, v) => acc + v * v, 0) };

  it('rejects a problem of dimension 1', () => {
    const optimizer = new BOBYQAOptimizer(3, 0.1, 1e-9);
    expect(() => optimizer.optimize('MINIMIZE', quad, 100, [0.5], new SimpleBounds([0], [1]))).toThrow(
      NumberIsTooSmallException,
    );
  });

  it('rejects a number of interpolation points outside [n+2, (n+1)(n+2)/2]', () => {
    const bounds = new SimpleBounds([0, 0], [1, 1]);
    expect(() => new BOBYQAOptimizer(3, 0.1, 1e-9).optimize('MINIMIZE', quad, 100, [0.5, 0.5], bounds)).toThrow(
      OutOfRangeException,
    );
    expect(() => new BOBYQAOptimizer(7, 0.1, 1e-9).optimize('MINIMIZE', quad, 100, [0.5, 0.5], bounds)).toThrow(
      OutOfRangeException,
    );
  });

  it('rejects a start point outside the bounds', () => {
    const optimizer = new BOBYQAOptimizer(5, 0.1, 1e-9);
    expect(() => optimizer.optimize('MINIMIZE', quad, 100, [1.5, 0.5], new SimpleBounds([0, 0], [1, 1]))).toThrow(
      StartPointOutOfBoundsException,
    );
  });
});
