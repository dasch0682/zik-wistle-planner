/**
 * Mouthpiece calculator for a fipple mouthpiece.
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
// com/wwidesigner/geometry/calculation/SimpleFippleMouthpieceCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported (never called by the whistle chain): calcZ_old, calcHeadspace_compliance,
// calcHeadspaceVolume, getSectionVolume, and the commented-out code of Java.
// FastMath.sqrt is replaced by Math.sqrt (both correctly rounded).

import { Complex } from '../../math/Complex.ts';
import { StateVector } from '../../math/StateVector.ts';
import { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { BoreSection } from '../BoreSection.ts';
import type { Mouthpiece } from '../Mouthpiece.ts';
import { MouthpieceCalculator } from './MouthpieceCalculator.ts';
import { Tube } from './Tube.ts';

/**
 * Mouthpiece calculation for a fipple mouthpiece, modeling
 * the window as a (short) tube with area equal to the window area
 * and flanged open end.
 */
export class SimpleFippleMouthpieceCalculator extends MouthpieceCalculator {
  protected override calcTransferMatrix(
    mouthpiece: Mouthpiece,
    waveNumber: number,
    parameters: PhysicalParameters,
  ): TransferMatrix {
    if (mouthpiece.isPressureNode()) {
      // Resort to default if this is not a flow-node mouthpiece.
      return super.calcTransferMatrix(mouthpiece, waveNumber, parameters);
    }

    const freq = parameters.calcFrequency(waveNumber);

    const Zwindow = this.calcZ(mouthpiece, freq, parameters);
    return new TransferMatrix(Complex.ONE, Zwindow, Complex.ZERO, Complex.ONE);
  }

  /**
   * The headspace is the list of bore sections above the mouthpiece, set by
   * Instrument.updateComponents (processMouthpiece). As in Java, it must have been
   * set: a null headspace throws.
   */
  override calcStateVector(
    boreState: StateVector,
    mouthpiece: Mouthpiece,
    waveNumber: number,
    parameters: PhysicalParameters,
  ): StateVector {
    let sv = new StateVector(boreState);

    const headspace = mouthpiece.getHeadspace()!;
    if (headspace.length > 0) {
      const headspaceState = this.calcHeadspace_transmission(headspace, waveNumber, parameters);

      // Assume the mouthpiece sees the bore impedance in parallel with
      // the headspace impedance.
      sv = boreState.parallel(headspaceState);
    }

    sv = this.calcTransferMatrix(mouthpiece, waveNumber, parameters).multiply(sv);
    return sv;
  }

  /**
   * Calculate the impedance of the whistle window, at specified frequency.
   * @param mouthpiece
   * @param freq
   * @param physicalParams
   * @return Complex impedance of whistle window.
   */
  calcZ(mouthpiece: Mouthpiece, freq: number, physicalParams: PhysicalParameters): Complex {
    // As in Java, the mouthpiece must have a fipple.
    const fipple = mouthpiece.getFipple()!;
    // Reactance modeled from measurements of real whistles.
    const effSize = Math.sqrt(fipple.getWindowLength() * fipple.getWindowWidth());
    // Model for use in absence of blade height measurement.
    let windowHeight: number;
    const fippleWindowHeight = fipple.getWindowHeight();
    const windwayHeight = fipple.getWindwayHeight();
    if (fippleWindowHeight !== null) {
      windowHeight = fippleWindowHeight;
    } else if (windwayHeight !== null) {
      windowHeight = windwayHeight;
    } else {
      windowHeight = 0.001; // Default to 1 mm.
    }
    const Xw = ((physicalParams.getRho() * freq) / effSize) * (4.3 + (2.87 * windowHeight) / effSize);

    // Resistance modeled as radiation resistance from end of bore,
    // plus short cylindrical tube with same area as window.
    const radius = 0.5 * mouthpiece.getBoreDiameter();
    const Rw =
      Tube.calcR(freq, radius, physicalParams) +
      (physicalParams.getRho() * 0.0184 * Math.sqrt(freq) * windowHeight) / (effSize * effSize * effSize);
    return new Complex(Rw, Xw);
  }

  /**
   * Calculate a state vector for the headspace, assuming it is long enough
   * to act as a duct with a closed upper end.
   * @param headspace - the bore sections of the headspace
   * @param waveNumber - 2 pi f / c
   * @param physicalParams
   * @return state vector for the headspace
   */
  protected calcHeadspace_transmission(
    headspace: BoreSection[],
    waveNumber: number,
    physicalParams: PhysicalParameters,
  ): StateVector {
    let headspaceState = StateVector.ClosedEnd();
    for (const section of headspace) {
      const tm = Tube.calcConeMatrix(
        waveNumber,
        section.getLength(),
        section.getRightRadius(),
        section.getLeftRadius(),
        physicalParams,
      );
      headspaceState = tm.multiply(headspaceState);
    }
    return headspaceState;
  }
}
