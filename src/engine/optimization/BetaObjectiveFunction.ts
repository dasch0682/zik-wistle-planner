/**
 * Optimization objective function for optimization of an instrument's beta
 * factor.
 *
 * @author Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/BetaObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { Instrument } from '../geometry/Instrument.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { Constraint, type ConstraintType } from './Constraint.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class BetaObjectiveFunction extends BaseObjectiveFunction {
  static readonly CONSTR_CAT = 'Mouthpiece beta';
  static readonly CONSTR_TYPE: ConstraintType = 'DIMENSIONLESS';
  static readonly DISPLAY_NAME = 'Beta calibrator';
  static readonly NAME = 'BetaObjectiveFunction';

  constructor(aCalculator: InstrumentCalculator, tuning: Tuning, aEvaluator: EvaluatorInterface) {
    super(aCalculator, tuning, aEvaluator);
    this.nrDimensions = 1;
    this.optimizerType = 'BrentOptimizer'; // UnivariateOptimizer
    this.setDefaultConstraints();
  }

  private instrument(): Instrument {
    const instrument = this.calculator.getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    return instrument;
  }

  private mouthpiece() {
    const mouthpiece = this.instrument().getMouthpiece();
    if (mouthpiece === null) {
      // Java: NullPointerException.
      throw new Error('The instrument has no mouthpiece');
    }
    return mouthpiece;
  }

  protected setDefaultConstraints(): void {
    this.constraints.addConstraint(
      new Constraint(BetaObjectiveFunction.CONSTR_CAT, 'Beta', BetaObjectiveFunction.CONSTR_TYPE),
    );
    this.constraints.setNumberOfHoles(this.instrument().getHole().length);
    this.constraints.setObjectiveDisplayName(BetaObjectiveFunction.DISPLAY_NAME);
    this.constraints.setObjectiveFunctionName(BetaObjectiveFunction.NAME);
    this.constraints.setConstraintsName('Default');
  }

  getGeometryPoint(): number[] {
    const beta = this.mouthpiece().getBeta();
    if (beta === null) {
      // Java auto-unboxes: a missing beta is a NullPointerException.
      throw new Error('The mouthpiece has no beta');
    }
    return [beta];
  }

  setGeometryPoint(point: number[]): void {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    this.mouthpiece().setBeta(point[0] as number);
    this.instrument().updateComponents();
  }
}
