/**
 * Optimization objective function for bore length and hole positions:
 * 
 * Copyright (C) 2016, Edward Kort, Antoine Lefebvre, Burton Patkau.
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
// Optimization objective function for bore length and hole positions:
// - Position of end bore point.
// - For each hole, spacing below the hole to the next hole, or (for the last hole)
//   to end of bore.
// Assumes that total spacing is less than the bore length.
//
// @author Edward Kort, Burton Patkau
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/HolePositionObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { Instrument } from '../geometry/Instrument.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { BoreLengthAdjuster } from './BoreLengthAdjuster.ts';
import type { BoreLengthAdjustmentInterface, BoreLengthAdjustmentType } from './BoreLengthAdjustmentInterface.ts';
import { Constraint, type ConstraintType } from './Constraint.ts';

export class HolePositionObjectiveFunction extends BaseObjectiveFunction implements BoreLengthAdjustmentInterface {
  static readonly CONSTR_CAT = 'Hole position';
  static readonly CONSTR_TYPE: ConstraintType = 'DIMENSIONAL';

  protected boreLengthAdjuster: BoreLengthAdjuster;

  constructor(
    aCalculator: InstrumentCalculator,
    tuning: Tuning,
    aEvaluator: EvaluatorInterface,
    aLengthAdjustmentMode: BoreLengthAdjustmentType,
  ) {
    super(aCalculator, tuning, aEvaluator);
    this.boreLengthAdjuster = new BoreLengthAdjuster(this, aLengthAdjustmentMode);
    this.nrDimensions = 1 + this.instrument().getHole().length;
    this.optimizerType = 'BOBYQAOptimizer'; // MultivariateOptimizer
    if (this.nrDimensions === 1) {
      // BOBYQA doesn't support single dimension.
      this.optimizerType = 'CMAESOptimizer';
    }
    this.setDefaultConstraints();
  }

  private instrument(): Instrument {
    const instrument = this.calculator.getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    return instrument;
  }

  /** The position of the farthest bore point. */
  protected getEndOfBore(): number {
    const boreList = this.instrument().getBorePoint();
    let endPosition = boreList[0]!.getBorePosition();

    for (const borePoint of boreList) {
      if (borePoint.getBorePosition() > endPosition) {
        endPosition = borePoint.getBorePosition();
      }
    }
    return endPosition;
  }

  getGeometryPoint(): number[] {
    const sortedHoles = Instrument.sortList(this.instrument().getHole());

    const geometry = new Array<number>(this.nrDimensions).fill(0);

    // Geometry dimensions are distances between holes.
    // Final dimension is distance between last hole and end of bore.
    // Measure hole positions from bottom to top, starting with
    // the position of the farthest bore point.

    geometry[0] = this.getEndOfBore();
    let priorHolePosition = geometry[0];

    for (let i = sortedHoles.length - 1; i >= 0; --i) {
      const hole = sortedHoles[i]!;
      geometry[i + 1] = priorHolePosition - hole.getBorePosition();
      priorHolePosition = hole.getBorePosition();
    }
    return geometry;
  }

  setGeometryPoint(point: number[]): void {
    this.setBore(point);

    const sortedHoles = Instrument.sortList(this.instrument().getHole());

    // Geometry dimensions are distances between holes.
    // Final dimension is distance between last hole and end of bore.
    // Position the holes from bottom to top.
    let priorHolePosition = point[0] as number;

    for (let i = sortedHoles.length - 1; i >= 0; --i) {
      const hole = sortedHoles[i]!;
      hole.setBorePosition(priorHolePosition - (point[i + 1] as number));
      priorHolePosition = hole.getBorePosition();
    }

    this.instrument().updateComponents();
  }

  setBore(point: number[]): void {
    this.boreLengthAdjuster.setBore(point);
  }

  protected setDefaultConstraints(): void {
    const category = HolePositionObjectiveFunction.CONSTR_CAT;
    const type = HolePositionObjectiveFunction.CONSTR_TYPE;
    this.constraints.addConstraint(new Constraint(category, 'Bore length', type));

    const sortedHoles = Instrument.sortList(this.instrument().getHole());
    const lastIdx = sortedHoles.length;
    for (let i = lastIdx, idx = 0; i > 0; i--, idx++) {
      const name = Constraint.getHoleName(sortedHoles[idx]!, i, 1, lastIdx);
      let nextName: string | null = '';
      if (i === 1) {
        nextName = 'bore end';
      } else {
        nextName = Constraint.getHoleName(sortedHoles[idx + 1]!, i - 1, 1, lastIdx);
      }
      const constraintName = name + ' to ' + nextName + ' distance';

      this.constraints.addConstraint(new Constraint(category, constraintName, type));
    }

    this.constraints.setNumberOfHoles(this.instrument().getHole().length);
    this.constraints.setObjectiveDisplayName('Hole position optimizer');
    this.constraints.setObjectiveFunctionName('HolePositionObjectiveFunction');
    this.constraints.setConstraintsName('Default');
  }
}
