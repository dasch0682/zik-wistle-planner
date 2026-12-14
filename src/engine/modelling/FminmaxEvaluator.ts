/**
 * Evaluate an instrument based on deviation between measured and predicted frequencies,
 * either min and max frequencies or nominal playing frequency.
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
 * Evaluates a calculator based on deviation from measured frequencies,
 * expressed in cents. Uses measured min and max frequencies if they are
 * available. For notes without min and max frequency, the nominal frequency
 * must be the actual measured playing frequency, not the target frequency.
 * 
 * @author kort
 * 
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/FminmaxEvaluator.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import type { EvaluatorInterface } from './EvaluatorInterface.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';
import type { InstrumentTuner } from './InstrumentTuner.ts';
import { SimpleInstrumentTuner } from './SimpleInstrumentTuner.ts';

/**
 * Evaluates a calculator based on deviation from measured frequencies,
 * expressed in cents.
 *
 * @author kort
 */
export class FminmaxEvaluator implements EvaluatorInterface {
  protected calculator: InstrumentCalculator;
  // Assigned by setTuner, called from the constructor.
  protected tuner!: InstrumentTuner;
  // Weighting factors to apply to each class of frequencies.
  // Use playing frequency only if actual min and max are not available.
  protected static FMAX_WEIGHT = 4.0;
  protected static FMIN_WEIGHT = 1.0;
  protected static FPLAYING_WEIGHT = 1.0;

  constructor(aCalculator: InstrumentCalculator, aTuner: InstrumentTuner = new SimpleInstrumentTuner()) {
    this.calculator = aCalculator;
    this.setTuner(aTuner);
  }

  /**
   * Return an array of weighted cent differences between predicted and actual
   * frequencies. Length = fingeringActualData.length.
   */
  calculateErrorVector(fingeringActualData: Fingering[]): number[] {
    // Java double[]: zero-filled.
    const errorValues = new Array<number>(fingeringActualData.length).fill(0);

    const targetTuning = new Tuning();
    targetTuning.setFingering(fingeringActualData);
    this.tuner.setTuning(targetTuning);

    // Deliberate deviation from Java (decision A1, docs/questions.md, 2026-12-14).
    // Java writes errorValues[index++] and only advances index for fingerings with
    // a note, so after a fingering without one the errors are shifted towards the
    // start and BaseObjectiveFunction applies the weight of fingering i to error i.
    // Here each deviation stays at the index of its fingering; a fingering without
    // a target keeps 0.
    let i = 0;
    for (const actual of fingeringActualData) {
      const note = actual.getNote();
      if (note !== null) {
        let centDeviation = 1200.0;
        try {
          const predicted = this.tuner.predictedNote(actual);
          // Java unboxes a null Double (NullPointerException, caught below), so a
          // deviation computed before the failing step is kept.
          if (note.getFrequencyMax() !== null) {
            const predMax = predicted.getFrequencyMax();
            if (predMax === null) throw new Error('no predicted fmax');
            centDeviation = FminmaxEvaluator.FMAX_WEIGHT * Note.cents(note.getFrequencyMax()!, predMax);
            if (note.getFrequencyMin() !== null) {
              const predMin = predicted.getFrequencyMin();
              if (predMin === null) throw new Error('no predicted fmin');
              const centDeviationMin = FminmaxEvaluator.FMIN_WEIGHT * Note.cents(note.getFrequencyMin()!, predMin);
              centDeviation = Math.sqrt(centDeviation * centDeviation + centDeviationMin * centDeviationMin);
            }
          } else if (note.getFrequencyMin() !== null) {
            const predMin = predicted.getFrequencyMin();
            if (predMin === null) throw new Error('no predicted fmin');
            centDeviation = FminmaxEvaluator.FMIN_WEIGHT * Note.cents(note.getFrequencyMin()!, predMin);
          } else if (note.getFrequency() !== null) {
            const predF = predicted.getFrequency();
            if (predF === null) throw new Error('no predicted frequency');
            centDeviation = FminmaxEvaluator.FPLAYING_WEIGHT * Note.cents(note.getFrequency()!, predF);
          } else {
            // No target available for this fingering.
            // Don't include it in optimization.
            centDeviation = 0.0;
          }
        } catch {
          // Keep the current centDeviation.
        }
        errorValues[i] = centDeviation;
      }
      i++;
    }

    return errorValues;
  }

  protected setTuner(aTuner: InstrumentTuner): void {
    this.tuner = aTuner;
    this.tuner.setCalculator(this.calculator);
    this.tuner.setInstrument(this.calculator.getInstrument()!);
    this.tuner.setParams(this.calculator.getPhysicalParameters()!);
  }
}
