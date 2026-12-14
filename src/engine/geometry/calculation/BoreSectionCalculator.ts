/**
 * @author kort
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/BoreSectionCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { BoreSection } from '../BoreSection.ts';

export abstract class BoreSectionCalculator {
  abstract calcTransferMatrix(
    section: BoreSection,
    waveNumber: number,
    parameters: PhysicalParameters,
  ): TransferMatrix;
}
