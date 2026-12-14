/**
 * Optimization objective function for the height of
 * a fipple flute's window or a transverse flute's embouchure hole.
 *
 * @author Burton
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/WindowHeightObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: the embouchure hole (transverse flute) branches; only the fipple exists in
// this port. Without a fipple, getGeometryPoint gives 0.0 and setGeometryPoint changes
// nothing, as in Java when neither mouthpiece part exists.

import type { Instrument } from '../geometry/Instrument.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { Constraint, type ConstraintType } from './Constraint.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class WindowHeightObjectiveFunction extends BaseObjectiveFunction {
  static readonly CONSTR_CAT = 'Mouthpiece window';
  static readonly CONSTR_TYPE: ConstraintType = 'DIMENSIONAL';
  static readonly DISPLAY_NAME = 'Window Height calibrator';
  static readonly NAME = 'WindowHeightObjectiveFunction';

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

  protected setDefaultConstraints(): void {
    this.constraints.addConstraint(
      new Constraint(
        WindowHeightObjectiveFunction.CONSTR_CAT,
        'Window height',
        WindowHeightObjectiveFunction.CONSTR_TYPE,
      ),
    );
    this.constraints.setNumberOfHoles(this.instrument().getHole().length);
    this.constraints.setObjectiveDisplayName(WindowHeightObjectiveFunction.DISPLAY_NAME);
    this.constraints.setObjectiveFunctionName(WindowHeightObjectiveFunction.NAME);
    this.constraints.setConstraintsName('Default');
  }

  getGeometryPoint(): number[] {
    const geometry = [0.0];
    const fipple = this.instrument().getMouthpiece()?.getFipple() ?? null;
    if (fipple !== null) {
      // Java auto-unboxes: a missing window height is a NullPointerException.
      const height = fipple.getWindowHeight();
      if (height === null) {
        throw new Error('The fipple has no window height');
      }
      geometry[0] = height;
    }
    return geometry;
  }

  setGeometryPoint(point: number[]): void {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    const fipple = this.instrument().getMouthpiece()?.getFipple() ?? null;
    if (fipple !== null) {
      fipple.setWindowHeight(point[0] as number);
    }
    this.instrument().updateComponents();
  }
}
