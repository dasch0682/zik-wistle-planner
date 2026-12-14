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

// Ported from Apache Commons Math 3.6.1, org/apache/commons/math3/optim/univariate/:
// BrentOptimizer.java, SearchInterval.java, UnivariatePointValuePair.java, with the parts of
// UnivariateOptimizer.java and optim/BaseOptimizer.java it uses, the evaluation counter of
// util/Incrementor.java, util/Precision.equals(double, double), optim/nonlinear/scalar/
// GoalType.java and the exceptions it throws (org/apache/commons/math3/exception/).
// BrentOptimizer is documented upstream as "partly based on the Python code from SciPy
// (module optimize.py v0.5)"; the SciPy license is reproduced in
// licenses/commons-math3-LICENSE.txt.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Only what WIDesigner's PlayingRange uses is kept: new BrentOptimizer(rel, abs) without
// convergence checker, and optimize(GoalType, UnivariateObjectiveFunction, MaxEval,
// MaxIter.unlimited(), SearchInterval). With a null checker, the user-defined convergence
// test of doOptimize never runs and is not ported. The iteration counter is not ported
// either: MaxIter.unlimited() allows Integer.MAX_VALUE iterations, each one costs an
// evaluation, so MaxEval is always reached first.

import { NumberIsTooLargeException, TooManyEvaluationsException, type UnivariateFunction } from './BrentSolver.ts';

/** org.apache.commons.math3.optim.nonlinear.scalar.GoalType. */
export type GoalType = 'MINIMIZE' | 'MAXIMIZE';

/** NumberIsTooSmallException, as thrown by the BrentOptimizer constructor. */
export class NumberIsTooSmallException extends Error {
  constructor(value: number, min: number) {
    super(`${value} is smaller than the minimum (${min})`);
    this.name = 'NumberIsTooSmallException';
  }
}

/** NotStrictlyPositiveException, as thrown by the BrentOptimizer constructor. */
export class NotStrictlyPositiveException extends Error {
  constructor(value: number) {
    super(`${value} is smaller than, or equal to, the minimum (0)`);
    this.name = 'NotStrictlyPositiveException';
  }
}

/** OutOfRangeException, as thrown by the SearchInterval constructor. */
export class OutOfRangeException extends Error {
  constructor(value: number, lo: number, hi: number) {
    super(`${value} out of [${lo}, ${hi}] range`);
    this.name = 'OutOfRangeException';
  }
}

/** org.apache.commons.math3.optim.univariate.SearchInterval. */
export class SearchInterval {
  private readonly lower: number;
  private readonly upper: number;
  private readonly start: number;

  /**
   * @param init Start value; defaults to 0.5 * (lo + hi).
   * @throws NumberIsTooLargeException if lo >= hi. The Java message differs
   * ("lo is larger than, or equal to, the maximum (hi)"); the class is the same.
   * @throws OutOfRangeException if init < lo or init > hi.
   */
  constructor(lo: number, hi: number, init: number = 0.5 * (lo + hi)) {
    if (lo >= hi) {
      throw new NumberIsTooLargeException(lo, hi);
    }
    if (init < lo || init > hi) {
      throw new OutOfRangeException(init, lo, hi);
    }
    this.lower = lo;
    this.upper = hi;
    this.start = init;
  }

  getMin(): number {
    return this.lower;
  }

  getMax(): number {
    return this.upper;
  }

  getStartValue(): number {
    return this.start;
  }
}

/** org.apache.commons.math3.optim.univariate.UnivariatePointValuePair. */
export class UnivariatePointValuePair {
  private readonly point: number;
  private readonly value: number;

  constructor(point: number, value: number) {
    this.point = point;
    this.value = value;
  }

  getPoint(): number {
    return this.point;
  }

  getValue(): number {
    return this.value;
  }
}

const bitsView = new DataView(new ArrayBuffer(8));

/** Double.doubleToRawLongBits, as a signed 64-bit BigInt. */
function doubleToRawLongBits(x: number): bigint {
  bitsView.setFloat64(0, x);
  return bitsView.getBigInt64(0);
}

const SGN_MASK = 0x8000000000000000n;
const POSITIVE_ZERO_DOUBLE_BITS = 0n;
const NEGATIVE_ZERO_DOUBLE_BITS = -0x8000000000000000n; // Long.MIN_VALUE

/** Precision.equals(x, y), i.e. equals(x, y, maxUlps = 1). */
function precisionEquals(x: number, y: number): boolean {
  const maxUlps = 1n;
  const xInt = doubleToRawLongBits(x);
  const yInt = doubleToRawLongBits(y);

  let isEqual: boolean;
  if (((xInt ^ yInt) & SGN_MASK) === 0n) {
    // Same sign.
    const diff = xInt - yInt;
    isEqual = (diff < 0n ? -diff : diff) <= maxUlps;
  } else {
    // Opposite signs.
    let deltaPlus: bigint;
    let deltaMinus: bigint;
    if (xInt < yInt) {
      deltaPlus = yInt - POSITIVE_ZERO_DOUBLE_BITS;
      deltaMinus = xInt - NEGATIVE_ZERO_DOUBLE_BITS;
    } else {
      deltaPlus = xInt - POSITIVE_ZERO_DOUBLE_BITS;
      deltaMinus = yInt - NEGATIVE_ZERO_DOUBLE_BITS;
    }
    if (deltaPlus > maxUlps) {
      isEqual = false;
    } else {
      isEqual = deltaMinus <= maxUlps - deltaPlus;
    }
  }
  return isEqual && !Number.isNaN(x) && !Number.isNaN(y);
}

/** Golden section. */
const GOLDEN_SECTION = 0.5 * (3 - Math.sqrt(5));
/** Minimum relative tolerance: 2 * Math.ulp(1d). */
const MIN_RELATIVE_TOLERANCE = 2 * Number.EPSILON;

/**
 * Brent's algorithm for finding a minimum of a univariate function on an interval
 * (R. P. Brent, Algorithms for Minimization Without Derivatives, p. 79), modified to
 * use an initial guess and to return the best point encountered.
 */
export class BrentOptimizer {
  private readonly relativeThreshold: number;
  private readonly absoluteThreshold: number;
  // Incrementor state: count and maximal count (BaseOptimizer.evaluations).
  private evaluationCount = 0;
  private maximalCount = 0;
  // UnivariateOptimizer state.
  private function: UnivariateFunction | null = null;
  private goal: GoalType = 'MINIMIZE';
  private start = 0;
  private min = 0;
  private max = 0;

  /**
   * tol = rel |x| + abs.
   * @throws NumberIsTooSmallException if rel < 2 * Math.ulp(1d).
   * @throws NotStrictlyPositiveException if abs <= 0.
   */
  constructor(rel: number, abs: number) {
    if (rel < MIN_RELATIVE_TOLERANCE) {
      throw new NumberIsTooSmallException(rel, MIN_RELATIVE_TOLERANCE);
    }
    if (abs <= 0) {
      throw new NotStrictlyPositiveException(abs);
    }
    this.relativeThreshold = rel;
    this.absoluteThreshold = abs;
  }

  getMaxEvaluations(): number {
    return this.maximalCount;
  }

  getEvaluations(): number {
    return this.evaluationCount;
  }

  getGoalType(): GoalType {
    return this.goal;
  }

  getStartValue(): number {
    return this.start;
  }

  getMin(): number {
    return this.min;
  }

  getMax(): number {
    return this.max;
  }

  /**
   * optimize(goal, new UnivariateObjectiveFunction(f), new MaxEval(maxEval),
   * MaxIter.unlimited(), interval).
   * @throws TooManyEvaluationsException if more than maxEval evaluations are needed.
   */
  optimize(goal: GoalType, f: UnivariateFunction, maxEval: number, interval: SearchInterval): UnivariatePointValuePair {
    // parseOptimizationData.
    this.maximalCount = maxEval;
    this.min = interval.getMin();
    this.max = interval.getMax();
    this.start = interval.getStartValue();
    this.function = f;
    this.goal = goal;
    // Reset counters.
    this.evaluationCount = 0;
    return this.doOptimize();
  }

  /** UnivariateOptimizer.computeObjectiveValue. */
  private computeObjectiveValue(x: number): number {
    this.incrementEvaluationCount();
    return (this.function as UnivariateFunction).value(x);
  }

  /**
   * util.Incrementor.incrementCount(): the count is incremented first, then the callback
   * throws if it exceeds the maximum. maxEval evaluations are allowed, the next one throws
   * before the function is evaluated.
   */
  private incrementEvaluationCount(): void {
    if (++this.evaluationCount > this.maximalCount) {
      throw new TooManyEvaluationsException(this.maximalCount);
    }
  }

  private doOptimize(): UnivariatePointValuePair {
    const isMinim = this.getGoalType() === 'MINIMIZE';
    const lo = this.getMin();
    const mid = this.getStartValue();
    const hi = this.getMax();

    let a: number;
    let b: number;
    if (lo < hi) {
      a = lo;
      b = hi;
    } else {
      a = hi;
      b = lo;
    }

    let x = mid;
    let v = x;
    let w = x;
    let d = 0;
    let e = 0;
    let fx = this.computeObjectiveValue(x);
    if (!isMinim) {
      fx = -fx;
    }
    let fv = fx;
    let fw = fx;

    let previous: UnivariatePointValuePair | null = null;
    let current = new UnivariatePointValuePair(x, isMinim ? fx : -fx);
    // Best point encountered so far (which is the initial guess).
    let best = current;

    while (true) {
      const m = 0.5 * (a + b);
      const tol1 = this.relativeThreshold * Math.abs(x) + this.absoluteThreshold;
      const tol2 = 2 * tol1;

      // Default stopping criterion.
      const stop = Math.abs(x - m) <= tol2 - 0.5 * (b - a);
      if (!stop) {
        let p = 0;
        let q = 0;
        let r = 0;
        let u = 0;

        if (Math.abs(e) > tol1) {
          // Fit parabola.
          r = (x - w) * (fx - fv);
          q = (x - v) * (fx - fw);
          p = (x - v) * q - (x - w) * r;
          q = 2 * (q - r);

          if (q > 0) {
            p = -p;
          } else {
            q = -q;
          }

          r = e;
          e = d;

          if (p > q * (a - x) && p < q * (b - x) && Math.abs(p) < Math.abs(0.5 * q * r)) {
            // Parabolic interpolation step.
            d = p / q;
            u = x + d;

            // f must not be evaluated too close to a or b.
            if (u - a < tol2 || b - u < tol2) {
              if (x <= m) {
                d = tol1;
              } else {
                d = -tol1;
              }
            }
          } else {
            // Golden section step.
            if (x < m) {
              e = b - x;
            } else {
              e = a - x;
            }
            d = GOLDEN_SECTION * e;
          }
        } else {
          // Golden section step.
          if (x < m) {
            e = b - x;
          } else {
            e = a - x;
          }
          d = GOLDEN_SECTION * e;
        }

        // Update by at least "tol1".
        if (Math.abs(d) < tol1) {
          if (d >= 0) {
            u = x + tol1;
          } else {
            u = x - tol1;
          }
        } else {
          u = x + d;
        }

        let fu = this.computeObjectiveValue(u);
        if (!isMinim) {
          fu = -fu;
        }

        previous = current;
        current = new UnivariatePointValuePair(u, isMinim ? fu : -fu);
        best = BrentOptimizer.best(best, BrentOptimizer.best(previous, current, isMinim), isMinim);

        // Java: user-defined convergence checker, skipped since the checker is null.

        // Update a, b, v, w and x.
        if (fu <= fx) {
          if (u < x) {
            b = x;
          } else {
            a = x;
          }
          v = w;
          fv = fw;
          w = x;
          fw = fx;
          x = u;
          fx = fu;
        } else {
          if (u < x) {
            a = u;
          } else {
            b = u;
          }
          if (fu <= fw || precisionEquals(w, x)) {
            v = w;
            fv = fw;
            w = u;
            fw = fu;
          } else if (fu <= fv || precisionEquals(v, x) || precisionEquals(v, w)) {
            v = u;
            fv = fu;
          }
        }
      } else {
        // Default termination (Brent's criterion).
        return BrentOptimizer.best(best, BrentOptimizer.best(previous, current, isMinim), isMinim);
      }
      // Java: incrementIterationCount(), not ported (see the header).
    }
  }

  /**
   * Selects the best of two points. When a and b have the same value, a is returned.
   * Both arguments are never null together here, so the result is never null.
   */
  private static best(
    a: UnivariatePointValuePair | null,
    b: UnivariatePointValuePair,
    isMinim: boolean,
  ): UnivariatePointValuePair;
  private static best(
    a: UnivariatePointValuePair,
    b: UnivariatePointValuePair | null,
    isMinim: boolean,
  ): UnivariatePointValuePair;
  private static best(
    a: UnivariatePointValuePair | null,
    b: UnivariatePointValuePair | null,
    isMinim: boolean,
  ): UnivariatePointValuePair | null {
    if (a === null) {
      return b;
    }
    if (b === null) {
      return a;
    }
    if (isMinim) {
      return a.getValue() <= b.getValue() ? a : b;
    } else {
      return a.getValue() >= b.getValue() ? a : b;
    }
  }
}
