/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Ported from Apache Commons Math 3.6.1, org/apache/commons/math3/analysis/solvers/:
// BrentSolver.java, with the parts of AbstractUnivariateSolver.java,
// BaseAbstractUnivariateSolver.java and UnivariateSolverUtils.java it uses, the evaluation
// counter of util/IntegerSequence.java (Incrementor), util/Precision.equals(double, double)
// and the exceptions it throws (org/apache/commons/math3/exception/).
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Only what WIDesigner's PlayingRange uses is kept: the no-argument constructor
// and solve(maxEval, f, min, max[, startValue]).

/** org.apache.commons.math3.analysis.UnivariateFunction. */
export interface UnivariateFunction {
  value(x: number): number;
}

/** NoBracketingException: function values at the endpoints have the same sign. */
export class NoBracketingException extends Error {
  readonly lo: number;
  readonly hi: number;
  readonly fLo: number;
  readonly fHi: number;

  constructor(lo: number, hi: number, fLo: number, fHi: number) {
    super(
      `function values at endpoints do not have different signs, endpoints: [${lo}, ${hi}], values: [${fLo}, ${fHi}]`,
    );
    this.name = 'NoBracketingException';
    this.lo = lo;
    this.hi = hi;
    this.fLo = fLo;
    this.fHi = fHi;
  }
}

/** TooManyEvaluationsException: the maximal number of evaluations is exceeded. */
export class TooManyEvaluationsException extends Error {
  readonly max: number;

  constructor(max: number) {
    super(`illegal state: maximal count (${max}) exceeded: evaluations`);
    this.name = 'TooManyEvaluationsException';
    this.max = max;
  }
}

/** NumberIsTooLargeException, as thrown by UnivariateSolverUtils.verifyInterval. */
export class NumberIsTooLargeException extends Error {
  constructor(lower: number, upper: number) {
    super(`endpoints do not specify an interval: [${lower}, ${upper}]`);
    this.name = 'NumberIsTooLargeException';
  }
}

/** BrentSolver.DEFAULT_ABSOLUTE_ACCURACY. */
const DEFAULT_ABSOLUTE_ACCURACY = 1e-6;
/** BaseAbstractUnivariateSolver.DEFAULT_RELATIVE_ACCURACY. */
const DEFAULT_RELATIVE_ACCURACY = 1e-14;
/** BaseAbstractUnivariateSolver.DEFAULT_FUNCTION_VALUE_ACCURACY. */
const DEFAULT_FUNCTION_VALUE_ACCURACY = 1e-15;

/** UnivariateSolverUtils.verifyInterval. */
function verifyInterval(lower: number, upper: number): void {
  if (lower >= upper) {
    throw new NumberIsTooLargeException(lower, upper);
  }
}

/**
 * Precision.equals(x, 0) with maxUlps = 1. For y = 0 the ulp comparison of raw bits
 * reduces to: x is +0, -0, +Double.MIN_VALUE or -Double.MIN_VALUE (NaN excluded).
 */
function equalsZero(x: number): boolean {
  return Math.abs(x) <= Number.MIN_VALUE;
}

/**
 * Brent algorithm for finding zeros of real univariate functions
 * (R. P. Brent, Algorithms for Minimization Without Derivatives, ch. 4).
 * The interval must bracket the root.
 */
export class BrentSolver {
  private readonly functionValueAccuracy: number;
  private readonly absoluteAccuracy: number;
  private readonly relativeAccuracy: number;
  // IntegerSequence.Incrementor state: count and maximal count.
  private evaluationCount = 0;
  private maximalCount = 0;
  private searchMin = 0;
  private searchMax = 0;
  private searchStart = 0;
  private function: UnivariateFunction | null = null;

  constructor() {
    this.absoluteAccuracy = DEFAULT_ABSOLUTE_ACCURACY;
    this.relativeAccuracy = DEFAULT_RELATIVE_ACCURACY;
    this.functionValueAccuracy = DEFAULT_FUNCTION_VALUE_ACCURACY;
  }

  getMaxEvaluations(): number {
    return this.maximalCount;
  }

  getEvaluations(): number {
    return this.evaluationCount;
  }

  getMin(): number {
    return this.searchMin;
  }

  getMax(): number {
    return this.searchMax;
  }

  getStartValue(): number {
    return this.searchStart;
  }

  getAbsoluteAccuracy(): number {
    return this.absoluteAccuracy;
  }

  getRelativeAccuracy(): number {
    return this.relativeAccuracy;
  }

  getFunctionValueAccuracy(): number {
    return this.functionValueAccuracy;
  }

  /**
   * Solve for a zero in [min, max]. Without startValue, the start is the middle of the
   * interval, as in BaseAbstractUnivariateSolver.solve(maxEval, f, min, max).
   * @throws NoBracketingException if neither [min, start] nor [start, max] brackets a zero.
   * @throws TooManyEvaluationsException if more than maxEval evaluations are needed.
   * @throws NumberIsTooLargeException if min < start < max does not hold.
   */
  solve(maxEval: number, f: UnivariateFunction, min: number, max: number, startValue?: number): number {
    const start = startValue === undefined ? min + 0.5 * (max - min) : startValue;
    this.setup(maxEval, f, min, max, start);
    return this.doSolve();
  }

  private setup(maxEval: number, f: UnivariateFunction, min: number, max: number, startValue: number): void {
    this.searchMin = min;
    this.searchMax = max;
    this.searchStart = startValue;
    this.function = f;
    this.maximalCount = maxEval;
    this.evaluationCount = 0;
  }

  /** BaseAbstractUnivariateSolver.computeObjectiveValue. */
  private computeObjectiveValue(point: number): number {
    this.incrementEvaluationCount();
    return (this.function as UnivariateFunction).value(point);
  }

  /**
   * Incrementor.increment(): throws when the count has already reached the maximum,
   * so maxEval evaluations are allowed and the next one throws.
   */
  private incrementEvaluationCount(): void {
    if (!(this.evaluationCount < this.maximalCount)) {
      throw new TooManyEvaluationsException(this.maximalCount);
    }
    this.evaluationCount += 1;
  }

  private doSolve(): number {
    const min = this.getMin();
    const max = this.getMax();
    const initial = this.getStartValue();
    const functionValueAccuracy = this.getFunctionValueAccuracy();

    // UnivariateSolverUtils.verifySequence.
    verifyInterval(min, initial);
    verifyInterval(initial, max);

    // Return the initial guess if it is good enough.
    const yInitial = this.computeObjectiveValue(initial);
    if (Math.abs(yInitial) <= functionValueAccuracy) {
      return initial;
    }

    // Return the first endpoint if it is good enough.
    const yMin = this.computeObjectiveValue(min);
    if (Math.abs(yMin) <= functionValueAccuracy) {
      return min;
    }

    // Reduce interval if min and initial bracket the root.
    if (yInitial * yMin < 0) {
      return this.brent(min, initial, yMin, yInitial);
    }

    // Return the second endpoint if it is good enough.
    const yMax = this.computeObjectiveValue(max);
    if (Math.abs(yMax) <= functionValueAccuracy) {
      return max;
    }

    // Reduce interval if initial and max bracket the root.
    if (yInitial * yMax < 0) {
      return this.brent(initial, max, yInitial, yMax);
    }

    throw new NoBracketingException(min, max, yMin, yMax);
  }

  private brent(lo: number, hi: number, fLo: number, fHi: number): number {
    let a = lo;
    let fa = fLo;
    let b = hi;
    let fb = fHi;
    let c = a;
    let fc = fa;
    let d = b - a;
    let e = d;

    const t = this.getAbsoluteAccuracy();
    const eps = this.getRelativeAccuracy();

    while (true) {
      if (Math.abs(fc) < Math.abs(fb)) {
        a = b;
        b = c;
        c = a;
        fa = fb;
        fb = fc;
        fc = fa;
      }

      const tol = 2 * eps * Math.abs(b) + t;
      const m = 0.5 * (c - b);

      if (Math.abs(m) <= tol || equalsZero(fb)) {
        return b;
      }
      if (Math.abs(e) < tol || Math.abs(fa) <= Math.abs(fb)) {
        // Force bisection.
        d = m;
        e = d;
      } else {
        let s = fb / fa;
        let p: number;
        let q: number;
        // The equality test (a == c) is intentional, it is part of the original
        // Brent's method and it should NOT be replaced by proximity test.
        if (a === c) {
          // Linear interpolation.
          p = 2 * m * s;
          q = 1 - s;
        } else {
          // Inverse quadratic interpolation.
          q = fa / fc;
          const r = fb / fc;
          p = s * (2 * m * q * (q - r) - (b - a) * (r - 1));
          q = (q - 1) * (r - 1) * (s - 1);
        }
        if (p > 0) {
          q = -q;
        } else {
          p = -p;
        }
        s = e;
        e = d;
        if (p >= 1.5 * m * q - Math.abs(tol * q) || p >= Math.abs(0.5 * s * q)) {
          // Inverse quadratic interpolation gives a value in the wrong direction,
          // or progress is slow. Fall back to bisection.
          d = m;
          e = d;
        } else {
          d = p / q;
        }
      }
      a = b;
      fa = fb;

      if (Math.abs(d) > tol) {
        b += d;
      } else if (m > 0) {
        b += tol;
      } else {
        b -= tol;
      }
      fb = this.computeObjectiveValue(b);
      if ((fb > 0 && fc > 0) || (fb <= 0 && fc <= 0)) {
        c = a;
        fc = fa;
        d = b - a;
        e = d;
      }
    }
  }
}
