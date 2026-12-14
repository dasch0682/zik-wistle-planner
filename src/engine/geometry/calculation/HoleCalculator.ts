/**
 * @author kort
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/HoleCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { Hole } from '../Hole.ts';

export abstract class HoleCalculator {
  abstract calcTransferMatrix(
    hole: Hole,
    isOpen: boolean,
    waveNumber: number,
    parameters: PhysicalParameters,
  ): TransferMatrix;
}
