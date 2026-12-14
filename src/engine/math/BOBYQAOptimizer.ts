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

// Ported from Apache Commons Math 3.6.1,
// org/apache/commons/math3/optim/nonlinear/scalar/noderiv/BOBYQAOptimizer.java, with the parts
// of optim/nonlinear/scalar/MultivariateOptimizer.java, optim/BaseMultivariateOptimizer.java and
// optim/BaseOptimizer.java it uses, the evaluation counter of util/Incrementor.java,
// optim/PointValuePair.java, Array2DRowRealMatrix.operate and ArrayRealVector.ebeMultiply
// (org/apache/commons/math3/linear/), and the exceptions it throws.
// Upstream, BOBYQAOptimizer is documented as "Powell's BOBYQA algorithm. This implementation is
// translated and adapted from the Fortran version available at
// http://plato.asu.edu/ftp/other_software/bobyqa.zip". The Commons Math LICENSE.txt
// (licenses/commons-math3-LICENSE.txt) has no entry for BOBYQA or for Powell's Fortran code in
// its appendix of third-party works; the class is distributed under the Apache License 2.0 only.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// Only what WIDesigner's ObjectiveFunctionOptimizer uses is kept:
// new BOBYQAOptimizer(nInterpolationPoints, initialTrustRegionRadius, stoppingTrustRegionRadius)
// and optimize(GoalType, ObjectiveFunction, MaxEval, MaxIter.unlimited(), InitialGuess,
// SimpleBounds), all arguments given. BOBYQA never increments the iteration counter, so MaxIter
// is not ported. The debug helpers printState, printMethod, caller and PathIsExploredException
// (never thrown: all its uses are commented out upstream) are not ported.
// Floating-point operations are kept in the Java order. The labelled state machines of bobyqb
// and trsbox (Java switch with fall-through) are written as if-chains in which each block sets
// the next state explicitly, which is the same control flow.

import { TooManyEvaluationsException } from './BrentSolver.ts';
import { type GoalType, NumberIsTooSmallException, OutOfRangeException } from './BrentOptimizer.ts';

/** org.apache.commons.math3.analysis.MultivariateFunction. */
export interface MultivariateFunction {
  value(point: number[]): number;
}

/** org.apache.commons.math3.optim.PointValuePair (point copied on construction and on read). */
export class PointValuePair {
  private readonly point: number[];
  private readonly value: number;

  constructor(point: readonly number[], value: number) {
    this.point = point.slice();
    this.value = value;
  }

  getPoint(): number[] {
    return this.point.slice();
  }

  getValue(): number {
    return this.value;
  }
}

/** org.apache.commons.math3.optim.SimpleBounds. */
export class SimpleBounds {
  private readonly lower: number[];
  private readonly upper: number[];

  constructor(lower: readonly number[], upper: readonly number[]) {
    this.lower = lower.slice();
    this.upper = upper.slice();
  }

  getLower(): number[] {
    return this.lower.slice();
  }

  getUpper(): number[] {
    return this.upper.slice();
  }
}

/** DimensionMismatchException, as thrown by BaseMultivariateOptimizer.checkParameters. */
export class DimensionMismatchException extends Error {
  constructor(wrong: number, expected: number) {
    super(`${wrong} != ${expected}`);
    this.name = 'DimensionMismatchException';
  }
}

/** MathIllegalStateException, as thrown by bobyqb when a trust region step does not reduce the model. */
export class MathIllegalStateException extends Error {
  /** Argument of the Java message pattern (vquad), not part of the Java getMessage(). */
  readonly argument: number | null;

  constructor(message: string, argument: number | null = null) {
    super(message);
    this.name = 'MathIllegalStateException';
    this.argument = argument;
  }
}

/** Start point out of the bounds (NumberIsTooSmall/TooLargeException of checkParameters). */
export class StartPointOutOfBoundsException extends Error {
  constructor(value: number, bound: number, side: 'lower' | 'upper') {
    super(side === 'lower' ? `${value} is smaller than the minimum (${bound})` : `${value} is larger than the maximum (${bound})`);
    this.name = side === 'lower' ? 'NumberIsTooSmallException' : 'NumberIsTooLargeException';
  }
}

/** ArrayRealVector, reduced to the accessors used here. */
class ArrayRealVector {
  readonly data: Float64Array;

  constructor(size: number) {
    this.data = new Float64Array(size);
  }

  static of(values: readonly number[]): ArrayRealVector {
    const v = new ArrayRealVector(values.length);
    v.data.set(values);
    return v;
  }

  getDimension(): number {
    return this.data.length;
  }

  getEntry(index: number): number {
    return this.data[index]!;
  }

  setEntry(index: number, value: number): void {
    this.data[index] = value;
  }

  toArray(): number[] {
    return Array.from(this.data);
  }
}

/** Array2DRowRealMatrix, reduced to the accessors used here. */
class Array2DRowRealMatrix {
  private readonly data: Float64Array[];

  constructor(rowDimension: number, columnDimension: number) {
    this.data = [];
    for (let i = 0; i < rowDimension; i++) {
      this.data.push(new Float64Array(columnDimension));
    }
  }

  getRowDimension(): number {
    return this.data.length;
  }

  getEntry(row: number, column: number): number {
    return this.data[row]![column]!;
  }

  setEntry(row: number, column: number, value: number): void {
    this.data[row]![column] = value;
  }

  /** Array2DRowRealMatrix.operate(double[]). */
  operate(v: ArrayRealVector): ArrayRealVector {
    const nRows = this.data.length;
    const out = new ArrayRealVector(nRows);
    for (let row = 0; row < nRows; row++) {
      const dataRow = this.data[row]!;
      let sum = 0;
      for (let i = 0; i < dataRow.length; i++) {
        sum += dataRow[i]! * v.getEntry(i);
      }
      out.setEntry(row, sum);
    }
    return out;
  }
}

/** ArrayRealVector.ebeMultiply. */
function ebeMultiply(a: ArrayRealVector, b: ArrayRealVector): ArrayRealVector {
  const dim = b.getDimension();
  const result = new ArrayRealVector(dim);
  for (let i = 0; i < dim; i++) {
    result.setEntry(i, a.getEntry(i) * b.getEntry(i));
  }
  return result;
}

/** Minimum dimension of the problem. */
export const MINIMUM_PROBLEM_DIMENSION = 2;
const ZERO = 0;
const ONE = 1;
const TWO = 2;
const TEN = 10;
const SIXTEEN = 16;
const TWO_HUNDRED_FIFTY = 250;
const MINUS_ONE = -ONE;
const HALF = ONE / 2;
const ONE_OVER_FOUR = ONE / 4;
const ONE_OVER_EIGHT = ONE / 8;
const ONE_OVER_TEN = ONE / 10;
const ONE_OVER_A_THOUSAND = ONE / 1000;

/**
 * Powell's BOBYQA algorithm (bound constrained optimization by quadratic approximation),
 * as implemented in Apache Commons Math 3.6.1.
 */
export class BOBYQAOptimizer {
  private readonly numberOfInterpolationPoints: number;
  /** Mutable: setup() may reduce it, and the reduced value is kept for later calls. */
  private initialTrustRegionRadius: number;
  private readonly stoppingTrustRegionRadius: number;
  private isMinimize = true;
  // Incrementor state (BaseOptimizer.evaluations).
  private evaluationCount = 0;
  private maximalCount = 0;
  // MultivariateOptimizer and BaseMultivariateOptimizer state.
  private function: MultivariateFunction | null = null;
  private goal: GoalType = 'MINIMIZE';
  private start: number[] = [];
  private lowerBound: number[] = [];
  private upperBound: number[] = [];

  private currentBest = new ArrayRealVector(0);
  private boundDifference: number[] = [];
  private trustRegionCenterInterpolationPointIndex = 0;
  private bMatrix = new Array2DRowRealMatrix(0, 0);
  private zMatrix = new Array2DRowRealMatrix(0, 0);
  private interpolationPoints = new Array2DRowRealMatrix(0, 0);
  private originShift = new ArrayRealVector(0);
  private fAtInterpolationPoints = new ArrayRealVector(0);
  private trustRegionCenterOffset = new ArrayRealVector(0);
  private gradientAtTrustRegionCenter = new ArrayRealVector(0);
  private lowerDifference = new ArrayRealVector(0);
  private upperDifference = new ArrayRealVector(0);
  private modelSecondDerivativesParameters = new ArrayRealVector(0);
  private newPoint = new ArrayRealVector(0);
  private alternativeNewPoint = new ArrayRealVector(0);
  private trialStepPoint = new ArrayRealVector(0);
  private lagrangeValuesAtNewPoint = new ArrayRealVector(0);
  private modelSecondDerivativesValues = new ArrayRealVector(0);

  /**
   * @param numberOfInterpolationPoints Number of interpolation conditions, in [n+2, (n+1)(n+2)/2].
   * WIDesigner uses 2n+1.
   */
  constructor(numberOfInterpolationPoints: number, initialTrustRegionRadius: number, stoppingTrustRegionRadius: number) {
    this.numberOfInterpolationPoints = numberOfInterpolationPoints;
    this.initialTrustRegionRadius = initialTrustRegionRadius;
    this.stoppingTrustRegionRadius = stoppingTrustRegionRadius;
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

  getStartPoint(): number[] {
    return this.start.slice();
  }

  getLowerBound(): number[] {
    return this.lowerBound.slice();
  }

  getUpperBound(): number[] {
    return this.upperBound.slice();
  }

  /**
   * optimize(goal, new ObjectiveFunction(f), new MaxEval(maxEval), MaxIter.unlimited(),
   * new InitialGuess(initialGuess), bounds).
   * @throws TooManyEvaluationsException if more than maxEval evaluations are needed.
   */
  optimize(
    goal: GoalType,
    f: MultivariateFunction,
    maxEval: number,
    initialGuess: readonly number[],
    bounds: SimpleBounds,
  ): PointValuePair {
    // BaseOptimizer.parseOptimizationData.
    this.maximalCount = maxEval;
    // BaseMultivariateOptimizer.parseOptimizationData.
    this.start = initialGuess.slice();
    this.lowerBound = bounds.getLower();
    this.upperBound = bounds.getUpper();
    this.checkParameters();
    // MultivariateOptimizer.parseOptimizationData.
    this.goal = goal;
    this.function = f;
    // Reset counters.
    this.evaluationCount = 0;
    return this.doOptimize();
  }

  /** BaseMultivariateOptimizer.checkParameters. */
  private checkParameters(): void {
    const dim = this.start.length;
    if (this.lowerBound.length !== dim) {
      throw new DimensionMismatchException(this.lowerBound.length, dim);
    }
    for (let i = 0; i < dim; i++) {
      const v = this.start[i]!;
      const lo = this.lowerBound[i]!;
      if (v < lo) {
        throw new StartPointOutOfBoundsException(v, lo, 'lower');
      }
    }
    if (this.upperBound.length !== dim) {
      throw new DimensionMismatchException(this.upperBound.length, dim);
    }
    for (let i = 0; i < dim; i++) {
      const v = this.start[i]!;
      const hi = this.upperBound[i]!;
      if (v > hi) {
        throw new StartPointOutOfBoundsException(v, hi, 'upper');
      }
    }
  }

  /** MultivariateOptimizer.computeObjectiveValue. The function receives a copy of the point. */
  private computeObjectiveValue(params: number[]): number {
    // Incrementor.incrementCount: incremented first, then checked.
    if (++this.evaluationCount > this.maximalCount) {
      throw new TooManyEvaluationsException(this.maximalCount);
    }
    return (this.function as MultivariateFunction).value(params);
  }

  private doOptimize(): PointValuePair {
    const lowerBound = this.getLowerBound();
    const upperBound = this.getUpperBound();

    // Validity checks.
    this.setup(lowerBound, upperBound);

    this.isMinimize = this.getGoalType() === 'MINIMIZE';
    this.currentBest = ArrayRealVector.of(this.getStartPoint());

    const value = this.bobyqa(lowerBound, upperBound);

    return new PointValuePair(this.currentBest.toArray(), this.isMinimize ? value : -value);
  }

  private bobyqa(lowerBound: number[], upperBound: number[]): number {
    const n = this.currentBest.getDimension();
    const currentBest = this.currentBest;
    const lowerDifference = this.lowerDifference;
    const upperDifference = this.upperDifference;
    const initialTrustRegionRadius = this.initialTrustRegionRadius;

    // Return if there is insufficient space between the bounds. Modify the
    // initial X if necessary in order to avoid conflicts between the bounds
    // and the construction of the first quadratic model.

    for (let j = 0; j < n; j++) {
      const boundDiff = this.boundDifference[j]!;
      lowerDifference.setEntry(j, lowerBound[j]! - currentBest.getEntry(j));
      upperDifference.setEntry(j, upperBound[j]! - currentBest.getEntry(j));
      if (lowerDifference.getEntry(j) >= -initialTrustRegionRadius) {
        if (lowerDifference.getEntry(j) >= ZERO) {
          currentBest.setEntry(j, lowerBound[j]!);
          lowerDifference.setEntry(j, ZERO);
          upperDifference.setEntry(j, boundDiff);
        } else {
          currentBest.setEntry(j, lowerBound[j]! + initialTrustRegionRadius);
          lowerDifference.setEntry(j, -initialTrustRegionRadius);
          // Computing MAX
          const deltaOne = upperBound[j]! - currentBest.getEntry(j);
          upperDifference.setEntry(j, Math.max(deltaOne, initialTrustRegionRadius));
        }
      } else if (upperDifference.getEntry(j) <= initialTrustRegionRadius) {
        if (upperDifference.getEntry(j) <= ZERO) {
          currentBest.setEntry(j, upperBound[j]!);
          lowerDifference.setEntry(j, -boundDiff);
          upperDifference.setEntry(j, ZERO);
        } else {
          currentBest.setEntry(j, upperBound[j]! - initialTrustRegionRadius);
          // Computing MIN
          const deltaOne = lowerBound[j]! - currentBest.getEntry(j);
          const deltaTwo = -initialTrustRegionRadius;
          lowerDifference.setEntry(j, Math.min(deltaOne, deltaTwo));
          upperDifference.setEntry(j, initialTrustRegionRadius);
        }
      }
    }

    // Make the call of BOBYQB.

    return this.bobyqb(lowerBound, upperBound);
  }

  private bobyqb(lowerBound: number[], upperBound: number[]): number {
    const n = this.currentBest.getDimension();
    const npt = this.numberOfInterpolationPoints;
    const np = n + 1;
    const nptm = npt - np;
    const nh = Math.trunc((n * np) / 2);

    const currentBest = this.currentBest;
    const bMatrix = this.bMatrix;
    const zMatrix = this.zMatrix;
    const interpolationPoints = this.interpolationPoints;
    const originShift = this.originShift;
    const fAtInterpolationPoints = this.fAtInterpolationPoints;
    const trustRegionCenterOffset = this.trustRegionCenterOffset;
    const gradientAtTrustRegionCenter = this.gradientAtTrustRegionCenter;
    const lowerDifference = this.lowerDifference;
    const upperDifference = this.upperDifference;
    const modelSecondDerivativesParameters = this.modelSecondDerivativesParameters;
    const newPoint = this.newPoint;
    const alternativeNewPoint = this.alternativeNewPoint;
    const trialStepPoint = this.trialStepPoint;
    const lagrangeValuesAtNewPoint = this.lagrangeValuesAtNewPoint;
    const modelSecondDerivativesValues = this.modelSecondDerivativesValues;

    const work1 = new ArrayRealVector(n);
    const work2 = new ArrayRealVector(npt);
    const work3 = new ArrayRealVector(npt);

    let cauchy = Number.NaN;
    let alpha = Number.NaN;
    let dsq = Number.NaN;
    let crvmin = Number.NaN;

    this.trustRegionCenterInterpolationPointIndex = 0;

    this.prelim(lowerBound, upperBound);
    let xoptsq = ZERO;
    for (let i = 0; i < n; i++) {
      trustRegionCenterOffset.setEntry(i, interpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex, i));
      // Computing 2nd power
      const deltaOne = trustRegionCenterOffset.getEntry(i);
      xoptsq += deltaOne * deltaOne;
    }
    let fsave = fAtInterpolationPoints.getEntry(0);
    const kbase = 0;

    // Complete the settings that are required for the iterative procedure.

    let ntrits = 0;
    let itest = 0;
    let knew = 0;
    let nfsav = this.getEvaluations();
    let rho = this.initialTrustRegionRadius;
    let delta = rho;
    let diffa = ZERO;
    let diffb = ZERO;
    let diffc = ZERO;
    let f = ZERO;
    let beta = ZERO;
    let adelt = ZERO;
    let denom = ZERO;
    let ratio = ZERO;
    let dnorm = ZERO;
    let scaden = ZERO;
    let biglsq = ZERO;
    let distsq = ZERO;

    // Update GOPT if necessary before the first iteration and after each
    // call of RESCUE that makes a call of CALFUN.

    let state = 20;
    for (;;) {
      if (state === 20) {
        if (this.trustRegionCenterInterpolationPointIndex !== kbase) {
          let ih = 0;
          for (let j = 0; j < n; j++) {
            for (let i = 0; i <= j; i++) {
              if (i < j) {
                gradientAtTrustRegionCenter.setEntry(
                  j,
                  gradientAtTrustRegionCenter.getEntry(j) +
                    modelSecondDerivativesValues.getEntry(ih) * trustRegionCenterOffset.getEntry(i),
                );
              }
              gradientAtTrustRegionCenter.setEntry(
                i,
                gradientAtTrustRegionCenter.getEntry(i) +
                  modelSecondDerivativesValues.getEntry(ih) * trustRegionCenterOffset.getEntry(j),
              );
              ih++;
            }
          }
          if (this.getEvaluations() > npt) {
            for (let k = 0; k < npt; k++) {
              let temp = ZERO;
              for (let j = 0; j < n; j++) {
                temp += interpolationPoints.getEntry(k, j) * trustRegionCenterOffset.getEntry(j);
              }
              temp *= modelSecondDerivativesParameters.getEntry(k);
              for (let i = 0; i < n; i++) {
                gradientAtTrustRegionCenter.setEntry(
                  i,
                  gradientAtTrustRegionCenter.getEntry(i) + temp * interpolationPoints.getEntry(k, i),
                );
              }
            }
          }
        }

        // Generate the next point in the trust region that provides a small value
        // of the quadratic model subject to the constraints on the variables.
        state = 60;
        continue;
      }
      if (state === 60) {
        const gnew = new ArrayRealVector(n);
        const xbdi = new ArrayRealVector(n);
        const s = new ArrayRealVector(n);
        const hs = new ArrayRealVector(n);
        const hred = new ArrayRealVector(n);

        const dsqCrvmin = this.trsbox(delta, gnew, xbdi, s, hs, hred);
        dsq = dsqCrvmin[0];
        crvmin = dsqCrvmin[1];

        // Computing MIN
        let deltaOne = delta;
        const deltaTwo = Math.sqrt(dsq);
        dnorm = Math.min(deltaOne, deltaTwo);
        if (dnorm < HALF * rho) {
          ntrits = -1;
          // Computing 2nd power
          deltaOne = TEN * rho;
          distsq = deltaOne * deltaOne;
          if (this.getEvaluations() <= nfsav + 2) {
            state = 650;
            continue;
          }

          // The following choice between labels 650 and 680 depends on whether or
          // not our work with the current RHO seems to be complete.

          // Computing MAX
          deltaOne = Math.max(diffa, diffb);
          const errbig = Math.max(deltaOne, diffc);
          const frhosq = rho * ONE_OVER_EIGHT * rho;
          if (crvmin > ZERO && errbig > frhosq * crvmin) {
            state = 650;
            continue;
          }
          const bdtol = errbig / rho;
          // Upstream defect, kept: in Java, "state = 650; break;" inside the for loop below
          // only leaves the loop; the statement after the loop then sets state = 680. The
          // branch to label 650 of the Fortran code is never taken from here.
          for (let j = 0; j < n; j++) {
            let bdtest = bdtol;
            if (newPoint.getEntry(j) === lowerDifference.getEntry(j)) {
              bdtest = work1.getEntry(j);
            }
            if (newPoint.getEntry(j) === upperDifference.getEntry(j)) {
              bdtest = -work1.getEntry(j);
            }
            if (bdtest < bdtol) {
              let curv = modelSecondDerivativesValues.getEntry(Math.trunc((j + j * j) / 2));
              for (let k = 0; k < npt; k++) {
                // Computing 2nd power
                const d1 = interpolationPoints.getEntry(k, j);
                curv += modelSecondDerivativesParameters.getEntry(k) * (d1 * d1);
              }
              bdtest += HALF * curv * rho;
              if (bdtest < bdtol) {
                break; // Java: state = 650; break; (overwritten below)
              }
            }
          }
          state = 680;
          continue;
        }
        ++ntrits;

        // Severe cancellation is likely to occur if XOPT is too far from XBASE.
        state = 90;
        continue;
      }
      if (state === 90) {
        if (dsq <= xoptsq * ONE_OVER_A_THOUSAND) {
          const fracsq = xoptsq * ONE_OVER_FOUR;
          let sumpq = ZERO;
          for (let k = 0; k < npt; k++) {
            sumpq += modelSecondDerivativesParameters.getEntry(k);
            let sum = -HALF * xoptsq;
            for (let i = 0; i < n; i++) {
              sum += interpolationPoints.getEntry(k, i) * trustRegionCenterOffset.getEntry(i);
            }
            work2.setEntry(k, sum);
            const temp = fracsq - HALF * sum;
            for (let i = 0; i < n; i++) {
              work1.setEntry(i, bMatrix.getEntry(k, i));
              lagrangeValuesAtNewPoint.setEntry(
                i,
                sum * interpolationPoints.getEntry(k, i) + temp * trustRegionCenterOffset.getEntry(i),
              );
              const ip = npt + i;
              for (let j = 0; j <= i; j++) {
                bMatrix.setEntry(
                  ip,
                  j,
                  bMatrix.getEntry(ip, j) +
                    work1.getEntry(i) * lagrangeValuesAtNewPoint.getEntry(j) +
                    lagrangeValuesAtNewPoint.getEntry(i) * work1.getEntry(j),
                );
              }
            }
          }

          // Then the revisions of BMAT that depend on ZMAT are calculated.

          for (let m = 0; m < nptm; m++) {
            let sumz = ZERO;
            let sumw = ZERO;
            for (let k = 0; k < npt; k++) {
              sumz += zMatrix.getEntry(k, m);
              lagrangeValuesAtNewPoint.setEntry(k, work2.getEntry(k) * zMatrix.getEntry(k, m));
              sumw += lagrangeValuesAtNewPoint.getEntry(k);
            }
            for (let j = 0; j < n; j++) {
              let sum = (fracsq * sumz - HALF * sumw) * trustRegionCenterOffset.getEntry(j);
              for (let k = 0; k < npt; k++) {
                sum += lagrangeValuesAtNewPoint.getEntry(k) * interpolationPoints.getEntry(k, j);
              }
              work1.setEntry(j, sum);
              for (let k = 0; k < npt; k++) {
                bMatrix.setEntry(k, j, bMatrix.getEntry(k, j) + sum * zMatrix.getEntry(k, m));
              }
            }
            for (let i = 0; i < n; i++) {
              const ip = i + npt;
              const temp = work1.getEntry(i);
              for (let j = 0; j <= i; j++) {
                bMatrix.setEntry(ip, j, bMatrix.getEntry(ip, j) + temp * work1.getEntry(j));
              }
            }
          }

          // The following instructions complete the shift, including the changes
          // to the second derivative parameters of the quadratic model.

          let ih = 0;
          for (let j = 0; j < n; j++) {
            work1.setEntry(j, -HALF * sumpq * trustRegionCenterOffset.getEntry(j));
            for (let k = 0; k < npt; k++) {
              work1.setEntry(
                j,
                work1.getEntry(j) + modelSecondDerivativesParameters.getEntry(k) * interpolationPoints.getEntry(k, j),
              );
              interpolationPoints.setEntry(k, j, interpolationPoints.getEntry(k, j) - trustRegionCenterOffset.getEntry(j));
            }
            for (let i = 0; i <= j; i++) {
              modelSecondDerivativesValues.setEntry(
                ih,
                modelSecondDerivativesValues.getEntry(ih) +
                  work1.getEntry(i) * trustRegionCenterOffset.getEntry(j) +
                  trustRegionCenterOffset.getEntry(i) * work1.getEntry(j),
              );
              bMatrix.setEntry(npt + i, j, bMatrix.getEntry(npt + j, i));
              ih++;
            }
          }
          for (let i = 0; i < n; i++) {
            originShift.setEntry(i, originShift.getEntry(i) + trustRegionCenterOffset.getEntry(i));
            newPoint.setEntry(i, newPoint.getEntry(i) - trustRegionCenterOffset.getEntry(i));
            lowerDifference.setEntry(i, lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i));
            upperDifference.setEntry(i, upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i));
            trustRegionCenterOffset.setEntry(i, ZERO);
          }
          xoptsq = ZERO;
        }
        if (ntrits === 0) {
          state = 210;
          continue;
        }
        state = 230;
        continue;
      }
      if (state === 210) {
        // Pick two alternative vectors of variables, relative to XBASE, that
        // are suitable as new positions of the KNEW-th interpolation point.

        const alphaCauchy = this.altmov(knew, adelt);
        alpha = alphaCauchy[0];
        cauchy = alphaCauchy[1];

        for (let i = 0; i < n; i++) {
          trialStepPoint.setEntry(i, newPoint.getEntry(i) - trustRegionCenterOffset.getEntry(i));
        }

        // Calculate VLAG and BETA for the current choice of D.
        state = 230;
        continue;
      }
      if (state === 230) {
        for (let k = 0; k < npt; k++) {
          let suma = ZERO;
          let sumb = ZERO;
          let sum = ZERO;
          for (let j = 0; j < n; j++) {
            suma += interpolationPoints.getEntry(k, j) * trialStepPoint.getEntry(j);
            sumb += interpolationPoints.getEntry(k, j) * trustRegionCenterOffset.getEntry(j);
            sum += bMatrix.getEntry(k, j) * trialStepPoint.getEntry(j);
          }
          work3.setEntry(k, suma * (HALF * suma + sumb));
          lagrangeValuesAtNewPoint.setEntry(k, sum);
          work2.setEntry(k, suma);
        }
        beta = ZERO;
        for (let m = 0; m < nptm; m++) {
          let sum = ZERO;
          for (let k = 0; k < npt; k++) {
            sum += zMatrix.getEntry(k, m) * work3.getEntry(k);
          }
          beta -= sum * sum;
          for (let k = 0; k < npt; k++) {
            lagrangeValuesAtNewPoint.setEntry(k, lagrangeValuesAtNewPoint.getEntry(k) + sum * zMatrix.getEntry(k, m));
          }
        }
        dsq = ZERO;
        let bsum = ZERO;
        let dx = ZERO;
        for (let j = 0; j < n; j++) {
          // Computing 2nd power
          const d1 = trialStepPoint.getEntry(j);
          dsq += d1 * d1;
          let sum = ZERO;
          for (let k = 0; k < npt; k++) {
            sum += work3.getEntry(k) * bMatrix.getEntry(k, j);
          }
          bsum += sum * trialStepPoint.getEntry(j);
          const jp = npt + j;
          for (let i = 0; i < n; i++) {
            sum += bMatrix.getEntry(jp, i) * trialStepPoint.getEntry(i);
          }
          lagrangeValuesAtNewPoint.setEntry(jp, sum);
          bsum += sum * trialStepPoint.getEntry(j);
          dx += trialStepPoint.getEntry(j) * trustRegionCenterOffset.getEntry(j);
        }

        beta = dx * dx + dsq * (xoptsq + dx + dx + HALF * dsq) + beta - bsum; // Original

        lagrangeValuesAtNewPoint.setEntry(
          this.trustRegionCenterInterpolationPointIndex,
          lagrangeValuesAtNewPoint.getEntry(this.trustRegionCenterInterpolationPointIndex) + ONE,
        );

        // If NTRITS is zero, the denominator may be increased by replacing
        // the step D of ALTMOV by a Cauchy step.

        if (ntrits === 0) {
          // Computing 2nd power
          const d1 = lagrangeValuesAtNewPoint.getEntry(knew);
          denom = d1 * d1 + alpha * beta;
          if (denom < cauchy && cauchy > ZERO) {
            for (let i = 0; i < n; i++) {
              newPoint.setEntry(i, alternativeNewPoint.getEntry(i));
              trialStepPoint.setEntry(i, newPoint.getEntry(i) - trustRegionCenterOffset.getEntry(i));
            }
            cauchy = ZERO; // XXX Useful statement? (upstream comment)
            state = 230;
            continue;
          }
        } else {
          const delsq = delta * delta;
          scaden = ZERO;
          biglsq = ZERO;
          knew = 0;
          for (let k = 0; k < npt; k++) {
            if (k === this.trustRegionCenterInterpolationPointIndex) {
              continue;
            }
            let hdiag = ZERO;
            for (let m = 0; m < nptm; m++) {
              // Computing 2nd power
              const d1 = zMatrix.getEntry(k, m);
              hdiag += d1 * d1;
            }
            // Computing 2nd power
            const d2 = lagrangeValuesAtNewPoint.getEntry(k);
            const den = beta * hdiag + d2 * d2;
            distsq = ZERO;
            for (let j = 0; j < n; j++) {
              // Computing 2nd power
              const d3 = interpolationPoints.getEntry(k, j) - trustRegionCenterOffset.getEntry(j);
              distsq += d3 * d3;
            }
            // Computing MAX
            // Computing 2nd power
            const d4 = distsq / delsq;
            const temp = Math.max(ONE, d4 * d4);
            if (temp * den > scaden) {
              scaden = temp * den;
              knew = k;
              denom = den;
            }
            // Computing MAX
            // Computing 2nd power
            const d5 = lagrangeValuesAtNewPoint.getEntry(k);
            biglsq = Math.max(biglsq, temp * (d5 * d5));
          }
        }

        // Put the variables for the next calculation of the objective function
        // in XNEW, with any adjustments for the bounds.
        state = 360;
        continue;
      }
      if (state === 360) {
        for (let i = 0; i < n; i++) {
          // Computing MIN
          // Computing MAX
          const d3 = lowerBound[i]!;
          const d4 = originShift.getEntry(i) + newPoint.getEntry(i);
          const d1 = Math.max(d3, d4);
          const d2 = upperBound[i]!;
          currentBest.setEntry(i, Math.min(d1, d2));
          if (newPoint.getEntry(i) === lowerDifference.getEntry(i)) {
            currentBest.setEntry(i, lowerBound[i]!);
          }
          if (newPoint.getEntry(i) === upperDifference.getEntry(i)) {
            currentBest.setEntry(i, upperBound[i]!);
          }
        }

        f = this.computeObjectiveValue(currentBest.toArray());

        if (!this.isMinimize) {
          f = -f;
        }
        if (ntrits === -1) {
          fsave = f;
          state = 720;
          continue;
        }

        // Use the quadratic model to predict the change in F due to the step D,
        // and set DIFF to the error of this prediction.

        const fopt = fAtInterpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex);
        let vquad = ZERO;
        let ih = 0;
        for (let j = 0; j < n; j++) {
          vquad += trialStepPoint.getEntry(j) * gradientAtTrustRegionCenter.getEntry(j);
          for (let i = 0; i <= j; i++) {
            let temp = trialStepPoint.getEntry(i) * trialStepPoint.getEntry(j);
            if (i === j) {
              temp *= HALF;
            }
            vquad += modelSecondDerivativesValues.getEntry(ih) * temp;
            ih++;
          }
        }
        for (let k = 0; k < npt; k++) {
          // Computing 2nd power
          const d1 = work2.getEntry(k);
          const d2 = d1 * d1; // "d1" must be squared first to prevent test failures.
          vquad += HALF * modelSecondDerivativesParameters.getEntry(k) * d2;
        }
        const diff = f - fopt - vquad;
        diffc = diffb;
        diffb = diffa;
        diffa = Math.abs(diff);
        if (dnorm > rho) {
          nfsav = this.getEvaluations();
        }

        // Pick the next value of DELTA after a trust region step.

        if (ntrits > 0) {
          if (vquad >= ZERO) {
            throw new MathIllegalStateException('trust region step has failed to reduce Q', vquad);
          }
          ratio = (f - fopt) / vquad;
          const hDelta = HALF * delta;
          if (ratio <= ONE_OVER_TEN) {
            // Computing MIN
            delta = Math.min(hDelta, dnorm);
          } else if (ratio <= 0.7) {
            // Computing MAX
            delta = Math.max(hDelta, dnorm);
          } else {
            // Computing MAX
            delta = Math.max(hDelta, 2 * dnorm);
          }
          if (delta <= rho * 1.5) {
            delta = rho;
          }

          // Recalculate KNEW and DENOM if the new F is less than FOPT.

          if (f < fopt) {
            const ksav = knew;
            const densav = denom;
            const delsq = delta * delta;
            scaden = ZERO;
            biglsq = ZERO;
            knew = 0;
            for (let k = 0; k < npt; k++) {
              let hdiag = ZERO;
              for (let m = 0; m < nptm; m++) {
                // Computing 2nd power
                const d1 = zMatrix.getEntry(k, m);
                hdiag += d1 * d1;
              }
              // Computing 2nd power
              const d1 = lagrangeValuesAtNewPoint.getEntry(k);
              const den = beta * hdiag + d1 * d1;
              distsq = ZERO;
              for (let j = 0; j < n; j++) {
                // Computing 2nd power
                const d2 = interpolationPoints.getEntry(k, j) - newPoint.getEntry(j);
                distsq += d2 * d2;
              }
              // Computing MAX
              // Computing 2nd power
              const d3 = distsq / delsq;
              const temp = Math.max(ONE, d3 * d3);
              if (temp * den > scaden) {
                scaden = temp * den;
                knew = k;
                denom = den;
              }
              // Computing MAX
              // Computing 2nd power
              const d4 = lagrangeValuesAtNewPoint.getEntry(k);
              const d5 = temp * (d4 * d4);
              biglsq = Math.max(biglsq, d5);
            }
            if (scaden <= HALF * biglsq) {
              knew = ksav;
              denom = densav;
            }
          }
        }

        // Update BMAT and ZMAT, so that the KNEW-th interpolation point can be
        // moved. Also update the second derivative terms of the model.

        this.update(beta, denom, knew);

        ih = 0;
        const pqold = modelSecondDerivativesParameters.getEntry(knew);
        modelSecondDerivativesParameters.setEntry(knew, ZERO);
        for (let i = 0; i < n; i++) {
          const temp = pqold * interpolationPoints.getEntry(knew, i);
          for (let j = 0; j <= i; j++) {
            modelSecondDerivativesValues.setEntry(
              ih,
              modelSecondDerivativesValues.getEntry(ih) + temp * interpolationPoints.getEntry(knew, j),
            );
            ih++;
          }
        }
        for (let m = 0; m < nptm; m++) {
          const temp = diff * zMatrix.getEntry(knew, m);
          for (let k = 0; k < npt; k++) {
            modelSecondDerivativesParameters.setEntry(
              k,
              modelSecondDerivativesParameters.getEntry(k) + temp * zMatrix.getEntry(k, m),
            );
          }
        }

        // Include the new interpolation point, and make the changes to GOPT at
        // the old XOPT that are caused by the updating of the quadratic model.

        fAtInterpolationPoints.setEntry(knew, f);
        for (let i = 0; i < n; i++) {
          interpolationPoints.setEntry(knew, i, newPoint.getEntry(i));
          work1.setEntry(i, bMatrix.getEntry(knew, i));
        }
        for (let k = 0; k < npt; k++) {
          let suma = ZERO;
          for (let m = 0; m < nptm; m++) {
            suma += zMatrix.getEntry(knew, m) * zMatrix.getEntry(k, m);
          }
          let sumb = ZERO;
          for (let j = 0; j < n; j++) {
            sumb += interpolationPoints.getEntry(k, j) * trustRegionCenterOffset.getEntry(j);
          }
          const temp = suma * sumb;
          for (let i = 0; i < n; i++) {
            work1.setEntry(i, work1.getEntry(i) + temp * interpolationPoints.getEntry(k, i));
          }
        }
        for (let i = 0; i < n; i++) {
          gradientAtTrustRegionCenter.setEntry(i, gradientAtTrustRegionCenter.getEntry(i) + diff * work1.getEntry(i));
        }

        // Update XOPT, GOPT and KOPT if the new calculated F is less than FOPT.

        if (f < fopt) {
          this.trustRegionCenterInterpolationPointIndex = knew;
          xoptsq = ZERO;
          ih = 0;
          for (let j = 0; j < n; j++) {
            trustRegionCenterOffset.setEntry(j, newPoint.getEntry(j));
            // Computing 2nd power
            const d1 = trustRegionCenterOffset.getEntry(j);
            xoptsq += d1 * d1;
            for (let i = 0; i <= j; i++) {
              if (i < j) {
                gradientAtTrustRegionCenter.setEntry(
                  j,
                  gradientAtTrustRegionCenter.getEntry(j) +
                    modelSecondDerivativesValues.getEntry(ih) * trialStepPoint.getEntry(i),
                );
              }
              gradientAtTrustRegionCenter.setEntry(
                i,
                gradientAtTrustRegionCenter.getEntry(i) +
                  modelSecondDerivativesValues.getEntry(ih) * trialStepPoint.getEntry(j),
              );
              ih++;
            }
          }
          for (let k = 0; k < npt; k++) {
            let temp = ZERO;
            for (let j = 0; j < n; j++) {
              temp += interpolationPoints.getEntry(k, j) * trialStepPoint.getEntry(j);
            }
            temp *= modelSecondDerivativesParameters.getEntry(k);
            for (let i = 0; i < n; i++) {
              gradientAtTrustRegionCenter.setEntry(
                i,
                gradientAtTrustRegionCenter.getEntry(i) + temp * interpolationPoints.getEntry(k, i),
              );
            }
          }
        }

        // Calculate the parameters of the least Frobenius norm interpolant to
        // the current data, the gradient of this interpolant at XOPT being put
        // into VLAG(NPT+I), I=1,2,...,N.

        if (ntrits > 0) {
          for (let k = 0; k < npt; k++) {
            lagrangeValuesAtNewPoint.setEntry(
              k,
              fAtInterpolationPoints.getEntry(k) -
                fAtInterpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex),
            );
            work3.setEntry(k, ZERO);
          }
          for (let j = 0; j < nptm; j++) {
            let sum = ZERO;
            for (let k = 0; k < npt; k++) {
              sum += zMatrix.getEntry(k, j) * lagrangeValuesAtNewPoint.getEntry(k);
            }
            for (let k = 0; k < npt; k++) {
              work3.setEntry(k, work3.getEntry(k) + sum * zMatrix.getEntry(k, j));
            }
          }
          for (let k = 0; k < npt; k++) {
            let sum = ZERO;
            for (let j = 0; j < n; j++) {
              sum += interpolationPoints.getEntry(k, j) * trustRegionCenterOffset.getEntry(j);
            }
            work2.setEntry(k, work3.getEntry(k));
            work3.setEntry(k, sum * work3.getEntry(k));
          }
          let gqsq = ZERO;
          let gisq = ZERO;
          for (let i = 0; i < n; i++) {
            let sum = ZERO;
            for (let k = 0; k < npt; k++) {
              sum +=
                bMatrix.getEntry(k, i) * lagrangeValuesAtNewPoint.getEntry(k) +
                interpolationPoints.getEntry(k, i) * work3.getEntry(k);
            }
            if (trustRegionCenterOffset.getEntry(i) === lowerDifference.getEntry(i)) {
              // Computing MIN
              // Computing 2nd power
              const d1 = Math.min(ZERO, gradientAtTrustRegionCenter.getEntry(i));
              gqsq += d1 * d1;
              // Computing 2nd power
              const d2 = Math.min(ZERO, sum);
              gisq += d2 * d2;
            } else if (trustRegionCenterOffset.getEntry(i) === upperDifference.getEntry(i)) {
              // Computing MAX
              // Computing 2nd power
              const d1 = Math.max(ZERO, gradientAtTrustRegionCenter.getEntry(i));
              gqsq += d1 * d1;
              // Computing 2nd power
              const d2 = Math.max(ZERO, sum);
              gisq += d2 * d2;
            } else {
              // Computing 2nd power
              const d1 = gradientAtTrustRegionCenter.getEntry(i);
              gqsq += d1 * d1;
              gisq += sum * sum;
            }
            lagrangeValuesAtNewPoint.setEntry(npt + i, sum);
          }

          // Test whether to replace the new quadratic model by the least Frobenius
          // norm interpolant, making the replacement if the test is satisfied.

          ++itest;
          if (gqsq < TEN * gisq) {
            itest = 0;
          }
          if (itest >= 3) {
            for (let i = 0, max = Math.max(npt, nh); i < max; i++) {
              if (i < n) {
                gradientAtTrustRegionCenter.setEntry(i, lagrangeValuesAtNewPoint.getEntry(npt + i));
              }
              if (i < npt) {
                modelSecondDerivativesParameters.setEntry(i, work2.getEntry(i));
              }
              if (i < nh) {
                modelSecondDerivativesValues.setEntry(i, ZERO);
              }
              itest = 0;
            }
          }
        }

        // If a trust region step has provided a sufficient decrease in F, then
        // branch for another trust region calculation.

        if (ntrits === 0) {
          state = 60;
          continue;
        }
        if (f <= fopt + ONE_OVER_TEN * vquad) {
          state = 60;
          continue;
        }

        // Alternatively, find out if the interpolation points are close enough
        // to the best point so far.

        // Computing MAX
        // Computing 2nd power
        const d1 = TWO * delta;
        // Computing 2nd power
        const d2 = TEN * rho;
        distsq = Math.max(d1 * d1, d2 * d2);
        state = 650;
        continue;
      }
      if (state === 650) {
        knew = -1;
        for (let k = 0; k < npt; k++) {
          let sum = ZERO;
          for (let j = 0; j < n; j++) {
            // Computing 2nd power
            const d1 = interpolationPoints.getEntry(k, j) - trustRegionCenterOffset.getEntry(j);
            sum += d1 * d1;
          }
          if (sum > distsq) {
            knew = k;
            distsq = sum;
          }
        }

        // If KNEW is positive, then ALTMOV finds alternative new positions for
        // the KNEW-th interpolation point within distance ADELT of XOPT.

        if (knew >= 0) {
          const dist = Math.sqrt(distsq);
          if (ntrits === -1) {
            // Computing MIN
            delta = Math.min(ONE_OVER_TEN * delta, HALF * dist);
            if (delta <= rho * 1.5) {
              delta = rho;
            }
          }
          ntrits = 0;
          // Computing MAX
          // Computing MIN
          const d1 = Math.min(ONE_OVER_TEN * dist, delta);
          adelt = Math.max(d1, rho);
          dsq = adelt * adelt;
          state = 90;
          continue;
        }
        if (ntrits === -1) {
          state = 680;
          continue;
        }
        if (ratio > ZERO) {
          state = 60;
          continue;
        }
        if (Math.max(delta, dnorm) > rho) {
          state = 60;
          continue;
        }

        // The calculations with the current value of RHO are complete.
        state = 680;
        continue;
      }
      if (state === 680) {
        if (rho > this.stoppingTrustRegionRadius) {
          delta = HALF * rho;
          ratio = rho / this.stoppingTrustRegionRadius;
          if (ratio <= SIXTEEN) {
            rho = this.stoppingTrustRegionRadius;
          } else if (ratio <= TWO_HUNDRED_FIFTY) {
            rho = Math.sqrt(ratio) * this.stoppingTrustRegionRadius;
          } else {
            rho *= ONE_OVER_TEN;
          }
          delta = Math.max(delta, rho);
          ntrits = 0;
          nfsav = this.getEvaluations();
          state = 60;
          continue;
        }

        // Return from the calculation, after another Newton-Raphson step, if
        // it is too short to have been tried before.

        if (ntrits === -1) {
          state = 360;
          continue;
        }
        state = 720;
        continue;
      }
      if (state === 720) {
        if (fAtInterpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex) <= fsave) {
          for (let i = 0; i < n; i++) {
            // Computing MIN
            // Computing MAX
            const d3 = lowerBound[i]!;
            const d4 = originShift.getEntry(i) + trustRegionCenterOffset.getEntry(i);
            const d1 = Math.max(d3, d4);
            const d2 = upperBound[i]!;
            currentBest.setEntry(i, Math.min(d1, d2));
            if (trustRegionCenterOffset.getEntry(i) === lowerDifference.getEntry(i)) {
              currentBest.setEntry(i, lowerBound[i]!);
            }
            if (trustRegionCenterOffset.getEntry(i) === upperDifference.getEntry(i)) {
              currentBest.setEntry(i, upperBound[i]!);
            }
          }
          f = fAtInterpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex);
        }
        return f;
      }
      throw new MathIllegalStateException('bobyqb');
    }
  }

  /**
   * ALTMOV: new position for the KNEW-th interpolation point (XNEW) and the constrained
   * Cauchy step (XALT). Returns [alpha, cauchy].
   */
  private altmov(knew: number, adelt: number): [number, number] {
    const n = this.currentBest.getDimension();
    const npt = this.numberOfInterpolationPoints;

    const zMatrix = this.zMatrix;
    const bMatrix = this.bMatrix;
    const interpolationPoints = this.interpolationPoints;
    const trustRegionCenterOffset = this.trustRegionCenterOffset;
    const lowerDifference = this.lowerDifference;
    const upperDifference = this.upperDifference;
    const newPoint = this.newPoint;
    const alternativeNewPoint = this.alternativeNewPoint;

    const glag = new ArrayRealVector(n);
    const hcol = new ArrayRealVector(npt);

    const work1 = new ArrayRealVector(n);
    const work2 = new ArrayRealVector(n);

    for (let k = 0; k < npt; k++) {
      hcol.setEntry(k, ZERO);
    }
    for (let j = 0, max = npt - n - 1; j < max; j++) {
      const tmp = zMatrix.getEntry(knew, j);
      for (let k = 0; k < npt; k++) {
        hcol.setEntry(k, hcol.getEntry(k) + tmp * zMatrix.getEntry(k, j));
      }
    }
    const alpha = hcol.getEntry(knew);
    const ha = HALF * alpha;

    // Calculate the gradient of the KNEW-th Lagrange function at XOPT.

    for (let i = 0; i < n; i++) {
      glag.setEntry(i, bMatrix.getEntry(knew, i));
    }
    for (let k = 0; k < npt; k++) {
      let tmp = ZERO;
      for (let j = 0; j < n; j++) {
        tmp += interpolationPoints.getEntry(k, j) * trustRegionCenterOffset.getEntry(j);
      }
      tmp *= hcol.getEntry(k);
      for (let i = 0; i < n; i++) {
        glag.setEntry(i, glag.getEntry(i) + tmp * interpolationPoints.getEntry(k, i));
      }
    }

    // Search for a large denominator along the straight lines through XOPT
    // and another interpolation point.

    let presav = ZERO;
    let step = Number.NaN;
    let ksav = 0;
    let ibdsav = 0;
    let stpsav = 0;
    for (let k = 0; k < npt; k++) {
      if (k === this.trustRegionCenterInterpolationPointIndex) {
        continue;
      }
      let dderiv = ZERO;
      let distsq = ZERO;
      for (let i = 0; i < n; i++) {
        const tmp = interpolationPoints.getEntry(k, i) - trustRegionCenterOffset.getEntry(i);
        dderiv += glag.getEntry(i) * tmp;
        distsq += tmp * tmp;
      }
      let subd = adelt / Math.sqrt(distsq);
      let slbd = -subd;
      let ilbd = 0;
      let iubd = 0;
      const sumin = Math.min(ONE, subd);

      // Revise SLBD and SUBD if necessary because of the bounds in SL and SU.

      for (let i = 0; i < n; i++) {
        const tmp = interpolationPoints.getEntry(k, i) - trustRegionCenterOffset.getEntry(i);
        if (tmp > ZERO) {
          if (slbd * tmp < lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) {
            slbd = (lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) / tmp;
            ilbd = -i - 1;
          }
          if (subd * tmp > upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) {
            // Computing MAX
            subd = Math.max(sumin, (upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) / tmp);
            iubd = i + 1;
          }
        } else if (tmp < ZERO) {
          if (slbd * tmp > upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) {
            slbd = (upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) / tmp;
            ilbd = i + 1;
          }
          if (subd * tmp < lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) {
            // Computing MAX
            subd = Math.max(sumin, (lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i)) / tmp);
            iubd = -i - 1;
          }
        }
      }

      // Seek a large modulus of the KNEW-th Lagrange function when the index
      // of the other interpolation point on the line through XOPT is KNEW.

      step = slbd;
      let isbd = ilbd;
      let vlag = Number.NaN;
      if (k === knew) {
        const diff = dderiv - ONE;
        vlag = slbd * (dderiv - slbd * diff);
        const d1 = subd * (dderiv - subd * diff);
        if (Math.abs(d1) > Math.abs(vlag)) {
          step = subd;
          vlag = d1;
          isbd = iubd;
        }
        const d2 = HALF * dderiv;
        const d3 = d2 - diff * slbd;
        const d4 = d2 - diff * subd;
        if (d3 * d4 < ZERO) {
          const d5 = (d2 * d2) / diff;
          if (Math.abs(d5) > Math.abs(vlag)) {
            step = d2 / diff;
            vlag = d5;
            isbd = 0;
          }
        }

        // Search along each of the other lines through XOPT and another point.
      } else {
        vlag = slbd * (ONE - slbd);
        const tmp = subd * (ONE - subd);
        if (Math.abs(tmp) > Math.abs(vlag)) {
          step = subd;
          vlag = tmp;
          isbd = iubd;
        }
        if (subd > HALF && Math.abs(vlag) < ONE_OVER_FOUR) {
          step = HALF;
          vlag = ONE_OVER_FOUR;
          isbd = 0;
        }
        vlag *= dderiv;
      }

      // Calculate PREDSQ for the current line search and maintain PRESAV.

      const tmp = step * (ONE - step) * distsq;
      const predsq = vlag * vlag * (vlag * vlag + ha * tmp * tmp);
      if (predsq > presav) {
        presav = predsq;
        ksav = k;
        stpsav = step;
        ibdsav = isbd;
      }
    }

    // Construct XNEW in a way that satisfies the bound constraints exactly.

    for (let i = 0; i < n; i++) {
      const tmp =
        trustRegionCenterOffset.getEntry(i) +
        stpsav * (interpolationPoints.getEntry(ksav, i) - trustRegionCenterOffset.getEntry(i));
      newPoint.setEntry(i, Math.max(lowerDifference.getEntry(i), Math.min(upperDifference.getEntry(i), tmp)));
    }
    if (ibdsav < 0) {
      newPoint.setEntry(-ibdsav - 1, lowerDifference.getEntry(-ibdsav - 1));
    }
    if (ibdsav > 0) {
      newPoint.setEntry(ibdsav - 1, upperDifference.getEntry(ibdsav - 1));
    }

    // Prepare for the iterative method that assembles the constrained Cauchy
    // step in W.

    const bigstp = adelt + adelt;
    let iflag = 0;
    let cauchy = Number.NaN;
    let csave = ZERO;
    while (true) {
      let wfixsq = ZERO;
      let ggfree = ZERO;
      for (let i = 0; i < n; i++) {
        const glagValue = glag.getEntry(i);
        work1.setEntry(i, ZERO);
        if (
          Math.min(trustRegionCenterOffset.getEntry(i) - lowerDifference.getEntry(i), glagValue) > ZERO ||
          Math.max(trustRegionCenterOffset.getEntry(i) - upperDifference.getEntry(i), glagValue) < ZERO
        ) {
          work1.setEntry(i, bigstp);
          // Computing 2nd power
          ggfree += glagValue * glagValue;
        }
      }
      if (ggfree === ZERO) {
        return [alpha, ZERO];
      }

      // Investigate whether more components of W can be fixed.
      const tmp1 = adelt * adelt - wfixsq;
      if (tmp1 > ZERO) {
        step = Math.sqrt(tmp1 / ggfree);
        ggfree = ZERO;
        for (let i = 0; i < n; i++) {
          if (work1.getEntry(i) === bigstp) {
            const tmp2 = trustRegionCenterOffset.getEntry(i) - step * glag.getEntry(i);
            if (tmp2 <= lowerDifference.getEntry(i)) {
              work1.setEntry(i, lowerDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i));
              // Computing 2nd power
              const d1 = work1.getEntry(i);
              wfixsq += d1 * d1;
            } else if (tmp2 >= upperDifference.getEntry(i)) {
              work1.setEntry(i, upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i));
              // Computing 2nd power
              const d1 = work1.getEntry(i);
              wfixsq += d1 * d1;
            } else {
              // Computing 2nd power
              const d1 = glag.getEntry(i);
              ggfree += d1 * d1;
            }
          }
        }
      }

      // Set the remaining free components of W and all components of XALT,
      // except that W may be scaled later.

      let gw = ZERO;
      for (let i = 0; i < n; i++) {
        const glagValue = glag.getEntry(i);
        if (work1.getEntry(i) === bigstp) {
          work1.setEntry(i, -step * glagValue);
          const min = Math.min(upperDifference.getEntry(i), trustRegionCenterOffset.getEntry(i) + work1.getEntry(i));
          alternativeNewPoint.setEntry(i, Math.max(lowerDifference.getEntry(i), min));
        } else if (work1.getEntry(i) === ZERO) {
          alternativeNewPoint.setEntry(i, trustRegionCenterOffset.getEntry(i));
        } else if (glagValue > ZERO) {
          alternativeNewPoint.setEntry(i, lowerDifference.getEntry(i));
        } else {
          alternativeNewPoint.setEntry(i, upperDifference.getEntry(i));
        }
        gw += glagValue * work1.getEntry(i);
      }

      // Set CURV to the curvature of the KNEW-th Lagrange function along W.
      // Scale W by a factor less than one if that can reduce the modulus of
      // the Lagrange function at XOPT+W. Set CAUCHY to the final value of
      // the square of this function.

      let curv = ZERO;
      for (let k = 0; k < npt; k++) {
        let tmp = ZERO;
        for (let j = 0; j < n; j++) {
          tmp += interpolationPoints.getEntry(k, j) * work1.getEntry(j);
        }
        curv += hcol.getEntry(k) * tmp * tmp;
      }
      if (iflag === 1) {
        curv = -curv;
      }
      if (curv > -gw && curv < -gw * (ONE + Math.sqrt(TWO))) {
        const scale = -gw / curv;
        for (let i = 0; i < n; i++) {
          const tmp = trustRegionCenterOffset.getEntry(i) + scale * work1.getEntry(i);
          alternativeNewPoint.setEntry(i, Math.max(lowerDifference.getEntry(i), Math.min(upperDifference.getEntry(i), tmp)));
        }
        // Computing 2nd power
        const d1 = HALF * gw * scale;
        cauchy = d1 * d1;
      } else {
        // Computing 2nd power
        const d1 = gw + HALF * curv;
        cauchy = d1 * d1;
      }

      // If IFLAG is zero, then XALT is calculated as before after reversing
      // the sign of GLAG. Thus two XALT vectors become available. The one that
      // is chosen is the one that gives the larger value of CAUCHY.

      if (iflag === 0) {
        for (let i = 0; i < n; i++) {
          glag.setEntry(i, -glag.getEntry(i));
          work2.setEntry(i, alternativeNewPoint.getEntry(i));
        }
        csave = cauchy;
        iflag = 1;
      } else {
        break;
      }
    }
    if (csave > cauchy) {
      for (let i = 0; i < n; i++) {
        alternativeNewPoint.setEntry(i, work2.getEntry(i));
      }
      cauchy = csave;
    }

    return [alpha, cauchy];
  }

  /**
   * PRELIM: sets XBASE, XPT, FVAL, GOPT, HQ, PQ, BMAT and ZMAT for the first iteration,
   * evaluating the function at the npt initial interpolation points.
   */
  private prelim(lowerBound: number[], upperBound: number[]): void {
    const n = this.currentBest.getDimension();
    const npt = this.numberOfInterpolationPoints;
    const ndim = this.bMatrix.getRowDimension();

    const currentBest = this.currentBest;
    const bMatrix = this.bMatrix;
    const zMatrix = this.zMatrix;
    const interpolationPoints = this.interpolationPoints;
    const originShift = this.originShift;
    const fAtInterpolationPoints = this.fAtInterpolationPoints;
    const gradientAtTrustRegionCenter = this.gradientAtTrustRegionCenter;
    const lowerDifference = this.lowerDifference;
    const upperDifference = this.upperDifference;
    const modelSecondDerivativesParameters = this.modelSecondDerivativesParameters;
    const modelSecondDerivativesValues = this.modelSecondDerivativesValues;
    const initialTrustRegionRadius = this.initialTrustRegionRadius;

    const rhosq = initialTrustRegionRadius * initialTrustRegionRadius;
    const recip = 1 / rhosq;
    const np = n + 1;

    // Set XBASE to the initial vector of variables, and set the initial
    // elements of XPT, BMAT, HQ, PQ and ZMAT to zero.

    for (let j = 0; j < n; j++) {
      originShift.setEntry(j, currentBest.getEntry(j));
      for (let k = 0; k < npt; k++) {
        interpolationPoints.setEntry(k, j, ZERO);
      }
      for (let i = 0; i < ndim; i++) {
        bMatrix.setEntry(i, j, ZERO);
      }
    }
    for (let i = 0, max = Math.trunc((n * np) / 2); i < max; i++) {
      modelSecondDerivativesValues.setEntry(i, ZERO);
    }
    for (let k = 0; k < npt; k++) {
      modelSecondDerivativesParameters.setEntry(k, ZERO);
      for (let j = 0, max = npt - np; j < max; j++) {
        zMatrix.setEntry(k, j, ZERO);
      }
    }

    // Begin the initialization procedure.

    let ipt = 0;
    let jpt = 0;
    let fbeg = Number.NaN;
    do {
      const nfm = this.getEvaluations();
      const nfx = nfm - n;
      const nfmm = nfm - 1;
      const nfxm = nfx - 1;
      let stepa = 0;
      let stepb = 0;
      if (nfm <= 2 * n) {
        if (nfm >= 1 && nfm <= n) {
          stepa = initialTrustRegionRadius;
          if (upperDifference.getEntry(nfmm) === ZERO) {
            stepa = -stepa;
          }
          interpolationPoints.setEntry(nfm, nfmm, stepa);
        } else if (nfm > n) {
          stepa = interpolationPoints.getEntry(nfx, nfxm);
          stepb = -initialTrustRegionRadius;
          if (lowerDifference.getEntry(nfxm) === ZERO) {
            stepb = Math.min(TWO * initialTrustRegionRadius, upperDifference.getEntry(nfxm));
          }
          if (upperDifference.getEntry(nfxm) === ZERO) {
            stepb = Math.max(-TWO * initialTrustRegionRadius, lowerDifference.getEntry(nfxm));
          }
          interpolationPoints.setEntry(nfm, nfxm, stepb);
        }
      } else {
        // Not reached with WIDesigner's 2n+1 points.
        const tmp1 = Math.trunc((nfm - np) / n);
        jpt = nfm - tmp1 * n - n;
        ipt = jpt + tmp1;
        if (ipt > n) {
          const tmp2 = jpt;
          jpt = ipt - n;
          ipt = tmp2;
        }
        const iptMinus1 = ipt - 1;
        const jptMinus1 = jpt - 1;
        interpolationPoints.setEntry(nfm, iptMinus1, interpolationPoints.getEntry(ipt, iptMinus1));
        interpolationPoints.setEntry(nfm, jptMinus1, interpolationPoints.getEntry(jpt, jptMinus1));
      }

      // Calculate the next value of F. The least function value so far and
      // its index are required.

      for (let j = 0; j < n; j++) {
        currentBest.setEntry(
          j,
          Math.min(Math.max(lowerBound[j]!, originShift.getEntry(j) + interpolationPoints.getEntry(nfm, j)), upperBound[j]!),
        );
        if (interpolationPoints.getEntry(nfm, j) === lowerDifference.getEntry(j)) {
          currentBest.setEntry(j, lowerBound[j]!);
        }
        if (interpolationPoints.getEntry(nfm, j) === upperDifference.getEntry(j)) {
          currentBest.setEntry(j, upperBound[j]!);
        }
      }

      const objectiveValue = this.computeObjectiveValue(currentBest.toArray());
      const f = this.isMinimize ? objectiveValue : -objectiveValue;
      const numEval = this.getEvaluations(); // nfm + 1
      fAtInterpolationPoints.setEntry(nfm, f);

      if (numEval === 1) {
        fbeg = f;
        this.trustRegionCenterInterpolationPointIndex = 0;
      } else if (f < fAtInterpolationPoints.getEntry(this.trustRegionCenterInterpolationPointIndex)) {
        this.trustRegionCenterInterpolationPointIndex = nfm;
      }

      // Set the nonzero initial elements of BMAT and the quadratic model in the
      // cases when NF is at most 2*N+1.

      if (numEval <= 2 * n + 1) {
        if (numEval >= 2 && numEval <= n + 1) {
          gradientAtTrustRegionCenter.setEntry(nfmm, (f - fbeg) / stepa);
          if (npt < numEval + n) {
            const oneOverStepA = ONE / stepa;
            bMatrix.setEntry(0, nfmm, -oneOverStepA);
            bMatrix.setEntry(nfm, nfmm, oneOverStepA);
            bMatrix.setEntry(npt + nfmm, nfmm, -HALF * rhosq);
          }
        } else if (numEval >= n + 2) {
          const ih = Math.trunc((nfx * (nfx + 1)) / 2) - 1;
          const tmp = (f - fbeg) / stepb;
          const diff = stepb - stepa;
          modelSecondDerivativesValues.setEntry(ih, (TWO * (tmp - gradientAtTrustRegionCenter.getEntry(nfxm))) / diff);
          gradientAtTrustRegionCenter.setEntry(
            nfxm,
            (gradientAtTrustRegionCenter.getEntry(nfxm) * stepb - tmp * stepa) / diff,
          );
          if (stepa * stepb < ZERO && f < fAtInterpolationPoints.getEntry(nfm - n)) {
            fAtInterpolationPoints.setEntry(nfm, fAtInterpolationPoints.getEntry(nfm - n));
            fAtInterpolationPoints.setEntry(nfm - n, f);
            if (this.trustRegionCenterInterpolationPointIndex === nfm) {
              this.trustRegionCenterInterpolationPointIndex = nfm - n;
            }
            interpolationPoints.setEntry(nfm - n, nfxm, stepb);
            interpolationPoints.setEntry(nfm, nfxm, stepa);
          }
          bMatrix.setEntry(0, nfxm, -(stepa + stepb) / (stepa * stepb));
          bMatrix.setEntry(nfm, nfxm, -HALF / interpolationPoints.getEntry(nfm - n, nfxm));
          bMatrix.setEntry(nfm - n, nfxm, -bMatrix.getEntry(0, nfxm) - bMatrix.getEntry(nfm, nfxm));
          zMatrix.setEntry(0, nfxm, Math.sqrt(TWO) / (stepa * stepb));
          zMatrix.setEntry(nfm, nfxm, Math.sqrt(HALF) / rhosq);
          zMatrix.setEntry(nfm - n, nfxm, -zMatrix.getEntry(0, nfxm) - zMatrix.getEntry(nfm, nfxm));
        }

        // Set the off-diagonal second derivatives of the Lagrange functions and
        // the initial quadratic model.
      } else {
        zMatrix.setEntry(0, nfxm, recip);
        zMatrix.setEntry(nfm, nfxm, recip);
        zMatrix.setEntry(ipt, nfxm, -recip);
        zMatrix.setEntry(jpt, nfxm, -recip);

        const ih = Math.trunc((ipt * (ipt - 1)) / 2) + jpt - 1;
        const tmp = interpolationPoints.getEntry(nfm, ipt - 1) * interpolationPoints.getEntry(nfm, jpt - 1);
        modelSecondDerivativesValues.setEntry(
          ih,
          (fbeg - fAtInterpolationPoints.getEntry(ipt) - fAtInterpolationPoints.getEntry(jpt) + f) / tmp,
        );
      }
    } while (this.getEvaluations() < npt);
  }

  /**
   * TRSBOX: truncated conjugate gradient for the trust region subproblem with bounds.
   * Sets XNEW and D; returns [dsq, crvmin].
   */
  private trsbox(
    delta: number,
    gnew: ArrayRealVector,
    xbdi: ArrayRealVector,
    s: ArrayRealVector,
    hs: ArrayRealVector,
    hred: ArrayRealVector,
  ): [number, number] {
    const n = this.currentBest.getDimension();
    const npt = this.numberOfInterpolationPoints;

    const interpolationPoints = this.interpolationPoints;
    const trustRegionCenterOffset = this.trustRegionCenterOffset;
    const gradientAtTrustRegionCenter = this.gradientAtTrustRegionCenter;
    const lowerDifference = this.lowerDifference;
    const upperDifference = this.upperDifference;
    const modelSecondDerivativesParameters = this.modelSecondDerivativesParameters;
    const modelSecondDerivativesValues = this.modelSecondDerivativesValues;
    const newPoint = this.newPoint;
    const trialStepPoint = this.trialStepPoint;

    let dsq = Number.NaN;
    let crvmin = Number.NaN;

    // Local variables
    let ds: number;
    let iu: number;
    let dhd: number;
    let dhs: number;
    let cth: number;
    let shs = 0;
    let sth: number;
    let ssq: number;
    let beta = 0;
    let sdec = 0;
    let blen = 0;
    let iact = -1;
    let nact = 0;
    let angt = 0;
    let qred: number;
    let isav: number;
    let temp = 0;
    let xsav = 0;
    let xsum = 0;
    let angbd = 0;
    let dredg = 0;
    let sredg = 0;
    let iterc: number;
    let resid = 0;
    let delsq = 0;
    let ggsav = 0;
    let tempa = 0;
    let tempb = 0;
    let redmax = 0;
    let dredsq = 0;
    let redsav = 0;
    let gredsq = 0;
    let rednew = 0;
    let itcsav = 0;
    let rdprev = 0;
    let rdnext = 0;
    let stplen = 0;
    let stepsq = 0;
    let itermax = 0;

    // The sign of GOPT(I) gives the sign of the change to the I-th variable
    // that will reduce Q from its value at XOPT.

    iterc = 0;
    nact = 0;
    for (let i = 0; i < n; i++) {
      xbdi.setEntry(i, ZERO);
      if (trustRegionCenterOffset.getEntry(i) <= lowerDifference.getEntry(i)) {
        if (gradientAtTrustRegionCenter.getEntry(i) >= ZERO) {
          xbdi.setEntry(i, MINUS_ONE);
        }
      } else if (
        trustRegionCenterOffset.getEntry(i) >= upperDifference.getEntry(i) &&
        gradientAtTrustRegionCenter.getEntry(i) <= ZERO
      ) {
        xbdi.setEntry(i, ONE);
      }
      if (xbdi.getEntry(i) !== ZERO) {
        ++nact;
      }
      trialStepPoint.setEntry(i, ZERO);
      gnew.setEntry(i, gradientAtTrustRegionCenter.getEntry(i));
    }
    delsq = delta * delta;
    qred = ZERO;
    crvmin = MINUS_ONE;

    // Set the next search direction of the conjugate gradient method.

    let state = 20;
    for (;;) {
      if (state === 20) {
        beta = ZERO;
        state = 30;
        continue;
      }
      if (state === 30) {
        stepsq = ZERO;
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) !== ZERO) {
            s.setEntry(i, ZERO);
          } else if (beta === ZERO) {
            s.setEntry(i, -gnew.getEntry(i));
          } else {
            s.setEntry(i, beta * s.getEntry(i) - gnew.getEntry(i));
          }
          // Computing 2nd power
          const d1 = s.getEntry(i);
          stepsq += d1 * d1;
        }
        if (stepsq === ZERO) {
          state = 190;
          continue;
        }
        if (beta === ZERO) {
          gredsq = stepsq;
          itermax = iterc + n - nact;
        }
        if (gredsq * delsq <= qred * 1e-4 * qred) {
          state = 190;
          continue;
        }

        // Multiply the search direction by the second derivative matrix of Q.
        state = 210;
        continue;
      }
      if (state === 50) {
        resid = delsq;
        ds = ZERO;
        shs = ZERO;
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) === ZERO) {
            // Computing 2nd power
            const d1 = trialStepPoint.getEntry(i);
            resid -= d1 * d1;
            ds += s.getEntry(i) * trialStepPoint.getEntry(i);
            shs += s.getEntry(i) * hs.getEntry(i);
          }
        }
        if (resid <= ZERO) {
          state = 90;
          continue;
        }
        temp = Math.sqrt(stepsq * resid + ds * ds);
        if (ds < ZERO) {
          blen = (temp - ds) / stepsq;
        } else {
          blen = resid / (temp + ds);
        }
        stplen = blen;
        if (shs > ZERO) {
          // Computing MIN
          stplen = Math.min(blen, gredsq / shs);
        }

        // Reduce STPLEN if necessary in order to preserve the simple bounds,
        // letting IACT be the index of the new constrained variable.

        iact = -1;
        for (let i = 0; i < n; i++) {
          if (s.getEntry(i) !== ZERO) {
            xsum = trustRegionCenterOffset.getEntry(i) + trialStepPoint.getEntry(i);
            if (s.getEntry(i) > ZERO) {
              temp = (upperDifference.getEntry(i) - xsum) / s.getEntry(i);
            } else {
              temp = (lowerDifference.getEntry(i) - xsum) / s.getEntry(i);
            }
            if (temp < stplen) {
              stplen = temp;
              iact = i;
            }
          }
        }

        // Update CRVMIN, GNEW and D. Set SDEC to the decrease that occurs in Q.

        sdec = ZERO;
        if (stplen > ZERO) {
          ++iterc;
          temp = shs / stepsq;
          if (iact === -1 && temp > ZERO) {
            crvmin = Math.min(crvmin, temp);
            if (crvmin === MINUS_ONE) {
              crvmin = temp;
            }
          }
          ggsav = gredsq;
          gredsq = ZERO;
          for (let i = 0; i < n; i++) {
            gnew.setEntry(i, gnew.getEntry(i) + stplen * hs.getEntry(i));
            if (xbdi.getEntry(i) === ZERO) {
              // Computing 2nd power
              const d1 = gnew.getEntry(i);
              gredsq += d1 * d1;
            }
            trialStepPoint.setEntry(i, trialStepPoint.getEntry(i) + stplen * s.getEntry(i));
          }
          // Computing MAX
          const d1 = stplen * (ggsav - HALF * stplen * shs);
          sdec = Math.max(d1, ZERO);
          qred += sdec;
        }

        // Restart the conjugate gradient method if it has hit a new bound.

        if (iact >= 0) {
          ++nact;
          xbdi.setEntry(iact, ONE);
          if (s.getEntry(iact) < ZERO) {
            xbdi.setEntry(iact, MINUS_ONE);
          }
          // Computing 2nd power
          const d1 = trialStepPoint.getEntry(iact);
          delsq -= d1 * d1;
          if (delsq <= ZERO) {
            state = 190;
            continue;
          }
          state = 20;
          continue;
        }

        // If STPLEN is less than BLEN, then either apply another conjugate
        // gradient iteration or RETURN.

        if (stplen < blen) {
          if (iterc === itermax) {
            state = 190;
            continue;
          }
          if (sdec <= qred * 0.01) {
            state = 190;
            continue;
          }
          beta = gredsq / ggsav;
          state = 30;
          continue;
        }
        state = 90;
        continue;
      }
      if (state === 90) {
        crvmin = ZERO;
        state = 100;
        continue;
      }
      if (state === 100) {
        if (nact >= n - 1) {
          state = 190;
          continue;
        }
        dredsq = ZERO;
        dredg = ZERO;
        gredsq = ZERO;
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) === ZERO) {
            // Computing 2nd power
            let d1 = trialStepPoint.getEntry(i);
            dredsq += d1 * d1;
            dredg += trialStepPoint.getEntry(i) * gnew.getEntry(i);
            // Computing 2nd power
            d1 = gnew.getEntry(i);
            gredsq += d1 * d1;
            s.setEntry(i, trialStepPoint.getEntry(i));
          } else {
            s.setEntry(i, ZERO);
          }
        }
        itcsav = iterc;
        state = 210;
        continue;
      }
      if (state === 120) {
        ++iterc;
        temp = gredsq * dredsq - dredg * dredg;
        if (temp <= qred * 1e-4 * qred) {
          state = 190;
          continue;
        }
        temp = Math.sqrt(temp);
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) === ZERO) {
            s.setEntry(i, (dredg * trialStepPoint.getEntry(i) - dredsq * gnew.getEntry(i)) / temp);
          } else {
            s.setEntry(i, ZERO);
          }
        }
        sredg = -temp;

        // By considering the simple bounds on the variables, calculate an upper
        // bound on the tangent of half the angle of the alternative iteration,
        // namely ANGBD.
        //
        // Upstream defect, kept: in Java, "state = 100; break;" inside the for loop below
        // only leaves the loop; the statement after the loop then sets state = 210. The
        // intended branch back to label 100 never happens: the variable is fixed (xbdi,
        // nact), the remaining variables are not examined, and the code goes on to 210.

        angbd = ONE;
        iact = -1;
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) === ZERO) {
            tempa = trustRegionCenterOffset.getEntry(i) + trialStepPoint.getEntry(i) - lowerDifference.getEntry(i);
            tempb = upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i) - trialStepPoint.getEntry(i);
            if (tempa <= ZERO) {
              ++nact;
              xbdi.setEntry(i, MINUS_ONE);
              break; // Java: state = 100; break; (overwritten below)
            } else if (tempb <= ZERO) {
              ++nact;
              xbdi.setEntry(i, ONE);
              break; // Java: state = 100; break; (overwritten below)
            }
            // Computing 2nd power
            let d1 = trialStepPoint.getEntry(i);
            // Computing 2nd power
            const d2 = s.getEntry(i);
            ssq = d1 * d1 + d2 * d2;
            // Computing 2nd power
            d1 = trustRegionCenterOffset.getEntry(i) - lowerDifference.getEntry(i);
            temp = ssq - d1 * d1;
            if (temp > ZERO) {
              temp = Math.sqrt(temp) - s.getEntry(i);
              if (angbd * temp > tempa) {
                angbd = tempa / temp;
                iact = i;
                xsav = MINUS_ONE;
              }
            }
            // Computing 2nd power
            d1 = upperDifference.getEntry(i) - trustRegionCenterOffset.getEntry(i);
            temp = ssq - d1 * d1;
            if (temp > ZERO) {
              temp = Math.sqrt(temp) + s.getEntry(i);
              if (angbd * temp > tempb) {
                angbd = tempb / temp;
                iact = i;
                xsav = ONE;
              }
            }
          }
        }

        // Calculate HHD and some curvatures for the alternative iteration.

        state = 210;
        continue;
      }
      if (state === 150) {
        shs = ZERO;
        dhs = ZERO;
        dhd = ZERO;
        for (let i = 0; i < n; i++) {
          if (xbdi.getEntry(i) === ZERO) {
            shs += s.getEntry(i) * hs.getEntry(i);
            dhs += trialStepPoint.getEntry(i) * hs.getEntry(i);
            dhd += trialStepPoint.getEntry(i) * hred.getEntry(i);
          }
        }

        // Seek the greatest reduction in Q for a range of equally spaced values
        // of ANGT in [0,ANGBD], where ANGT is the tangent of half the angle of
        // the alternative iteration.

        redmax = ZERO;
        isav = -1;
        redsav = ZERO;
        iu = Math.trunc(angbd * 17 + 3.1);
        for (let i = 0; i < iu; i++) {
          angt = (angbd * i) / iu;
          sth = (angt + angt) / (ONE + angt * angt);
          temp = shs + angt * (angt * dhd - dhs - dhs);
          rednew = sth * (angt * dredg - sredg - HALF * sth * temp);
          if (rednew > redmax) {
            redmax = rednew;
            isav = i;
            rdprev = redsav;
          } else if (i === isav + 1) {
            rdnext = rednew;
          }
          redsav = rednew;
        }

        // Return if the reduction is zero. Otherwise, set the sine and cosine
        // of the angle of the alternative iteration, and calculate SDEC.

        if (isav < 0) {
          state = 190;
          continue;
        }
        if (isav < iu) {
          temp = (rdnext - rdprev) / (redmax + redmax - rdprev - rdnext);
          angt = (angbd * (isav + HALF * temp)) / iu;
        }
        cth = (ONE - angt * angt) / (ONE + angt * angt);
        sth = (angt + angt) / (ONE + angt * angt);
        temp = shs + angt * (angt * dhd - dhs - dhs);
        sdec = sth * (angt * dredg - sredg - HALF * sth * temp);
        if (sdec <= ZERO) {
          state = 190;
          continue;
        }

        // Update GNEW, D and HRED. If the angle of the alternative iteration
        // is restricted by a bound on a free variable, that variable is fixed
        // at the bound.

        dredg = ZERO;
        gredsq = ZERO;
        for (let i = 0; i < n; i++) {
          gnew.setEntry(i, gnew.getEntry(i) + (cth - ONE) * hred.getEntry(i) + sth * hs.getEntry(i));
          if (xbdi.getEntry(i) === ZERO) {
            trialStepPoint.setEntry(i, cth * trialStepPoint.getEntry(i) + sth * s.getEntry(i));
            dredg += trialStepPoint.getEntry(i) * gnew.getEntry(i);
            // Computing 2nd power
            const d1 = gnew.getEntry(i);
            gredsq += d1 * d1;
          }
          hred.setEntry(i, cth * hred.getEntry(i) + sth * hs.getEntry(i));
        }
        qred += sdec;
        if (iact >= 0 && isav === iu) {
          ++nact;
          xbdi.setEntry(iact, xsav);
          state = 100;
          continue;
        }

        // If SDEC is sufficiently small, then RETURN after setting XNEW to
        // XOPT+D, giving careful attention to the bounds.

        if (sdec > qred * 0.01) {
          state = 120;
          continue;
        }
        state = 190;
        continue;
      }
      if (state === 190) {
        dsq = ZERO;
        for (let i = 0; i < n; i++) {
          // Computing MAX
          // Computing MIN
          const min = Math.min(trustRegionCenterOffset.getEntry(i) + trialStepPoint.getEntry(i), upperDifference.getEntry(i));
          newPoint.setEntry(i, Math.max(min, lowerDifference.getEntry(i)));
          if (xbdi.getEntry(i) === MINUS_ONE) {
            newPoint.setEntry(i, lowerDifference.getEntry(i));
          }
          if (xbdi.getEntry(i) === ONE) {
            newPoint.setEntry(i, upperDifference.getEntry(i));
          }
          trialStepPoint.setEntry(i, newPoint.getEntry(i) - trustRegionCenterOffset.getEntry(i));
          // Computing 2nd power
          const d1 = trialStepPoint.getEntry(i);
          dsq += d1 * d1;
        }
        return [dsq, crvmin];
        // The following instructions multiply the current S-vector by the second
        // derivative matrix of the quadratic model, putting the product in HS.
      }
      if (state === 210) {
        let ih = 0;
        for (let j = 0; j < n; j++) {
          hs.setEntry(j, ZERO);
          for (let i = 0; i <= j; i++) {
            if (i < j) {
              hs.setEntry(j, hs.getEntry(j) + modelSecondDerivativesValues.getEntry(ih) * s.getEntry(i));
            }
            hs.setEntry(i, hs.getEntry(i) + modelSecondDerivativesValues.getEntry(ih) * s.getEntry(j));
            ih++;
          }
        }
        const tmp = ebeMultiply(interpolationPoints.operate(s), modelSecondDerivativesParameters);
        for (let k = 0; k < npt; k++) {
          if (modelSecondDerivativesParameters.getEntry(k) !== ZERO) {
            for (let i = 0; i < n; i++) {
              hs.setEntry(i, hs.getEntry(i) + tmp.getEntry(k) * interpolationPoints.getEntry(k, i));
            }
          }
        }
        if (crvmin !== ZERO) {
          state = 50;
          continue;
        }
        if (iterc > itcsav) {
          state = 150;
          continue;
        }
        for (let i = 0; i < n; i++) {
          hred.setEntry(i, hs.getEntry(i));
        }
        state = 120;
        continue;
      }
      throw new MathIllegalStateException('trsbox');
    }
  }

  /**
   * UPDATE: updates BMAT and ZMAT for the new position of the interpolation point KNEW.
   */
  private update(beta: number, denom: number, knew: number): void {
    const n = this.currentBest.getDimension();
    const npt = this.numberOfInterpolationPoints;
    const nptm = npt - n - 1;

    const zMatrix = this.zMatrix;
    const bMatrix = this.bMatrix;
    const lagrangeValuesAtNewPoint = this.lagrangeValuesAtNewPoint;

    // XXX Should probably be split into two arrays. (upstream comment)
    const work = new ArrayRealVector(npt + n);

    let ztest = ZERO;
    for (let k = 0; k < npt; k++) {
      for (let j = 0; j < nptm; j++) {
        // Computing MAX
        ztest = Math.max(ztest, Math.abs(zMatrix.getEntry(k, j)));
      }
    }
    ztest *= 1e-20;

    // Apply the rotations that put zeros in the KNEW-th row of ZMAT.

    for (let j = 1; j < nptm; j++) {
      const d1 = zMatrix.getEntry(knew, j);
      if (Math.abs(d1) > ztest) {
        // Computing 2nd power
        const d2 = zMatrix.getEntry(knew, 0);
        // Computing 2nd power
        const d3 = zMatrix.getEntry(knew, j);
        const d4 = Math.sqrt(d2 * d2 + d3 * d3);
        const d5 = zMatrix.getEntry(knew, 0) / d4;
        const d6 = zMatrix.getEntry(knew, j) / d4;
        for (let i = 0; i < npt; i++) {
          const d7 = d5 * zMatrix.getEntry(i, 0) + d6 * zMatrix.getEntry(i, j);
          zMatrix.setEntry(i, j, d5 * zMatrix.getEntry(i, j) - d6 * zMatrix.getEntry(i, 0));
          zMatrix.setEntry(i, 0, d7);
        }
      }
      zMatrix.setEntry(knew, j, ZERO);
    }

    // Put the first NPT components of the KNEW-th column of HLAG into W,
    // and calculate the parameters of the updating formula.

    for (let i = 0; i < npt; i++) {
      work.setEntry(i, zMatrix.getEntry(knew, 0) * zMatrix.getEntry(i, 0));
    }
    const alpha = work.getEntry(knew);
    const tau = lagrangeValuesAtNewPoint.getEntry(knew);
    lagrangeValuesAtNewPoint.setEntry(knew, lagrangeValuesAtNewPoint.getEntry(knew) - ONE);

    // Complete the updating of ZMAT.

    const sqrtDenom = Math.sqrt(denom);
    const d1 = tau / sqrtDenom;
    const d2 = zMatrix.getEntry(knew, 0) / sqrtDenom;
    for (let i = 0; i < npt; i++) {
      zMatrix.setEntry(i, 0, d1 * zMatrix.getEntry(i, 0) - d2 * lagrangeValuesAtNewPoint.getEntry(i));
    }

    // Finally, update the matrix BMAT.

    for (let j = 0; j < n; j++) {
      const jp = npt + j;
      work.setEntry(jp, bMatrix.getEntry(knew, j));
      const d3 = (alpha * lagrangeValuesAtNewPoint.getEntry(jp) - tau * work.getEntry(jp)) / denom;
      const d4 = (-beta * work.getEntry(jp) - tau * lagrangeValuesAtNewPoint.getEntry(jp)) / denom;
      for (let i = 0; i <= jp; i++) {
        bMatrix.setEntry(
          i,
          j,
          bMatrix.getEntry(i, j) + d3 * lagrangeValuesAtNewPoint.getEntry(i) + d4 * work.getEntry(i),
        );
        if (i >= npt) {
          bMatrix.setEntry(jp, i - npt, bMatrix.getEntry(i, j));
        }
      }
    }
  }

  /** Validity checks and allocation of the working arrays. */
  private setup(lowerBound: number[], upperBound: number[]): void {
    const init = this.getStartPoint();
    const dimension = init.length;

    // Check problem dimension.
    if (dimension < MINIMUM_PROBLEM_DIMENSION) {
      throw new NumberIsTooSmallException(dimension, MINIMUM_PROBLEM_DIMENSION);
    }
    // Check number of interpolation points.
    const nPointsInterval = [dimension + 2, Math.trunc(((dimension + 2) * (dimension + 1)) / 2)] as const;
    if (
      this.numberOfInterpolationPoints < nPointsInterval[0] ||
      this.numberOfInterpolationPoints > nPointsInterval[1]
    ) {
      throw new OutOfRangeException(this.numberOfInterpolationPoints, nPointsInterval[0], nPointsInterval[1]);
    }

    // Initialize bound differences.
    this.boundDifference = new Array<number>(dimension).fill(0);

    const requiredMinDiff = 2 * this.initialTrustRegionRadius;
    let minDiff = Number.POSITIVE_INFINITY;
    for (let i = 0; i < dimension; i++) {
      this.boundDifference[i] = upperBound[i]! - lowerBound[i]!;
      minDiff = Math.min(minDiff, this.boundDifference[i]!);
    }
    if (minDiff < requiredMinDiff) {
      this.initialTrustRegionRadius = minDiff / 3.0;
    }

    // Initialize the data structures used by the "bobyqa" method.
    const npt = this.numberOfInterpolationPoints;
    this.bMatrix = new Array2DRowRealMatrix(dimension + npt, dimension);
    this.zMatrix = new Array2DRowRealMatrix(npt, npt - dimension - 1);
    this.interpolationPoints = new Array2DRowRealMatrix(npt, dimension);
    this.originShift = new ArrayRealVector(dimension);
    this.fAtInterpolationPoints = new ArrayRealVector(npt);
    this.trustRegionCenterOffset = new ArrayRealVector(dimension);
    this.gradientAtTrustRegionCenter = new ArrayRealVector(dimension);
    this.lowerDifference = new ArrayRealVector(dimension);
    this.upperDifference = new ArrayRealVector(dimension);
    this.modelSecondDerivativesParameters = new ArrayRealVector(npt);
    this.newPoint = new ArrayRealVector(dimension);
    this.alternativeNewPoint = new ArrayRealVector(dimension);
    this.trialStepPoint = new ArrayRealVector(dimension);
    this.lagrangeValuesAtNewPoint = new ArrayRealVector(dimension + npt);
    this.modelSecondDerivativesValues = new ArrayRealVector(Math.trunc((dimension * (dimension + 1)) / 2));
  }
}
