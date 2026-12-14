/**
 * Class to describe the geometry of a woodwind instrument.
 * 
 * Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */
//
// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/Instrument.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Modified 2026-12-14: sortList ported (used by the hole objective functions).
// License: GPL-3.0-or-later.
//
// Not ported: checkValidity (input validation); positionIndex,
// getLowestBorePoint and getNextLowestBorePoint (only used by the optimization and
// the sketch); InstrumentInterface.

import { getMultiplierFromMetres, getMultiplierToMetres, type LengthType } from '../util/Constants.ts';
import { SortedPositionList } from '../util/SortedPositionList.ts';
import type { BorePointInterface } from './BorePointInterface.ts';
import { BorePoint } from './BorePoint.ts';
import { BoreSection } from './BoreSection.ts';
import { Tube } from './calculation/Tube.ts';
import type { ComponentInterface } from './ComponentInterface.ts';
import type { Hole } from './Hole.ts';
import type { Mouthpiece } from './Mouthpiece.ts';
import type { PositionInterface } from './PositionInterface.ts';
import type { Termination } from './Termination.ts';

/** Geometry of a woodwind instrument. */
export class Instrument {
  // Fundamental properties of the instrument.
  protected name: string | null = null;
  protected lengthType: LengthType = 'MM';
  protected mouthpiece: Mouthpiece | null = null;
  protected borePoint: BorePoint[] = [];
  protected description: string | null = null;
  protected hole: Hole[] = [];
  protected termination: Termination | null = null;

  // Derived property: holes and bore sections below the mouthpiece, from smallest
  // to largest position. The bore sections above it are in mouthpiece.headspace.
  protected components: ComponentInterface[] = [];

  private convertedToMetres = false;

  getName(): string | null {
    return this.name;
  }

  setName(name: string | null): void {
    this.name = name;
  }

  getLengthType(): LengthType {
    return this.lengthType;
  }

  setLengthType(lengthType: LengthType): void {
    this.lengthType = lengthType;
  }

  getDescription(): string | null {
    return this.description;
  }

  setDescription(description: string | null): void {
    this.description = description;
  }

  getBorePoint(): BorePoint[] {
    return this.borePoint;
  }

  setBorePoint(borePoint: BorePoint[]): void {
    this.borePoint = borePoint;
  }

  addBorePoint(borePoint: BorePoint): void {
    this.borePoint.push(borePoint);
  }

  getMouthpiece(): Mouthpiece | null {
    return this.mouthpiece;
  }

  setMouthpiece(mouthpiece: Mouthpiece): void {
    this.mouthpiece = mouthpiece;
  }

  getHole(): Hole[] {
    return this.hole;
  }

  setHole(hole: Hole[]): void {
    this.hole = hole;
  }

  addHole(hole: Hole): void {
    this.hole.push(hole);
  }

  getTermination(): Termination | null {
    return this.termination;
  }

  setTermination(termination: Termination): void {
    this.termination = termination;
  }

  /** Converts the instrument, if not already done, to metric. */
  convertToMetres(): boolean {
    if (this.convertedToMetres) {
      return false;
    }
    this.convertDimensions(getMultiplierToMetres(this.lengthType));
    this.convertedToMetres = true;
    return true;
  }

  /**
   * Converts the instrument, if necessary, to the given LengthType, or else to the
   * one already set. (Two overloads in Java.) As in Java, asking for the current
   * LengthType does nothing, even if the instrument is in metres.
   */
  convertToLengthType(lengthType?: LengthType): boolean {
    if (lengthType !== undefined) {
      if (this.lengthType !== lengthType) {
        this.convertToMetres();
        this.setLengthType(lengthType);
        this.convertToLengthType();
        return true;
      }
      return false;
    }

    if (!this.convertedToMetres) {
      return false;
    }
    this.convertDimensions(getMultiplierFromMetres(this.lengthType));
    this.convertedToMetres = false;
    return true;
  }

  protected convertDimensions(multiplier: number): void {
    this.mouthpiece?.convertDimensions(multiplier);
    for (const point of this.borePoint) {
      point.convertDimensions(multiplier);
    }
    for (const hole of this.hole) {
      hole.convertDimensions(multiplier);
    }
    this.termination?.convertDimensions(multiplier);
  }

  /**
   * Creates the components (bore sections and holes) from the raw bore points and
   * holes. The instrument must be valid.
   *
   * As in Java, a zero-length section moves a bore point of the instrument by
   * Tube.MINIMUM_CONE_LENGTH.
   */
  updateComponents(): void {
    this.components = [];

    if (this.borePoint.length > 0) {
      const borePointList = Instrument.makePositionList(this.borePoint);

      // Put any bore sections above the mouthpiece into its headspace.
      this.processMouthpiece(borePointList);

      // Set the termination to be at the end of the bore.
      this.processTermination(borePointList);

      // Make sections as needed to include each hole on the right.
      for (const currentHole of Instrument.makePositionList(this.hole)) {
        this.makeSections(borePointList, currentHole.getBorePosition());
        this.processPosition(borePointList, currentHole);
        this.components.push(currentHole);
      }

      // Process the rest of the sections. There must be at least one.
      const lastPosition = borePointList.getLast().getBorePosition() + 1;
      this.makeSections(borePointList, lastPosition);
    }
  }

  /** Valid after updateComponents. */
  getComponents(): ComponentInterface[] {
    return this.components;
  }

  protected processTermination(borePointList: SortedPositionList<BorePoint>): void {
    const lastPoint = borePointList.getLast();
    const termination = this.termination!;
    termination.setBoreDiameter(lastPoint.getBoreDiameter());
    termination.setBorePosition(lastPoint.getBorePosition());
  }

  protected processMouthpiece(borePointList: SortedPositionList<BorePoint>): void {
    const mouthpiece = this.mouthpiece!;
    const mouthpiecePosition = mouthpiece.getBorePosition();

    // Make the bore sections above the mouthpiece.
    this.makeSections(borePointList, mouthpiecePosition);

    // Make the bore section that ends at the mouthpiece, and set its boreDiameter.
    this.processPosition(borePointList, mouthpiece);

    // Move the bore sections above the mouthpiece into its headspace.
    const headspace: BoreSection[] = [];
    this.components = this.components.filter((component) => {
      if (component instanceof BoreSection && component.getRightBorePosition() <= mouthpiecePosition) {
        headspace.push(component);
        return false;
      }
      return true;
    });
    mouthpiece.setHeadspace(headspace);
  }

  protected processPosition(
    borePointList: SortedPositionList<BorePoint>,
    currentPosition: BorePointInterface,
  ): void {
    // At this stage, the position must be between the first and second bore point.
    const points = borePointList[Symbol.iterator]();
    const leftPoint: BorePoint | undefined = points.next().value;
    let rightPoint: BorePoint | undefined = points.next().value;
    if (leftPoint === undefined || rightPoint === undefined) {
      // NoSuchElementException in Java.
      throw new Error('Two bore points are needed around a position');
    }

    const leftPosition = leftPoint.getBorePosition();
    const leftDiameter = leftPoint.getBoreDiameter();
    const rightPosition = rightPoint.getBorePosition();
    const rightDiameter = rightPoint.getBoreDiameter();
    const thisPosition = currentPosition.getBorePosition();

    let holeBoreDiameter: number;
    if (rightDiameter === leftDiameter || thisPosition === leftPosition) {
      // Bore is cylindrical, or the position is at the left end.
      holeBoreDiameter = leftDiameter;
    } else if (rightPosition > leftPosition) {
      // Interpolate the bore diameter.
      holeBoreDiameter =
        leftDiameter +
        ((thisPosition - leftPosition) * (rightDiameter - leftDiameter)) / (rightPosition - leftPosition);
    } else {
      // Bore section has zero length. Use the average bore diameter.
      holeBoreDiameter = 0.5 * (leftDiameter + rightDiameter);
    }
    currentPosition.setBoreDiameter(holeBoreDiameter);

    // Make a new bore section up to the position.
    if (rightPosition > thisPosition) {
      rightPoint = new BorePoint();
      rightPoint.setBoreDiameter(holeBoreDiameter);
      rightPoint.setBorePosition(thisPosition);
      borePointList.add(rightPoint);
    }
    this.addSection(leftPoint, rightPoint);
    borePointList.remove(leftPoint);
  }

  /** Adds bore sections from the first point of borePointList up to rightPosition. */
  protected makeSections(borePointList: SortedPositionList<BorePoint>, rightPosition: number): void {
    const unprocessedPoints = [...borePointList.headList(rightPosition)];
    let leftPoint = unprocessedPoints[0];
    for (const rightPoint of unprocessedPoints.slice(1)) {
      this.addSection(leftPoint!, rightPoint);
      borePointList.remove(leftPoint!);
      leftPoint = rightPoint;
    }
  }

  protected addSection(leftPoint: BorePoint, rightPoint: BorePoint): void {
    const section = new BoreSection();
    let length = rightPoint.getBorePosition() - leftPoint.getBorePosition();
    let rightPosition = rightPoint.getBorePosition();
    // Ensure that the section length > 0.
    if (length === 0) {
      length = Tube.MINIMUM_CONE_LENGTH;
      rightPosition += Tube.MINIMUM_CONE_LENGTH;
      rightPoint.setBorePosition(rightPosition);
    }
    section.setLength(length);
    section.setLeftRadius(leftPoint.getBoreDiameter() / 2);
    section.setRightRadius(rightPoint.getBoreDiameter() / 2);
    section.setRightBorePosition(rightPosition);

    this.components.push(section);
  }

  /** The supplied positions, sorted by increasing position. */
  static makePositionList<P extends PositionInterface>(positions: Iterable<P>): SortedPositionList<P> {
    return new SortedPositionList<P>(positions);
  }

  /**
   * A copy of the supplied positions, sorted by increasing position. Positions that
   * are equal keep their order (Java Arrays.sort on objects is stable).
   */
  static sortList<P extends PositionInterface>(positions: Iterable<P>): P[] {
    return [...positions].sort((first, second) => {
      if (first.getBorePosition() < second.getBorePosition()) {
        return -1;
      }
      if (first.getBorePosition() > second.getBorePosition()) {
        return 1;
      }
      return 0;
    });
  }
}
