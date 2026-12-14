// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/BorePoint.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: checkValidity (input validation), getInterpolatedExtrapolatedBoreDiameter
// (only used by the optimization, to be ported with it).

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
}
