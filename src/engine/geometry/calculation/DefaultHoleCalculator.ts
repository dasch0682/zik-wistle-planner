/**
 * Calculator to compute the transfer matrix of a soundhole in a round tube.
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
// com/wwidesigner/geometry/calculation/DefaultHoleCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Only the no-argument constructor is ported (the one WhistleCalculator uses):
// holeSizeMult 1.0, fingerAdjustment DEFAULT_FINGER_ADJ, isPlugged false.
// Not ported (not reached by the whistle chain): the other constructors, the getters
// and setters, the other finger adjustment constants, isPlugged and its branch
// (always false here), the key-closed branch (Hole has no key in this port; whistle
// holes are finger holes), and calcTransferMatrix_2010 (never called).
// FastMath is replaced by Math: tanh, pow and tan may differ in the last bits.

import { Complex } from '../../math/Complex.ts';
import { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { Hole } from '../Hole.ts';
import { HoleCalculator } from './HoleCalculator.ts';

/**
 * Calculator to compute the transfer matrix of a soundhole in a round tube.
 *
 * From Antoine Lefebvre and Gary P. Scavone, Characterization of woodwind
 * instrument toneholes with the finite element method, J. Acoust. Soc. Am. V.
 * 131 (n. 4), April 2012.
 */
export class DefaultHoleCalculator extends HoleCalculator {
  /**
   * Adjustment factor in meters for finger intrusion on a closed tonehole.
   * 0.010 is the adjustment that Paul Dickens used in his 2007 thesis.
   */
  static readonly DEFAULT_FINGER_ADJ = 0.01;
  static readonly DEFAULT_HOLE_SIZE_MULT = 1.0;

  protected fingerAdjustment: number = DefaultHoleCalculator.DEFAULT_FINGER_ADJ;
  protected mHoleSizeMult = DefaultHoleCalculator.DEFAULT_HOLE_SIZE_MULT;

  /**
   * Reference: Antoine Lefebvre and Gary P. Scavone, Characterization of
   * woodwind instrument toneholes with the finite element method, J. Acoust.
   * Soc. Am. V. 131 (n. 4), April 2012.
   */
  calcTransferMatrix(hole: Hole, isOpen: boolean, waveNumber: number, parameters: PhysicalParameters): TransferMatrix {
    const radius = (this.mHoleSizeMult * hole.getDiameter()) / 2;
    const boreRadius = hole.getBoreDiameter() / 2;
    let Ys: Complex; // Shunt admittance == 1/Zs

    const Z0h = parameters.calcZ0(radius); // Characteristic impedance of hole.
    const delta = radius / boreRadius;
    const delta2 = delta * delta;

    // Equation 8.
    const tm = 0.125 * radius * delta * (1 + 0.207 * delta * delta2);
    const te = hole.getHeight() + tm;
    // Equation 31.
    let ti = radius * (0.822 + delta * (-0.095 + delta * (-1.566 + delta * (2.138 + delta * (-1.64 + delta * 0.502)))));
    const tiCorrected =
      radius * (0.822 + delta * (-0.095 + delta * (-1.566 + delta * (2.138 + delta * (-1.64 + delta * 0.502)))));

    let ta: number;

    if (isOpen) {
      const kb = waveNumber * radius;
      const ka = waveNumber * boreRadius;

      // Equation 33.
      ta = (-0.35 + 0.06 * Math.tanh((2.7 * hole.getHeight()) / radius)) * radius * delta2;

      // Equation 31 times equation 32.
      ti =
        tiCorrected * (1 + (1 - 4.56 * delta + 6.55 * delta2) * ka * (0.17 + ka * (0.92 + ka * (0.16 - 0.29 * ka))));

      // Normalized radiation resistance, real part of Zs, per equation 3.
      const Rr = 0.25 * kb * kb;
      // Radiation length correction, equation 11 times radius.
      const tr = radius * (0.822 - 0.47 * Math.pow(radius / (boreRadius + hole.getHeight()), 0.8));

      // Equation 3 and 7, inverted.
      const kttotal = waveNumber * ti + Math.tan(waveNumber * (te + tr));
      Ys = Complex.ONE.divide(Complex.I.multiply(kttotal).add(Rr).multiply(Z0h));
    } else {
      // Tonehole closed by player's finger.
      // Equation 34, revised constants to better fit figure 13.
      ta = (-0.2 - 0.1 * Math.tanh((2.4 * hole.getHeight()) / radius)) * radius * delta2;
      let tf = 0.0;
      if (this.fingerAdjustment > 0.0) {
        // Approximate curve fit.
        tf = (radius * radius) / this.fingerAdjustment;
      }
      // Equation 16, inverted.
      const tankt = Math.tan(waveNumber * (te - tf));
      Ys = Complex.valueOf(0.0, tankt / (Z0h * (1.0 - waveNumber * ti * tankt)));
    }

    // Equation 4, 6. Z0 == Z0h * delta*delta
    const Za = Complex.I.multiply(Z0h * delta2 * waveNumber * ta);
    const Za_Zs = Za.multiply(Ys);

    // Transfer matrix (equation 2).
    const A = Za_Zs.divide(2).add(1);
    const B = Za.multiply(Za_Zs.divide(4).add(1));
    const C = Ys;
    return new TransferMatrix(A, B, C, A);
  }
}
