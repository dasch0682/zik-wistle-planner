// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/BorePoint.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Modified 2026-12-14: getInterpolatedExtrapolatedBoreDiameter ported (used by the bore length adjuster).
// License: GPL-3.0-or-later.
//
// Not ported: checkValidity (input validation).

import { SortedPositionList } from '../util/SortedPositionList.ts';
import type { BorePointInterface } from './BorePointInterface.ts';

export class BorePoint implements BorePointInterface {
  protected name: string | null = null;
  protected borePosition: number;
  protected boreDiameter: number;

  constructor(position = 0, diameter = 0) {
    this.borePosition = position;
    this.boreDiameter = diameter;
  }

  getBorePosition(): number {
    return this.borePosition;
  }

  setBorePosition(borePosition: number): void {
    this.borePosition = borePosition;
  }

  getBoreDiameter(): number {
    return this.boreDiameter;
  }

  setBoreDiameter(boreDiameter: number): void {
    this.boreDiameter = boreDiameter;
  }

  getName(): string | null {
    return this.name;
  }

  setName(name: string | null): void {
    this.name = name;
  }

  convertDimensions(multiplier: number): void {
    this.borePosition *= multiplier;
    this.boreDiameter *= multiplier;
  }

  /**
   * Bore diameter at a position, interpolated between the bore points that
   * surround it, or extrapolated from the two nearest points if the position is
   * beyond the first or the last point. At the position of a point: its diameter.
   */
  static getInterpolatedExtrapolatedBoreDiameter(borePoints: Iterable<BorePoint>, position: number): number {
    const sortedPoints = new SortedPositionList<BorePoint>(borePoints);
    let beforePoint: BorePoint | null = null;
    let afterPoint: BorePoint | null = null;

    for (const currentPoint of sortedPoints) {
      const currentPosition = currentPoint.getBorePosition();
      if (currentPosition < position) {
        beforePoint = currentPoint;
      } else if (currentPosition > position) {
        afterPoint = currentPoint;
        break;
      } else {
        return currentPoint.getBoreDiameter();
      }
    }

    if (beforePoint === null) {
      return BorePoint.getExtrapolatedDiameter(sortedPoints.get(0), sortedPoints.get(1), position, true);
    } else if (afterPoint === null) {
      return BorePoint.getExtrapolatedDiameter(
        sortedPoints.get(sortedPoints.size() - 2),
        sortedPoints.getLast(),
        position,
        false,
      );
    }

    const positionFraction =
      (afterPoint.getBorePosition() - position) / (afterPoint.getBorePosition() - beforePoint.getBorePosition());

    return afterPoint.getBoreDiameter() * (1.0 - positionFraction) + beforePoint.getBoreDiameter() * positionFraction;
  }

  private static getExtrapolatedDiameter(
    firstPoint: BorePoint,
    secondPoint: BorePoint,
    position: number,
    offTop: boolean,
  ): number {
    const firstPosition = firstPoint.getBorePosition();
    const firstDiameter = firstPoint.getBoreDiameter();
    const secondPosition = secondPoint.getBorePosition();
    const secondDiameter = secondPoint.getBoreDiameter();

    if (offTop) {
      const positionRatio = (secondPosition - position) / (secondPosition - firstPosition);
      return secondDiameter - (secondDiameter - firstDiameter) * positionRatio;
    }

    const positionRatio = (position - firstPosition) / (secondPosition - firstPosition);
    return firstDiameter - (firstDiameter - secondDiameter) * positionRatio;
  }
}
