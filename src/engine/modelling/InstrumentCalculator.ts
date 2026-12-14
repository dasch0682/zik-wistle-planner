/**
 * Abstract class for calculating instrument playing characteristics.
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
// com/wwidesigner/modelling/InstrumentCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported (not called by the whistle chain): the no-argument constructor and the
// (instrument, params) constructor (it needs IdealOpenEndCalculator); the
// one-argument overloads calcZ(fingering), calcGain(fingering) and
// calcReflectionCoefficient(fingering); the calculator setters and getHoleCalculator.
//
// Calculates attributes of the instrument body as seen by the driving source.
// For flow-node mouthpieces (flutes and fipple flutes):
// - calcZ() returns impedance seen by driving source. Expect resonance when
//   imaginary part is zero or phase angle is zero.
// - calcReflectionCoefficient() returns coefficient of pressure reflection seen
//   by driving source. Expect resonance when coefficient is -1 or phase angle is pi.

import { Complex } from '../math/Complex.ts';
import type { BoreSectionCalculator } from '../geometry/calculation/BoreSectionCalculator.ts';
import type { HoleCalculator } from '../geometry/calculation/HoleCalculator.ts';
import type { MouthpieceCalculator } from '../geometry/calculation/MouthpieceCalculator.ts';
import type { TerminationCalculator } from '../geometry/calculation/TerminationCalculator.ts';
import { Instrument } from '../geometry/Instrument.ts';
import type { Fingering } from '../note/Fingering.ts';
import type { PhysicalParameters } from '../util/PhysicalParameters.ts';

export abstract class InstrumentCalculator {
  // The instrument being modeled. Null until set, as in Java.
  protected instrument: Instrument | null = null;

  // Calculators used to model the instrument.
  protected mouthpieceCalculator: MouthpieceCalculator;
  protected terminationCalculator: TerminationCalculator;
  protected holeCalculator: HoleCalculator;
  protected boreSectionCalculator: BoreSectionCalculator;

  protected params: PhysicalParameters | null = null;

  constructor(
    aInstrument: Instrument,
    aMouthpieceCalculator: MouthpieceCalculator,
    aTerminationCalculator: TerminationCalculator,
    aHoleCalculator: HoleCalculator,
    aBoreSectionCalculator: BoreSectionCalculator,
    physicalParams: PhysicalParameters,
  );
  constructor(
    aMouthpieceCalculator: MouthpieceCalculator,
    aTerminationCalculator: TerminationCalculator,
    aHoleCalculator: HoleCalculator,
    aBoreSectionCalculator: BoreSectionCalculator,
  );
  constructor(
    ...args:
      | [Instrument, MouthpieceCalculator, TerminationCalculator, HoleCalculator, BoreSectionCalculator, PhysicalParameters]
      | [MouthpieceCalculator, TerminationCalculator, HoleCalculator, BoreSectionCalculator]
  ) {
    if (args[0] instanceof Instrument) {
      const [aInstrument, m, t, h, b, physicalParams] = args as [
        Instrument,
        MouthpieceCalculator,
        TerminationCalculator,
        HoleCalculator,
        BoreSectionCalculator,
        PhysicalParameters,
      ];
      this.instrument = aInstrument;
      this.instrument.convertToMetres();
      this.instrument.updateComponents();
      this.mouthpieceCalculator = m;
      this.terminationCalculator = t;
      this.holeCalculator = h;
      this.boreSectionCalculator = b;
      this.params = physicalParams;
    } else {
      const [m, t, h, b] = args as [MouthpieceCalculator, TerminationCalculator, HoleCalculator, BoreSectionCalculator];
      this.mouthpieceCalculator = m;
      this.terminationCalculator = t;
      this.holeCalculator = h;
      this.boreSectionCalculator = b;
    }
  }

  /**
   * Test whether an instrument is compatible with this calculator.
   * Calculation results are unpredictable if this calculator is used with an
   * incompatible instrument.
   */
  abstract isCompatible(aInstrument: Instrument | null): boolean;

  /** Sets the instrument, converts it to metres and updates its components. */
  setInstrument(aInstrument: Instrument): void {
    this.instrument = aInstrument;
    this.instrument.convertToMetres();
    this.instrument.updateComponents();
  }

  getInstrument(): Instrument | null {
    return this.instrument;
  }

  getPhysicalParameters(): PhysicalParameters | null {
    return this.params;
  }

  setPhysicalParameters(physicalParams: PhysicalParameters): void {
    this.params = physicalParams;
  }

  /**
   * Calculate the reflection coefficient at a specified frequency and fingering.
   * @return coefficient of pressure reflection
   */
  abstract calcReflectionCoefficient(freq: number, fingering: Fingering): Complex;

  /**
   * Calculate the overall impedance at a specified frequency and fingering.
   * @return impedance
   */
  abstract calcZ(freq: number, fingering: Fingering): Complex;

  /**
   * Calculate the loop gain at a specified frequency, either for a fingering,
   * or given the overall impedance Z at the same frequency and fingering.
   * (Two overloads in Java; the Z form is abstract there and implemented here
   * by calcGainFromZ.)
   */
  calcGain(freq: number, fingering: Fingering): number;
  calcGain(freq: number, Z: Complex): number;
  calcGain(freq: number, fingeringOrZ: Fingering | Complex): number {
    if (fingeringOrZ instanceof Complex) {
      return this.calcGainFromZ(freq, fingeringOrZ);
    }
    return this.calcGainFromZ(freq, this.calcZ(freq, fingeringOrZ));
  }

  /** Java calcGain(double freq, Complex Z). */
  protected abstract calcGainFromZ(freq: number, Z: Complex): number;
}
