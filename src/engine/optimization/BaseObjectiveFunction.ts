/**
 * Base class to represent an objective function to be optimized.
 * 
 * Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */
// Base class for optimization objective functions. Each derived class supports
// optimization of specific aspects of an instrument geometry.
//
// @author Burton Patkau
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/BaseObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported:
// - multistart (rangeProcessor, isMultiStart, isOptimizerMatch): disabled in the
//   whistle wiring. The multistart branch of getNrInterpolations is dropped with it.
// - cancellation (cancel, setCancel, OperationCancelledException).
// - the OPTIMIZATION_INTENT constants (used by the GUI model only).
// - setConstraintsBounds and setConstraints(Constraints) (loading of constraint files).
// Java overloads: value(double[]) and value(double) are one method taking either;
// the abstract setConstraints() is named setDefaultConstraints() because
// TypeScript has no overloads of an abstract method.
// No optimizer is used here: the optimizer reads optimizerType, maxEvaluations,
// getNrInterpolations, getInitialTrustRegionRadius, getStoppingTrustRegionRadius,
// getStdDev, getSimplexStepSize, the bounds and the evaluation counters.

import type { Instrument } from '../geometry/Instrument.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Fingering } from '../note/Fingering.ts';
import type { Tuning } from '../note/Tuning.ts';
import { Constraints } from './Constraints.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export type OptimizerType =
  | 'BrentOptimizer'
  | 'BOBYQAOptimizer'
  | 'CMAESOptimizer'
  | 'DIRECTOptimizer'
  | 'SimplexOptimizer'
  | 'PowellOptimizer';

export abstract class BaseObjectiveFunction {
  // Information about what is to be optimized.
  protected calculator: InstrumentCalculator;
  protected fingeringTargets: Fingering[];
  protected evaluator: EvaluatorInterface;
  protected firstStageEvaluator: EvaluatorInterface | null = null;

  // Description of the geometry that this particular objective function supports.
  protected nrDimensions: number; // Number of geometry values. Constant for each derived class.
  protected lowerBounds: number[] | null = null; // Lower bound for each geometry value.
  protected upperBounds: number[] | null = null; // Upper bound for each geometry value.
  protected constraints: Constraints; // Description of bounds.

  // Recommended optimization method.
  protected optimizerType: OptimizerType;
  protected maxEvaluations: number; // Limit on number of error norm calculations.
  // Used by the BOBYQA optimizer for processing and termination logic. Null: not computed.
  protected initialTrustRegionRadius: number | null = null;

  // Statistics for the results of an optimization.
  protected tuningsDone: number; // Number of tuning error calculations.
  protected evaluationsDone: number; // Number of calculations of error norm.

  protected runTwoStageOptimization = false;

  /** The constructor sets what is to be optimized. */
  constructor(aCalculator: InstrumentCalculator, tuning: Tuning, aEvaluator: EvaluatorInterface) {
    this.calculator = aCalculator;
    this.fingeringTargets = tuning.getFingering();
    this.evaluator = aEvaluator;
    this.nrDimensions = 0;
    this.optimizerType = 'BOBYQAOptimizer';
    this.maxEvaluations = 10000;
    this.evaluationsDone = 0;
    this.tuningsDone = 0;
    const instrument = aCalculator.getInstrument();
    if (instrument === null) {
      // Java: NullPointerException.
      throw new Error('The calculator has no instrument');
    }
    this.constraints = new Constraints(instrument.getLengthType());
  }

  /**
   * The objective function to be optimized, a sum of squares of the error value
   * specific to the derived class. A number is the one-dimensional point
   * (requires nrDimensions == 1).
   */
  value(point: number[] | number): number {
    if (typeof point === 'number') {
      return this.value([point]);
    }
    ++this.evaluationsDone;
    const errorVector = this.getErrorVector(point);
    this.tuningsDone += errorVector.length;
    return this.calcNorm(errorVector);
  }

  /** Supports the changing of the evaluator at any time. */
  setEvaluator(aEvaluator: EvaluatorInterface): void {
    this.evaluator = aEvaluator;
  }

  getEvaluator(): EvaluatorInterface {
    return this.evaluator;
  }

  getFirstStageEvaluator(): EvaluatorInterface | null {
    return this.firstStageEvaluator;
  }

  setFirstStageEvaluator(aFirstStageEvaluator: EvaluatorInterface | null): void {
    this.firstStageEvaluator = aFirstStageEvaluator;
  }

  getCalculator(): InstrumentCalculator {
    return this.calculator;
  }

  /**
   * Calculate errors at each fingering target.
   * @param point geometry values to test. point.length == nrDimensions.
   * @return array of error values, one for each fingering target.
   */
  getErrorVector(point: number[]): number[] {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    this.setGeometryPoint(point);
    return this.evaluator.calculateErrorVector(this.fingeringTargets);
  }

  /**
   * Calculate an error norm from an error vector, as the sum of squares. Weight each
   * squared error by the optimization weight from each Fingering (the error at index
   * i belongs to fingering i; decision A1 is implemented by the evaluators).
   */
  calcNorm(errorVector: number[]): number {
    let norm = 0.0;
    for (let i = 0; i < errorVector.length; i++) {
      const err = errorVector[i] as number;
      const weight = (this.fingeringTargets[i] as Fingering).getOptimizationWeight();
      if (weight > 0) {
        norm += err * err * weight;
      }
    }
    return norm;
  }

  isRunTwoStageOptimization(): boolean {
    return this.runTwoStageOptimization && this.firstStageEvaluator !== null;
  }

  setRunTwoStageOptimization(aRunTwoStageOptimization: boolean): void {
    this.runTwoStageOptimization = aRunTwoStageOptimization;
  }

  /**
   * Retrieve physical geometry values from the instrument. Specific values depend
   * on the derived class.
   * @return point.length == nrDimensions.
   */
  abstract getGeometryPoint(): number[];

  /**
   * Set physical geometry values for an instrument. Specific values depend on the
   * derived class.
   * @param point point.length == nrDimensions.
   * @throws DimensionMismatchException
   */
  abstract setGeometryPoint(point: number[]): void;

  /**
   * Retrieve geometry values from the instrument, ensuring the values lie within the
   * current bounds: lowerBounds[i] <= point[i] <= upperBounds[i].
   */
  getInitialPoint(): number[] {
    const unnormalized = this.getGeometryPoint();
    const normalized = new Array<number>(unnormalized.length).fill(0);
    const lower = this.lowerBounds as number[];
    const upper = this.upperBounds as number[];

    for (let i = 0; i < unnormalized.length; i++) {
      const value = unnormalized[i] as number;
      if (value <= (lower[i] as number)) {
        normalized[i] = lower[i] as number;
      } else if (value >= (upper[i] as number)) {
        normalized[i] = upper[i] as number;
      } else {
        normalized[i] = value;
      }
    }
    return normalized;
  }

  /**
   * From the number of dimensions, propose a useful number of interpolations if the
   * optimizer type requires it.
   */
  getNrInterpolations(): number {
    if (this.optimizerType === 'CMAESOptimizer') {
      // Typical population size used for CMAES. Java: 5 + (int) (5 * FastMath.log(n)).
      // FastMath.log and Math.log may differ in the last bit; only the truncation
      // matters, and it differs only if 5 log(n) is within 1e-15 of an integer.
      return 5 + Math.trunc(5 * Math.log(this.nrDimensions));
    }

    if (this.optimizerType === 'BOBYQAOptimizer' || this.optimizerType === 'DIRECTOptimizer') {
      // Largest recommended value for BOBYQA.
      return 2 * this.nrDimensions + 1;
    }
    // Not required for other optimizers.
    return 1;
  }

  /**
   * From the bounds, propose a useful standard deviation for each dimension, should
   * the optimizer type require it (CMAES).
   */
  getStdDev(): number[] {
    const sigma = new Array<number>(this.nrDimensions).fill(0);
    const lower = this.lowerBounds as number[];
    const upper = this.upperBounds as number[];
    for (let i = 0; i < this.nrDimensions; i++) {
      if ((upper[i] as number) <= (lower[i] as number)) {
        sigma[i] = 0.0;
      } else {
        sigma[i] = 0.2 * ((upper[i] as number) - (lower[i] as number));
      }
    }
    return sigma;
  }

  /**
   * Without argument: recommended initial trust region radius, computed once from
   * the bounds and kept until the bounds change. With the initial point: computed
   * again (the point is not used, as in Java), and stored.
   *
   * It is about one tenth of the greatest expected change to a variable, which we
   * take as the difference upperBound - lowerBound, with a minimum value of half
   * the smallest difference upperBound - lowerBound (excluding nearly-equal bounds).
   */
  getInitialTrustRegionRadius(initial?: number[]): number {
    if (initial === undefined) {
      if (this.initialTrustRegionRadius === null) {
        // Java calls getInitialPoint() here and passes it on; it has no other effect.
        this.getInitialTrustRegionRadius(this.getInitialPoint());
      }
      return this.initialTrustRegionRadius as number;
    }

    const lower = this.lowerBounds as number[];
    const upper = this.upperBounds as number[];
    let maxExpectedChange = 0.0;
    let minRadius = 1.0e-6;
    for (let i = 0; i < this.nrDimensions; ++i) {
      const boundDifference = (upper[i] as number) - (lower[i] as number);
      if (boundDifference > 1.0e-7 && 0.5 * boundDifference < minRadius) {
        minRadius = 0.5 * boundDifference;
      }
      if (boundDifference > maxExpectedChange) {
        maxExpectedChange = boundDifference;
      }
    }
    if (minRadius > 0.1 * maxExpectedChange) {
      this.initialTrustRegionRadius = minRadius;
    } else {
      this.initialTrustRegionRadius = 0.1 * maxExpectedChange;
    }
    return this.initialTrustRegionRadius;
  }

  getStoppingTrustRegionRadius(): number {
    return 1.0e-8 * this.getInitialTrustRegionRadius();
  }

  /**
   * From the bounds and the initial value, generate suggested side lengths in each
   * direction for a simplex.
   */
  getSimplexStepSize(): number[] {
    const stepSize = new Array<number>(this.nrDimensions).fill(0);
    const initial = this.getInitialPoint();
    const lower = this.lowerBounds as number[];
    const upper = this.upperBounds as number[];

    for (let i = 0; i < this.nrDimensions; ++i) {
      // For each dimension, the step size will be part-way to the more distant bound.
      let step = (upper[i] as number) - (initial[i] as number);
      if (step < (initial[i] as number) - (lower[i] as number)) {
        // Step size is negative, toward lower bound.
        step = (lower[i] as number) - (initial[i] as number);
      }
      step = 0.25 * step;
      if (step === 0.0) {
        step = 0.1 * (initial[i] as number);
      }
      stepSize[i] = step;
    }
    return stepSize;
  }

  getInstrument(): Instrument | null {
    return this.calculator.getInstrument();
  }

  getLowerBounds(): number[] | null {
    return this.lowerBounds;
  }

  setLowerBounds(aLowerBounds: number[]): void {
    if (aLowerBounds.length !== this.nrDimensions) {
      throw new DimensionMismatchException(aLowerBounds.length, this.nrDimensions);
    }
    this.lowerBounds = [...aLowerBounds];
    this.validateBounds();
    // Reset initialTrustRadius
    this.initialTrustRegionRadius = null;
  }

  getUpperBounds(): number[] | null {
    return this.upperBounds;
  }

  setUpperBounds(aUpperBounds: number[]): void {
    if (aUpperBounds.length !== this.nrDimensions) {
      throw new DimensionMismatchException(aUpperBounds.length, this.nrDimensions);
    }
    this.upperBounds = [...aUpperBounds];
    this.validateBounds();
    // Reset initialTrustRadius
    this.initialTrustRegionRadius = null;
  }

  /**
   * Support the input bounds being reversed (lower bound > upper bound) or equal.
   * Rebuilds the bounds arrays.
   */
  protected validateBounds(): void {
    const lower = this.lowerBounds;
    const upper = this.upperBounds;
    if (lower !== null && upper !== null) {
      for (let i = 0; i < this.nrDimensions; i++) {
        const lb = lower[i] as number;
        const ub = upper[i] as number;
        if (lb > ub) {
          lower[i] = ub;
          upper[i] = lb;
        } else if (lb === ub) {
          // Subtract a small amount from the lower bound so that the optimizer sees
          // the range as non-zero.
          lower[i] = lb - 1.0e-7;
        }
      }
      this.constraints.setLowerBounds(lower);
      this.constraints.setUpperBounds(upper);
    } else if (lower !== null) {
      this.constraints.setLowerBounds(lower);
    } else if (upper !== null) {
      this.constraints.setUpperBounds(upper);
    }
  }

  getNrDimensions(): number {
    return this.nrDimensions;
  }

  /** The number of Fingerings that have a positive optimization weight. */
  getNrNotes(): number {
    let weightedNotes = 0;
    for (const fingering of this.fingeringTargets) {
      if (fingering.getOptimizationWeight() > 0) {
        weightedNotes++;
      }
    }
    return weightedNotes;
  }

  getOptimizerType(): OptimizerType {
    return this.optimizerType;
  }

  setOptimizerType(aOptimizerType: OptimizerType): void {
    this.optimizerType = aOptimizerType;
  }

  getMaxEvaluations(): number {
    return this.maxEvaluations;
  }

  setMaxEvaluations(aMaxEvaluations: number): void {
    this.maxEvaluations = aMaxEvaluations;
  }

  getNumberOfEvaluations(): number {
    return this.evaluationsDone;
  }

  getNumberOfTunings(): number {
    return this.tuningsDone;
  }

  getConstraints(): Constraints {
    return this.constraints;
  }

  /** Creates the Constraints unique to a given ObjectiveFunction (Java: setConstraints()). */
  protected abstract setDefaultConstraints(): void;
}
