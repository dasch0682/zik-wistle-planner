/**
 * Instrument tuner to predict nominal frequency using a linear air velocity model.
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
 * @author Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/LinearVInstrumentTuner.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: the constructor taking the two fractions (only used by the other
// constructors in the Java code).

import { Complex } from '../math/Complex.ts';
import { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import type { Tuning } from '../note/Tuning.ts';
import type { PhysicalParameters } from '../util/PhysicalParameters.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';
import { InstrumentTuner } from './InstrumentTuner.ts';
import { NoPlayingRange, PlayingRange } from './PlayingRange.ts';

// Standard ranges for BottomFraction and TopFraction, for blowing levels
// outside 0 .. 10.
const BottomLo = 0.2;
const BottomHi = 0.05;
const TopLo = 0.99;
const TopHi = 0.3;
// Fractions for blowing levels 0 .. 10.
const BottomFractions = [0.35, 0.35, 0.3, 0.3, 0.25, 0.25, 0.2, 0.15, 0.1, 0.1, 0.05];
const TopFractions = [0.8, 0.85, 0.9, 0.95, 0.9, 0.95, 0.95, 0.95, 0.95, 0.99, 0.99];

function rethrowUnlessNoPlayingRange(e: unknown): void {
  if (!(e instanceof NoPlayingRange)) {
    throw e;
  }
}

/**
 * InstrumentTuner for calculators that predict minimum and maximum frequencies
 * of a playing range. Predicts nominal frequency from a nominal playing pattern
 * of an instrument (how the player would expect to play each note): a linear
 * change in blowing velocity from just below fmax for the lowest note, to
 * somewhat above fmin for the highest note.
 */
export class LinearVInstrumentTuner extends InstrumentTuner {
  // Target velocity of the lowest (highest) note is less than velocity at fmax by
  // BottomFraction (TopFraction) of the velocity difference between fmax and fmin.
  protected BottomFraction: number;
  protected TopFraction: number;

  protected fLow = 100.0; // Lowest frequency in target range.
  protected fHigh = 100.0; // Highest frequency in target range.
  // Nominal velocity: Vnom = slope * f + intercept.
  protected slope = 0.0;
  protected intercept = 0.0;

  /** @param blowingLevel - integer, 0 .. 10. */
  constructor(blowingLevel = 5) {
    super();
    this.BottomFraction = LinearVInstrumentTuner.calcBottomFraction(blowingLevel);
    this.TopFraction = LinearVInstrumentTuner.calcTopFraction(blowingLevel);
  }

  protected static calcBottomFraction(blowingLevel: number): number {
    if (blowingLevel < 0) {
      return BottomLo;
    }
    if (blowingLevel > 10) {
      return BottomHi;
    }
    return BottomFractions[blowingLevel]!;
  }

  protected static calcTopFraction(blowingLevel: number): number {
    if (blowingLevel < 0) {
      return TopLo;
    }
    if (blowingLevel > 10) {
      return TopHi;
    }
    return TopFractions[blowingLevel]!;
  }

  /**
   * Estimate the average velocity of air leaving the windway, in m/s.
   * @param f - actual playing frequency, in Hz.
   * @param windowLength - length of window, in meters.
   * @param z - total impedance of whistle.
   */
  static velocity(f: number, windowLength: number, z: Complex): number {
    let strouhal = 0.26 - (0.037 * z.getImaginary()) / z.getReal();
    // Within a playing range, z.imag should be negative, so strouhal > 0.26, and
    // generally strouhal < 0.5. Clamp the value if we go too far outside.
    if (strouhal < 0.13) {
      strouhal = 0.13;
    } else if (strouhal > 0.75) {
      strouhal = 0.75;
    }
    return (f * windowLength) / strouhal;
  }

  /** Expected ratio Im(z)/Re(z) for a given air velocity (m/s) at frequency f. */
  static zRatio(f: number, windowLength: number, velocity: number): number {
    return (0.26 - (f * windowLength) / velocity) / 0.037;
  }

  /**
   * Set interpolation parameters to interpolate velocity for a specified set of
   * fingering targets. Following this call, use getNominalV().
   */
  setFingering(fingeringTargets: Fingering[]): void {
    const calculator = this.calculator!;
    // Target frequencies for lowest and highest note, then the nominal frequency
    // for these notes, used in linear interpolation of velocity.
    this.fLow = 100000.0;
    this.fHigh = 0.0;
    // Target velocity for lowest and highest notes.
    let vLow = 0.0;
    let vHigh = 0.0;
    const windowLength = calculator.getInstrument()!.getMouthpiece()!.getAirstreamLength();

    // Find lowest and highest target notes.
    const noteLow = new Fingering();
    noteLow.setNote(new Note());
    const noteHigh = new Fingering();
    noteHigh.setNote(new Note());
    for (const target of fingeringTargets) {
      const note = target.getNote();
      if (note !== null && target.getOptimizationWeight() > 0) {
        // If we don't have a nominal frequency, look for fmax.
        const f = note.getFrequency() ?? note.getFrequencyMax();
        if (f !== null) {
          if (f < this.fLow) {
            this.fLow = f;
            noteLow.setOpenHole(target.getOpenHole());
            noteLow.setOpenEnd(target.getOpenEnd());
          }
          if (f > this.fHigh) {
            this.fHigh = f;
            noteHigh.setOpenHole(target.getOpenHole());
            noteHigh.setOpenEnd(target.getOpenEnd());
          }
        }
      }
    }

    noteLow.getNote()!.setFrequency(this.fLow);
    noteHigh.getNote()!.setFrequency(this.fHigh);

    // Locate playing ranges at fLow and fHigh, and calculate nominal velocity at
    // these frequencies, to establish (fLow, vLow) and (fHigh, vHigh).
    let fmax: number;
    let fmin: number;
    const range = new PlayingRange(calculator, noteLow);
    try {
      fmax = range.findXZero(this.fLow);
      fmin = range.findFmin(fmax);
      // Interpolate a velocity within this playing range.
      const vMax = LinearVInstrumentTuner.velocity(fmax, windowLength, calculator.calcZ(fmax, noteLow));
      const vMin = LinearVInstrumentTuner.velocity(fmin, windowLength, calculator.calcZ(fmin, noteLow));
      vLow = vMax - this.BottomFraction * (vMax - vMin);
    } catch (e) {
      rethrowUnlessNoPlayingRange(e);
      fmax = fmin = this.fLow;
      // Use predicted velocity for fLow set to fmax, at which Im(Z)=0.
      vLow = LinearVInstrumentTuner.velocity(this.fLow, windowLength, Complex.ONE);
    }
    // For velocity interpolation, use fmax as the nominal low frequency.
    this.fLow = fmax;

    range.setFingering(noteHigh);
    try {
      fmax = range.findXZero(this.fHigh);
      fmin = range.findFmin(fmax);
      const vMax = LinearVInstrumentTuner.velocity(fmax, windowLength, calculator.calcZ(fmax, noteHigh));
      const vMin = LinearVInstrumentTuner.velocity(fmin, windowLength, calculator.calcZ(fmin, noteHigh));
      vHigh = vMax - this.TopFraction * (vMax - vMin);
    } catch (e) {
      rethrowUnlessNoPlayingRange(e);
      fmax = fmin = this.fHigh;
      // Use predicted velocity at fHigh set to fmax, at which Im(Z)=0.
      vHigh = LinearVInstrumentTuner.velocity(this.fHigh, windowLength, Complex.ONE);
    }
    // For velocity interpolation, use fmin as the nominal high frequency.
    this.fHigh = fmin;

    this.slope = (vHigh - vLow) / (this.fHigh - this.fLow);
    this.intercept = vLow - this.slope * this.fLow;
  }

  /** Following a call to setFingering(), return interpolated velocity. */
  getNominalV(f: number): number {
    return this.slope * f + this.intercept;
  }

  // As in Java, setTuning, setCalculator and setParams recompute the velocity line;
  // setInstrument does not.
  override setTuning(aTuning: Tuning): void {
    super.setTuning(aTuning);
    if (aTuning !== null && this.calculator !== null) {
      this.setFingering(aTuning.getFingering());
    }
  }

  override setCalculator(aCalculator: InstrumentCalculator): void {
    super.setCalculator(aCalculator);
    if (this.tuning !== null && aCalculator !== null) {
      this.setFingering(this.tuning.getFingering());
    }
  }

  override setParams(aParams: PhysicalParameters): void {
    super.setParams(aParams);
    if (this.tuning !== null && this.calculator !== null) {
      this.setFingering(this.tuning.getFingering());
    }
  }

  override predictedFrequency(fingering: Fingering): number | null {
    const targetNote = fingering.getNote();
    const range = new PlayingRange(this.calculator!, fingering);
    try {
      const target = this.getFrequencyTarget(targetNote!);
      const windowLength = this.calculator!.getInstrument()!.getMouthpiece()!.getAirstreamLength();
      const zRatio = LinearVInstrumentTuner.zRatio(target, windowLength, this.getNominalV(target));
      return range.findZRatio(target, zRatio);
    } catch (e) {
      rethrowUnlessNoPlayingRange(e);
      return null;
    }
  }

  /** The predicted note also carries frequencyMax and frequencyMin. */
  override predictedNote(fingering: Fingering): Note {
    const targetNote = fingering.getNote()!;
    const predNote = new Note();
    predNote.setName(targetNote.getName());
    const target = this.getFrequencyTarget(targetNote);

    if (target === 0.0) {
      // No target frequency, so no prediction.
      return predNote;
    }

    // Predict playing range.
    const range = new PlayingRange(this.calculator!, fingering);
    try {
      const fmax = range.findXZero(target);
      predNote.setFrequencyMax(fmax);
      const fmin = range.findFmin(fmax);
      predNote.setFrequencyMin(fmin);
    } catch (e) {
      // Leave fmax and fmin unassigned.
      rethrowUnlessNoPlayingRange(e);
    }
    try {
      const windowLength = this.calculator!.getInstrument()!.getMouthpiece()!.getAirstreamLength();
      const velocity = this.getNominalV(target);
      const zRatio = LinearVInstrumentTuner.zRatio(target, windowLength, velocity);
      predNote.setFrequency(range.findZRatio(target, zRatio));
    } catch (e) {
      // Leave fnom unassigned.
      rethrowUnlessNoPlayingRange(e);
    }
    return predNote;
  }
}
