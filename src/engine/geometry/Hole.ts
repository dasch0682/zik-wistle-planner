// (The Java file carries no author mention.)
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/Hole.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Modified 2026-12-14: innerCurvatureRadius added (never read by the calculation;
// kept so that the XML round trip loses nothing, docs/questions.md D4).
//
// Not ported: key (whistle holes are finger holes, without a key), getRatio/setRatio
// (optimization), checkValidity (input validation).

import type { BorePointInterface } from './BorePointInterface.ts';
import type { ComponentInterface } from './ComponentInterface.ts';

export class Hole implements ComponentInterface, BorePointInterface {
  protected name: string | null = null;
  protected height: number;
  protected position: number;
  protected diameter: number;
  protected innerCurvatureRadius: number | null = null;

  protected boreDiameter = 0;

  constructor(position = 0, diameter = 0, height = 0) {
    this.position = position;
    this.diameter = diameter;
    this.height = height;
  }

  getDiameter(): number {
    return this.diameter;
  }

  setDiameter(diameter: number): void {
    this.diameter = diameter;
  }

  getInnerCurvatureRadius(): number | null {
    return this.innerCurvatureRadius;
  }

  setInnerCurvatureRadius(innerCurvatureRadius: number | null): void {
    this.innerCurvatureRadius = innerCurvatureRadius;
  }

  getHeight(): number {
    return this.height;
  }

  setHeight(height: number): void {
    this.height = height;
  }

  getName(): string | null {
    return this.name;
  }

  setName(name: string | null): void {
    this.name = name;
  }

  getBorePosition(): number {
    return this.position;
  }

  setBorePosition(position: number): void {
    this.position = position;
  }

  convertDimensions(multiplier: number): void {
    this.height *= multiplier;
    this.position *= multiplier;
    this.diameter *= multiplier;
    this.boreDiameter *= multiplier;
    if (this.innerCurvatureRadius !== null) {
      this.innerCurvatureRadius *= multiplier;
    }
  }

  setBoreDiameter(boreDiameter: number): void {
    this.boreDiameter = boreDiameter;
  }

  getBoreDiameter(): number {
    return this.boreDiameter;
  }
}
