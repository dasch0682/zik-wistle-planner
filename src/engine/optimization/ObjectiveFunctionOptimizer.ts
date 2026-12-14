/**
 * Class to manage the optimization of an objective function
 * using the Apache Commons Math optimizers.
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
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/ObjectiveFunctionOptimizer.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Ported: the BOBYQA branch (one or two stages, runBobyqa) and the Brent branch
// (runBrent). The statistics (initial and final norm, residual error ratio) are kept in
// static fields, as in Java.
// Not ported (decision A5, recommended: postpone): CMA-ES, DIRECT (+ BOBYQA), Simplex,
// Powell, multistart (optimizeMultiStart, doSingleStart, sortPairs), cancellation and
// BoreProfileOptimizationException. Asking for one of them throws an Error before any
// evaluation (Java would run it).
// No console output: the progress messages of the Java are not reproduced. The last
// exception swallowed by optimizeObjectiveFunction is kept in getLastException().
// Java catches every Exception, prints it and returns false; this port does the same.

import { BOBYQAOptimizer, PointValuePair, SimpleBounds } from '../math/BOBYQAOptimizer.ts';
import { BrentOptimizer, SearchInterval, UnivariatePointValuePair } from '../math/BrentOptimizer.ts';
import { TooManyEvaluationsException } from '../math/BrentSolver.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { BaseObjectiveFunction, OptimizerType } from './BaseObjectiveFunction.ts';

/** commons-math3 ZeroException: the number of variables is zero. */
export class ZeroException extends Error {
  constructor() {
    super('zero not allowed here');
    this.name = 'ZeroException';
  }
}

/** Thrown when an optimizer that is not ported is requested. */
export class UnsupportedOptimizerException extends Error {
  constructor(optimizerType: string) {
    super(`optimizer ${optimizerType} is not ported (only BOBYQAOptimizer and BrentOptimizer)`);
    this.name = 'UnsupportedOptimizerException';
  }
}

export class ObjectiveFunctionOptimizer {
  // Statistics saved from the most recent call to optimizeObjectiveFunction.
  protected static initialNorm = 0; // Initial value of objective function.
  protected static finalNorm = 0; // Final value of objective function.
  private static lastException: unknown = null;

  /**
   * Use a specified optimizer type to optimize a specified objective function.
   * @param objective objective function to optimize
   * @param optimizerType type of optimizer to use
   * @return false if the optimizer failed (other than by too many evaluations).
   */
  static optimizeObjectiveFunction(objective: BaseObjectiveFunction, optimizerType: OptimizerType): boolean {
    if (objective.getNrDimensions() === 0) {
      throw new ZeroException();
    }
    if (optimizerType !== 'BrentOptimizer' && optimizerType !== 'BOBYQAOptimizer') {
      throw new UnsupportedOptimizerException(optimizerType);
    }

    const startPoint = objective.getInitialPoint();
    let errorVector = objective.getErrorVector(startPoint);
    ObjectiveFunctionOptimizer.initialNorm = objective.calcNorm(errorVector);
    ObjectiveFunctionOptimizer.finalNorm = ObjectiveFunctionOptimizer.initialNorm;
    ObjectiveFunctionOptimizer.lastException = null;

    try {
      if (optimizerType === 'BrentOptimizer') {
        // Univariate optimization.
        const outcome = ObjectiveFunctionOptimizer.runBrentOnStart(objective, startPoint);
        objective.setGeometryPoint([outcome.getPoint()]);
      } else {
        // Multivariate BOBYQA optimization, with bounds.
        const outcome = ObjectiveFunctionOptimizer.runBobyqaOnStart(objective, startPoint);
        objective.setGeometryPoint(outcome.getPoint());
      }
    } catch (e) {
      if (e instanceof TooManyEvaluationsException) {
        // The last point evaluated stays in place in the instrument.
        ObjectiveFunctionOptimizer.lastException = e;
      } else {
        ObjectiveFunctionOptimizer.lastException = e;
        return false;
      }
    }

    errorVector = objective.getErrorVector(objective.getInitialPoint());
    ObjectiveFunctionOptimizer.finalNorm = objective.calcNorm(errorVector);
    return true;
  }

  /** The exception caught by the last optimizeObjectiveFunction call, or null. */
  static getLastException(): unknown {
    return ObjectiveFunctionOptimizer.lastException;
  }

  static getInitialNorm(): number {
    return ObjectiveFunctionOptimizer.initialNorm;
  }

  static getFinalNorm(): number {
    return ObjectiveFunctionOptimizer.finalNorm;
  }

  static getResidualErrorRatio(): number {
    return ObjectiveFunctionOptimizer.finalNorm / ObjectiveFunctionOptimizer.initialNorm;
  }

  /** runBrent(BrentOptimizer, objective, startPoint). */
  static runBrent(
    optimizer: BrentOptimizer,
    objective: BaseObjectiveFunction,
    startPoint: number[],
  ): UnivariatePointValuePair {
    return optimizer.optimize(
      'MINIMIZE',
      { value: (x: number) => objective.value(x) },
      objective.getMaxEvaluations(),
      new SearchInterval(
        (objective.getLowerBounds() as number[])[0] as number,
        (objective.getUpperBounds() as number[])[0] as number,
        startPoint[0] as number,
      ),
    );
  }

  /** runBrent(objective, startPoint). */
  private static runBrentOnStart(objective: BaseObjectiveFunction, startPoint: number[]): UnivariatePointValuePair {
    const optimizer = new BrentOptimizer(1.0e-6, 1.0e-14);
    return ObjectiveFunctionOptimizer.runBrent(optimizer, objective, startPoint);
  }

  /** runBobyqa(BOBYQAOptimizer, objective, startPoint, maxEvaluations), one or two stages. */
  static runBobyqa(
    optimizer: BOBYQAOptimizer,
    objective: BaseObjectiveFunction,
    startPoint: number[],
    maxEvaluations: number,
  ): PointValuePair {
    let thisStartPoint = startPoint;
    let outcome: PointValuePair;
    const originalEvaluator = objective.getEvaluator();
    if (objective.isRunTwoStageOptimization()) {
      // isRunTwoStageOptimization() guarantees a first-stage evaluator.
      objective.setEvaluator(objective.getFirstStageEvaluator() as EvaluatorInterface);
      outcome = optimizer.optimize(
        'MINIMIZE',
        { value: (point: number[]) => objective.value(point) },
        maxEvaluations,
        startPoint,
        new SimpleBounds(objective.getLowerBounds() as number[], objective.getUpperBounds() as number[]),
      );
      objective.setGeometryPoint(outcome.getPoint());
      thisStartPoint = objective.getInitialPoint();
    }

    objective.setEvaluator(originalEvaluator);
    // The second stage has the evaluations left by the first one.
    outcome = optimizer.optimize(
      'MINIMIZE',
      { value: (point: number[]) => objective.value(point) },
      maxEvaluations - optimizer.getEvaluations(),
      thisStartPoint,
      new SimpleBounds(objective.getLowerBounds() as number[], objective.getUpperBounds() as number[]),
    );
    return outcome;
  }

  /** runBobyqa(objective, startPoint). */
  private static runBobyqaOnStart(objective: BaseObjectiveFunction, startPoint: number[]): PointValuePair {
    const trustRegion = objective.getInitialTrustRegionRadius(startPoint);
    const stoppingTrustRegion = objective.getStoppingTrustRegionRadius();
    const optimizer = new BOBYQAOptimizer(objective.getNrInterpolations(), trustRegion, stoppingTrustRegion);
    return ObjectiveFunctionOptimizer.runBobyqa(optimizer, objective, startPoint, objective.getMaxEvaluations());
  }
}
