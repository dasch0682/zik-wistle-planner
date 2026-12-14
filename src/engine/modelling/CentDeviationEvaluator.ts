/**
 * Evaluate an instrument based on deviation between target and predicted playing frequency.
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
 * Evaluates a calculator based on deviation from target tuning frequencies,
 * expressed in cents.
 * 
 * @author kort
 * 
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/CentDeviationEvaluator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Modified 2026-12-14: error index kept per fingering (decision A1, see calculateErrorVector).
// License: GPL-3.0-or-later.

import type { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import type { EvaluatorInterface } from './EvaluatorInterface.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';
import type { InstrumentTuner } from './InstrumentTuner.ts';
import { SimpleInstrumentTuner } from './SimpleInstrumentTuner.ts';

/**
 * Evaluates a calculator based on deviation from target tuning frequencies,
 * expressed in cents.
 *
 * @author kort
 */
export class CentDeviationEvaluator implements EvaluatorInterface {
  protected calculator: InstrumentCalculator;
  // Assigned by setTuner, called from the constructor.
  protected tuner!: InstrumentTuner;

  constructor(aCalculator: InstrumentCalculator, aTuner: InstrumentTuner = new SimpleInstrumentTuner()) {
    this.calculator = aCalculator;
    this.setTuner(aTuner);
  }

  /**
   * Returns an array of cents deviation for each fingering target, 1200 if no
   * frequency can be predicted.
   */
  calculateErrorVector(fingeringTargets: Fingering[]): number[] {
    // Java double[]: zero-filled.
    const errorValues = new Array<number>(fingeringTargets.length).fill(0);

    const targetTuning = new Tuning();
    targetTuning.setFingering(fingeringTargets);
    this.tuner.setTuning(targetTuning);

    let index = 0;
    for (const target of fingeringTargets) {
      const frequency = target.getNote()?.getFrequency() ?? null;
      if (frequency !== null) {
        let centDeviation = 1200.0;
        try {
          const predicted = this.tuner.predictedFrequency(target);
          // In Java a null prediction throws on unboxing, and is caught.
          if (predicted !== null) {
            centDeviation = Note.cents(frequency, predicted);
          }
        } catch {
          // Keep 1200.
        }
        // Deliberate deviation from Java (decision A1, docs/questions.md, 2026-12-14).
        // Java writes errorValues[index++], advancing only for fingerings with a
        // target frequency: after a fingering without one, errors were shifted
        // towards the start, the last values stayed 0, and BaseObjectiveFunction
        // applied the weight of fingering i to error i. Here each deviation stays
        // at the index of its fingering; one without a target frequency keeps 0.
        errorValues[index] = centDeviation;
      }
      index++;
    }

    return errorValues;
  }

  protected setTuner(aTuner: InstrumentTuner): void {
    this.tuner = aTuner;
    // As in Java, the calculator must already have an instrument and parameters.
    this.tuner.setCalculator(this.calculator);
    this.tuner.setInstrument(this.calculator.getInstrument()!);
    this.tuner.setParams(this.calculator.getPhysicalParameters()!);
  }
}
