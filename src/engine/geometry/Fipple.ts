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
// com/wwidesigner/geometry/Mouthpiece.java (nested class Mouthpiece.Fipple).
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: checkValidity (input validation).

/** Window and windway of a fipple flute. */
export class Fipple {
  protected windowWidth = 0;
  protected windowLength = 0;
  protected fippleFactor: number | null = null;
  protected windowHeight: number | null = null;
  protected windwayLength: number | null = null;
  protected windwayHeight: number | null = null;

  getWindowWidth(): number {
    return this.windowWidth;
  }

  setWindowWidth(windowWidth: number): void {
    this.windowWidth = windowWidth;
  }

  getWindowLength(): number {
    return this.windowLength;
  }

  setWindowLength(windowLength: number): void {
    this.windowLength = windowLength;
  }

  getFippleFactor(): number | null {
    return this.fippleFactor;
  }

  setFippleFactor(fippleFactor: number | null): void {
    this.fippleFactor = fippleFactor;
  }

  getWindowHeight(): number | null {
    return this.windowHeight;
  }

  setWindowHeight(windowHeight: number | null): void {
    this.windowHeight = windowHeight;
  }

  getWindwayLength(): number | null {
    return this.windwayLength;
  }

  setWindwayLength(windwayLength: number | null): void {
    this.windwayLength = windwayLength;
  }

  getWindwayHeight(): number | null {
    return this.windwayHeight;
  }

  setWindwayHeight(windwayHeight: number | null): void {
    this.windwayHeight = windwayHeight;
  }

  convertDimensions(multiplier: number): void {
    this.windowWidth *= multiplier;
    this.windowLength *= multiplier;
    if (this.windowHeight !== null) {
      this.windowHeight *= multiplier;
    }
    if (this.windwayLength !== null) {
      this.windwayLength *= multiplier;
    }
    if (this.windwayHeight !== null) {
      this.windwayHeight *= multiplier;
    }
  }
}
