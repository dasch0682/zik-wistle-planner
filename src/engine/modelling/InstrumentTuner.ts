/**
 * Abstract class for generating and displaying instrument tuning tables.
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
 *
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/InstrumentTuner.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: showTuning and plotTuning (JIDE tables and plots); the XML overloads of
// setInstrument and setTuning (file loading); the four-argument constructor (every
// tuner of the Java code is built with a no-argument constructor, then the setters).

import type { Instrument } from '../geometry/Instrument.ts';
import { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import type { PhysicalParameters } from '../util/PhysicalParameters.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';

/** Base class of the instrument tuners, which predict the tuning of an instrument. */
export abstract class InstrumentTuner {
  // All null until set, as in Java.
  protected instrument: Instrument | null = null;
  protected tuning: Tuning | null = null;
  protected calculator: InstrumentCalculator | null = null;
  protected params: PhysicalParameters | null = null;

  /**
   * For a given target note, extract a frequency to use as a target frequency
   * (nominal, else maximum, else minimum). If no frequency available, return 0.
   */
  protected getFrequencyTarget(fromNote: Note): number {
    return fromNote.getFrequency() ?? fromNote.getFrequencyMax() ?? fromNote.getFrequencyMin() ?? 0.0;
  }

  /**
   * Predict the nominal playing frequency that the instrument will produce
   * for a given target note and fingering, or null if none is available.
   */
  abstract predictedFrequency(fingering: Fingering): number | null;

  /**
   * Predict the played note that the instrument will produce for a given target
   * note. predictedNote(fg).getFrequency() = predictedFrequency(fg). A derived
   * class may also supply frequencyMax and frequencyMin.
   * The fingering must have a note (NullPointerException in Java).
   */
  predictedNote(fingering: Fingering): Note {
    const predNote = new Note();
    predNote.setName(fingering.getNote()!.getName());
    const predicted = this.predictedFrequency(fingering);
    if (predicted !== null) {
      // Assign a predicted frequency only if one is available.
      predNote.setFrequency(predicted);
    }
    return predNote;
  }

  getInstrument(): Instrument | null {
    return this.instrument;
  }

  setInstrument(aInstrument: Instrument): void {
    this.instrument = aInstrument;
    if (this.calculator !== null) {
      this.calculator.setInstrument(this.instrument);
    }
  }

  getTuning(): Tuning | null {
    return this.tuning;
  }

  setTuning(aTuning: Tuning): void {
    this.tuning = aTuning;
  }

  getCalculator(): InstrumentCalculator | null {
    return this.calculator;
  }

  setCalculator(aCalculator: InstrumentCalculator): void {
    this.calculator = aCalculator;
    if (this.instrument !== null) {
      this.calculator.setInstrument(this.instrument);
    }
    if (this.params !== null) {
      this.calculator.setPhysicalParameters(this.params);
    }
  }

  setParams(aParams: PhysicalParameters): void {
    this.params = aParams;
    if (this.calculator !== null) {
      this.calculator.setPhysicalParameters(this.params);
    }
  }

  /**
   * Construct a predicted tuning for the instrument, with a predicted note for
   * each note in the target tuning. The optimization weights are not copied, and
   * the openHole lists are shared with the target tuning, as in Java.
   */
  getPredictedTuning(): Tuning {
    const tuning = this.tuning!;
    const predicted = new Tuning();
    predicted.setName(tuning.getName());
    predicted.setComment(tuning.getComment());
    predicted.setNumberOfHoles(tuning.getNumberOfHoles());

    const newNotes: Fingering[] = [];
    for (const fingering of tuning.getFingering()) {
      const predFingering = new Fingering();
      predFingering.setOpenHole(fingering.getOpenHole());
      predFingering.setOpenEnd(fingering.getOpenEnd());
      predFingering.setNote(this.predictedNote(fingering));
      newNotes.push(predFingering);
    }
    predicted.setFingering(newNotes);
    return predicted;
  }
}
