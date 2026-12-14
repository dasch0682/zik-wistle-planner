// @author Edward Kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/BoreLengthAdjustmentInterface.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';

export type BoreLengthAdjustmentType =
  /**
   * Change the position of the bottom bore point, adjusting the diameter to keep
   * the taper angle unchanged.
   */
  | 'PRESERVE_TAPER'
  /**
   * Change position of all bore points below longest bore segment, leaving bore
   * diameters unchanged. Not ported (not used by the whistle).
   */
  | 'PRESERVE_BELL'
  /** Change position of the bottom bore point, leaving bore diameters unchanged. */
  | 'MOVE_BOTTOM'
  /**
   * As in PRESERVE_TAPER, but throw an Exception if an intermediate bore point is
   * moved. Not ported (not used by the whistle).
   */
  | 'PRESERVE_BORE';

export const MINIMUM_BORE_POINT_SPACING = 0.00001;

export interface BoreLengthAdjustmentInterface {
  setBore(point: number[]): void;
}

/**
 * What the adjusters read from their objective function. In Java they read its
 * package-private fields nrDimensions and calculator.
 */
export interface BoreLengthAdjusterParent {
  getNrDimensions(): number;
  getCalculator(): InstrumentCalculator;
}
