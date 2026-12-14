/**
 * Class to encapsulate the sounding mechanism of an instrument.
 * Includes detail classes for different types of instruments.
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
// com/wwidesigner/geometry/Mouthpiece.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Only the fipple mouthpiece is ported. Not ported: embouchure hole and reeds (and
// their branches), setGainFactor (not called by the whistle chain), checkValidity
// (input validation), the empty MouthpieceInterface.

import type { BorePointInterface } from './BorePointInterface.ts';
import type { BoreSection } from './BoreSection.ts';
import type { ComponentInterface } from './ComponentInterface.ts';
import { Fipple } from './Fipple.ts';

export class Mouthpiece implements ComponentInterface, BorePointInterface {
  protected position = 0;
  protected beta: number | null = null;
  protected fipple: Fipple | null = null;

  // Values not part of the binding framework
  protected gainFactor: number | null = null;
  // Bore sections above the mouthpiece, from smallest to largest position.
  protected headspace: BoreSection[] | null = null;
  protected boreDiameter = 0;

  getPosition(): number {
    return this.position;
  }

  setPosition(position: number): void {
    this.position = position;
  }

  getName(): string {
    return '';
  }

  getBeta(): number | null {
    return this.beta;
  }

  /**
   * Sets the jet amplification factor, and the instrument-specific loop gain
   * factor, after Auvray, 2012. Loop gain G = gainFactor * freq * rho / abs(Z).
   *
   * As in Java, gainFactor is only recalculated by setBeta and setFipple, not when
   * a field of the fipple is changed afterwards.
   */
  setBeta(beta: number | null): void {
    this.beta = beta;
    // For instruments without beta, calculate a gain factor with a default beta.
    let nominalBeta = 0.35;
    if (this.beta !== null) {
      nominalBeta = this.beta;
    }

    const windwayHeight = this.fipple === null ? null : this.fipple.getWindwayHeight();
    if (this.fipple !== null && windwayHeight !== null) {
      const windowLength = this.fipple.getWindowLength();
      this.gainFactor =
        (8.0 *
          windwayHeight *
          Math.sqrt((2.0 * windwayHeight) / windowLength) *
          Math.exp((nominalBeta * windowLength) / windwayHeight)) /
        (windowLength * this.fipple.getWindowWidth());
    } else {
      // Cannot calculate gain.
      this.gainFactor = null;
    }
  }

  getGainFactor(): number | null {
    return this.gainFactor;
  }

  /** True for cane or lip reeds only: always false for a fipple mouthpiece. */
  isPressureNode(): boolean {
    return false;
  }

  getFipple(): Fipple | null {
    return this.fipple;
  }

  setFipple(fipple: Fipple | null): void {
    this.fipple = fipple;
    // Re-calculate gainFactor when the fipple changes.
    this.setBeta(this.beta);
  }

  getAirstreamLength(): number {
    if (this.fipple !== null) {
      return this.fipple.getWindowLength();
    }
    // Return an arbitrary length, of a plausible magnitude.
    return 0.5 * this.boreDiameter;
  }

  convertDimensions(multiplier: number): void {
    this.position *= multiplier;
    if (this.gainFactor !== null) {
      // The gain factor has dimensions 1/length.
      this.gainFactor /= multiplier;
    }

    if (this.fipple !== null) {
      this.fipple.convertDimensions(multiplier);
    }
  }

  getBorePosition(): number {
    return this.position;
  }

  setBorePosition(position: number): void {
    this.position = position;
  }

  setBoreDiameter(boreDiameter: number): void {
    this.boreDiameter = boreDiameter;
  }

  getBoreDiameter(): number {
    return this.boreDiameter;
  }

  getHeadspace(): BoreSection[] | null {
    return this.headspace;
  }

  setHeadspace(headspace: BoreSection[]): void {
    this.headspace = headspace;
  }
}
