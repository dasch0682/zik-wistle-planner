// (The Java file carries no author mention.)
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/BoreSection.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { ComponentInterface } from './ComponentInterface.ts';

export class BoreSection implements ComponentInterface {
  private mLength: number;
  private mLeftRadius: number;
  private mRightRadius: number;
  private rightBorePosition = 0;

  constructor(length = 0, leftRadius = 0, rightRadius = 0) {
    this.mLength = length;
    this.mLeftRadius = leftRadius;
    this.mRightRadius = rightRadius;
  }

  getLength(): number {
    return this.mLength;
  }

  getLeftRadius(): number {
    return this.mLeftRadius;
  }

  getRightRadius(): number {
    return this.mRightRadius;
  }

  setLength(length: number): void {
    this.mLength = length;
  }

  setLeftRadius(leftRadius: number): void {
    this.mLeftRadius = leftRadius;
  }

  setRightRadius(rightRadius: number): void {
    this.mRightRadius = rightRadius;
  }

  getRightBorePosition(): number {
    return this.rightBorePosition;
  }

  setRightBorePosition(rightBorePosition: number): void {
    this.rightBorePosition = rightBorePosition;
  }
}
