/**
 * @author kort
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/MouthpieceCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: the pressure-node branch of calcTransferMatrix (closed-end matrix
// [[0, Z0], [1, 0]]), because Mouthpiece.isPressureNode() is always false in this
// port (fipple only).

import type { StateVector } from '../../math/StateVector.ts';
import { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { Mouthpiece } from '../Mouthpiece.ts';

export class MouthpieceCalculator {
  /**
   * Calculate Transfer Matrix that represents effect of mouthpiece
   * in series with the bore.
   * @param mouthpiece - instrument mouthpiece description.
   * @param waveNumber - k = 2*pi*f/c
   * @param parameters
   * @return TM for effect of mouthpiece
   */
  protected calcTransferMatrix(
    _mouthpiece: Mouthpiece,
    _waveNumber: number,
    _parameters: PhysicalParameters,
  ): TransferMatrix {
    // Default mouthpiece is a pure open end for flow-node mouthpiece.
    return TransferMatrix.makeIdentity();
  }

  /**
   * For flow-node mouthpiece, return [P, U] as seen by driving source.
   *
   * @param boreState - [P, U] of bore, as seen by mouthpiece.
   * @param mouthpiece - instrument mouthpiece description.
   * @param waveNumber - k = 2*pi*f/c
   * @param parameters
   * @return State vector seen by driving source.
   */
  calcStateVector(
    boreState: StateVector,
    mouthpiece: Mouthpiece,
    waveNumber: number,
    parameters: PhysicalParameters,
  ): StateVector {
    // Default state vector calculation assumes the transfer matrix includes
    // the effect of any headspace.
    return this.calcTransferMatrix(mouthpiece, waveNumber, parameters).multiply(boreState);
  }
}
