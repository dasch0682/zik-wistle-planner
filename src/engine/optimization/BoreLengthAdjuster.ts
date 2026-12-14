/**
 * @author Edward Kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/BoreLengthAdjuster.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Only PRESERVE_TAPER and MOVE_BOTTOM are ported. In Java, PRESERVE_BELL and
// PRESERVE_BORE build their own workers; here they throw.

import { BoreLengthAdjusterMoveBottom } from './BoreLengthAdjusterMoveBottom.ts';
import { BoreLengthAdjusterPreserveTaper } from './BoreLengthAdjusterPreserveTaper.ts';
import type {
  BoreLengthAdjusterParent,
  BoreLengthAdjustmentInterface,
  BoreLengthAdjustmentType,
} from './BoreLengthAdjustmentInterface.ts';

export class BoreLengthAdjuster implements BoreLengthAdjustmentInterface {
  protected mParent: BoreLengthAdjusterParent;
  protected adjustmentWorker: BoreLengthAdjustmentInterface;

  constructor(parent: BoreLengthAdjusterParent, adjustmentType: BoreLengthAdjustmentType) {
    this.mParent = parent;
    this.adjustmentWorker = this.makeAdjustmentWorker(adjustmentType);
  }

  protected makeAdjustmentWorker(adjustmentType: BoreLengthAdjustmentType): BoreLengthAdjustmentInterface {
    switch (adjustmentType) {
      case 'MOVE_BOTTOM':
        return new BoreLengthAdjusterMoveBottom(this.mParent);
      case 'PRESERVE_TAPER':
        return new BoreLengthAdjusterPreserveTaper(this.mParent);
      default:
        throw new Error(`Bore length adjustment ${adjustmentType} is not ported (not used by the whistle)`);
    }
  }

  setBore(point: number[]): void {
    this.adjustmentWorker.setBore(point);
  }
}
