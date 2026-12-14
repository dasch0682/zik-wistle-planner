// @author Edward Kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/BoreLengthAdjusterPreserveTaper.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { BorePoint } from '../geometry/BorePoint.ts';
import { SortedPositionList } from '../util/SortedPositionList.ts';
import {
  MINIMUM_BORE_POINT_SPACING,
  type BoreLengthAdjusterParent,
  type BoreLengthAdjustmentInterface,
} from './BoreLengthAdjustmentInterface.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class BoreLengthAdjusterPreserveTaper implements BoreLengthAdjustmentInterface {
  private mParent: BoreLengthAdjusterParent;

  constructor(parent: BoreLengthAdjusterParent) {
    this.mParent = parent;
  }

  setBore(point: number[]): void {
    const nrDimensions = this.mParent.getNrDimensions();
    if (point.length !== nrDimensions) {
      throw new DimensionMismatchException(point.length, nrDimensions);
    }

    const instrument = this.mParent.getCalculator().getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    const boreList = new SortedPositionList<BorePoint>(instrument.getBorePoint());
    const endPoint = boreList.getLast();

    // Don't let optimizer delete a borePoint.
    // Instead, move them up the bore a bit.
    let newEndPosition = point[0] as number;
    const lastPointIndex = boreList.size() - 1;
    for (let i = lastPointIndex - 1; i >= 0; i--) {
      const borePoint = boreList.get(i);
      const currentPosition = borePoint.getBorePosition();
      if (currentPosition >= newEndPosition) {
        // Squeeze bore points together if necessary.
        // This has undesirable consequences: it will not be undone in subsequent
        // optimization geometries even if it is no longer required.
        newEndPosition -= MINIMUM_BORE_POINT_SPACING;
        borePoint.setBorePosition(newEndPosition);
      } else {
        break;
      }
    }

    // Extrapolate/interpolate the bore diameter of end point. The end point is still
    // at its old position in the list.
    const endDiameter = BorePoint.getInterpolatedExtrapolatedBoreDiameter(boreList, point[0] as number);
    endPoint.setBoreDiameter(endDiameter);
    endPoint.setBorePosition(point[0] as number);
  }
}
