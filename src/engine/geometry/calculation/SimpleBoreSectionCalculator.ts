/**
 * @author Burton Patkau
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/SimpleBoreSectionCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';
import type { BoreSection } from '../BoreSection.ts';
import { BoreSectionCalculator } from './BoreSectionCalculator.ts';
import { Tube } from './Tube.ts';

export class SimpleBoreSectionCalculator extends BoreSectionCalculator {
  calcTransferMatrix(section: BoreSection, waveNumber: number, params: PhysicalParameters): TransferMatrix {
    const leftRadius = section.getLeftRadius();
    const rightRadius = section.getRightRadius();
    const length = section.getLength();

    return Tube.calcConeMatrix(waveNumber, length, leftRadius, rightRadius, params);
  }
}
