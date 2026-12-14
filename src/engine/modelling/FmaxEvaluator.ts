/**
 * Evaluate an instrument model based on deviation between measured and predicted maximum frequency.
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
/**
 * Class to evaluate how well a calculator predicts fmax for an instrument
 * based on deviation in cents.
 * 
 * @author Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/FmaxEvaluator.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import type { EvaluatorInterface } from './EvaluatorInterface.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';
import type { InstrumentTuner } from './InstrumentTuner.ts';
import { LinearVInstrumentTuner } from './LinearVInstrumentTuner.ts';

/**
 * Class to evaluate how well a calculator predicts fmax for an instrument
 * based on deviation in cents.
 *
 * @author Burton Patkau
 */
export class FmaxEvaluator implements EvaluatorInterface {
  protected calculator: InstrumentCalculator;
  // Assigned by setTuner, called from the constructor.
  protected tuner!: InstrumentTuner;

  constructor(aCalculator: InstrumentCalculator, aTuner: InstrumentTuner = new LinearVInstrumentTuner()) {
    this.calculator = aCalculator;
    this.setTuner(aTuner);
  }

  /**
   * Return an array of cent differences between predicted and actual fmax.
   * Length = fingeringActualData.length. 400 if no frequency can be predicted,
   * 0 if the fingering has no actual fmax.
   */
  calculateErrorVector(fingeringActualData: Fingering[]): number[] {
    const errorVector = new Array<number>(fingeringActualData.length).fill(0);

    const targetTuning = new Tuning();
    targetTuning.setFingering(fingeringActualData);
    this.tuner.setTuning(targetTuning);

    let i = 0;
    for (const actual of fingeringActualData) {
      let centDeviation = 400.0;
      const actualF = actual.getNote()?.getFrequencyMax() ?? null;
      if (actualF !== null) {
        try {
          const predicted = this.tuner.predictedNote(actual).getFrequencyMax();
          // In Java a null prediction throws on unboxing, and is caught.
          if (predicted !== null) {
            centDeviation = Note.cents(actualF, predicted);
          }
        } catch {
          // Keep 400.
        }
      } else {
        // No actual available for this fingering.
        // Don't include it in optimization.
        centDeviation = 0.0;
      }
      errorVector[i++] = centDeviation;
    }
    return errorVector;
  }

  protected setTuner(aTuner: InstrumentTuner): void {
    this.tuner = aTuner;
    this.tuner.setCalculator(this.calculator);
    this.tuner.setInstrument(this.calculator.getInstrument()!);
    this.tuner.setParams(this.calculator.getPhysicalParameters()!);
  }
}
