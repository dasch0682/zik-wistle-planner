/**
 * @author kort
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/TerminationCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: the calcStateVector overload without isOpen (not called by the whistle chain).

import type { StateVector } from '../../math/StateVector.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { Termination } from '../Termination.ts';

export abstract class TerminationCalculator {
  /**
   * Return a state vector describing the specified termination.
   *
   * @param termination
   * @param isOpen - true if the bore end is open, false if it is closed.
   * @param waveNumber
   * @param params
   * @return [P, U] state vector.
   */
  abstract calcStateVector(
    termination: Termination,
    isOpen: boolean,
    waveNumber: number,
    params: PhysicalParameters,
  ): StateVector;
}
