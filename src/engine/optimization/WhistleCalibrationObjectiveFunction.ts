/**
 * Optimization objective function to vary whistle calibration parameters,
 * window height and beta.
 *
 * Copyright (C) 2019, Edward Kort, Antoine Lefebvre, Burton Patkau.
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
 *
 * @author Burton
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/WhistleCalibrationObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { Fipple } from '../geometry/Fipple.ts';
import type { Instrument } from '../geometry/Instrument.ts';
import type { Mouthpiece } from '../geometry/Mouthpiece.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { Constraint } from './Constraint.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class WhistleCalibrationObjectiveFunction extends BaseObjectiveFunction {
  static readonly CONSTR_CAT = 'Mouthpiece calibration';
  static readonly DISPLAY_NAME = 'Whistle calibrator';
  static readonly NAME = 'WhistleCalibrationObjectiveFunction';

  constructor(aCalculator: InstrumentCalculator, tuning: Tuning, aEvaluator: EvaluatorInterface) {
    super(aCalculator, tuning, aEvaluator);
    this.nrDimensions = 2;
    this.setDefaultConstraints();
  }

  private instrument(): Instrument {
    const instrument = this.calculator.getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    return instrument;
  }

  private mouthpiece(): Mouthpiece {
    const mouthpiece = this.instrument().getMouthpiece();
    if (mouthpiece === null) {
      // Java: NullPointerException.
      throw new Error('The instrument has no mouthpiece');
    }
    return mouthpiece;
  }

  private fipple(): Fipple {
    const fipple = this.mouthpiece().getFipple();
    if (fipple === null) {
      // Java: NullPointerException.
      throw new Error('The mouthpiece has no fipple');
    }
    return fipple;
  }

  protected setDefaultConstraints(): void {
    this.constraints.addConstraint(
      new Constraint(WhistleCalibrationObjectiveFunction.CONSTR_CAT, 'Window height', 'DIMENSIONAL'),
    );
    this.constraints.addConstraint(
      new Constraint(WhistleCalibrationObjectiveFunction.CONSTR_CAT, 'Beta', 'DIMENSIONLESS'),
    );
    this.constraints.setNumberOfHoles(this.instrument().getHole().length);
    this.constraints.setObjectiveDisplayName(WhistleCalibrationObjectiveFunction.DISPLAY_NAME);
    this.constraints.setObjectiveFunctionName(WhistleCalibrationObjectiveFunction.NAME);
    this.constraints.setConstraintsName('Default');
  }

  getGeometryPoint(): number[] {
    // Java auto-unboxes both values: a missing one is a NullPointerException.
    const windowHeight = this.fipple().getWindowHeight();
    const beta = this.mouthpiece().getBeta();
    if (windowHeight === null || beta === null) {
      throw new Error('The mouthpiece has no window height or no beta');
    }
    return [windowHeight, beta];
  }

  setGeometryPoint(point: number[]): void {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    this.fipple().setWindowHeight(point[0] as number);
    this.mouthpiece().setBeta(point[1] as number);
    this.instrument().updateComponents();
  }
}
