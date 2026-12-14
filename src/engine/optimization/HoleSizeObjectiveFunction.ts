/**
 * Optimization objective function for hole diameters.
 *
 * @author Edward Kort, Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/HoleSizeObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { Instrument } from '../geometry/Instrument.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { Constraint, type ConstraintType } from './Constraint.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class HoleSizeObjectiveFunction extends BaseObjectiveFunction {
  static readonly CONSTR_CAT = 'Hole size';
  static readonly CONSTR_TYPE: ConstraintType = 'DIMENSIONAL';
  static readonly DISPLAY_NAME = 'Hole size only';
  static readonly NAME = 'HoleSizeObjectiveFunction';

  constructor(aCalculator: InstrumentCalculator, tuning: Tuning, aEvaluator: EvaluatorInterface) {
    super(aCalculator, tuning, aEvaluator);
    this.nrDimensions = this.instrument().getHole().length;
    this.optimizerType = 'BOBYQAOptimizer'; // MultivariateOptimizer
    if (this.nrDimensions === 1) {
      // BOBYQA doesn't support single dimension.
      this.optimizerType = 'CMAESOptimizer';
    }
    this.maxEvaluations = 20000 + (this.getNrDimensions() - 1) * 5000;
    this.setDefaultConstraints();
  }

  private instrument(): Instrument {
    const instrument = this.calculator.getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    return instrument;
  }

  getGeometryPoint(): number[] {
    const sortedHoles = Instrument.sortList(this.instrument().getHole());

    const geometry = new Array<number>(this.nrDimensions).fill(0);
    for (let i = 0; i < this.nrDimensions; ++i) {
      geometry[i] = sortedHoles[i]!.getDiameter();
    }
    return geometry;
  }

  setGeometryPoint(point: number[]): void {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    const sortedHoles = Instrument.sortList(this.instrument().getHole());

    for (let i = 0; i < this.nrDimensions; ++i) {
      sortedHoles[i]!.setDiameter(point[i] as number);
    }

    this.instrument().updateComponents();
  }

  protected setDefaultConstraints(): void {
    const sortedHoles = Instrument.sortList(this.instrument().getHole());

    for (let i = this.nrDimensions, idx = 0; i > 0; i--, idx++) {
      // Java string concatenation: a null name would print "null"; holes are never null here.
      const name = `${Constraint.getHoleName(sortedHoles[idx]!, i, 1, this.nrDimensions)} diameter`;
      const constraint = new Constraint(
        HoleSizeObjectiveFunction.CONSTR_CAT,
        name,
        HoleSizeObjectiveFunction.CONSTR_TYPE,
      );
      this.constraints.addConstraint(constraint);
    }

    this.constraints.setNumberOfHoles(this.instrument().getHole().length);
    this.constraints.setObjectiveDisplayName(HoleSizeObjectiveFunction.DISPLAY_NAME);
    this.constraints.setObjectiveFunctionName(HoleSizeObjectiveFunction.NAME);
    this.constraints.setConstraintsName('Default');
  }
}
