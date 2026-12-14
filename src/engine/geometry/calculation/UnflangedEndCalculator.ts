/**
 * @author kort
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/UnflangedEndCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { StateVector } from '../../math/StateVector.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { Termination } from '../Termination.ts';
import { TerminationCalculator } from './TerminationCalculator.ts';
import { Tube } from './Tube.ts';

export class UnflangedEndCalculator extends TerminationCalculator {
  override calcStateVector(
    termination: Termination,
    isOpen: boolean,
    waveNumber: number,
    params: PhysicalParameters,
  ): StateVector {
    if (!isOpen) {
      return StateVector.ClosedEnd();
    }
    const Zend = Tube.calcZload(params.calcFrequency(waveNumber), 0.5 * termination.getBoreDiameter(), params);
    return new StateVector(Zend);
  }
}
