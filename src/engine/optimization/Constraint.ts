// (The Java file carries no author mention.)
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/Constraint.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: convertBound and getConstraintDimension (used by the constraints
// editor and the XML files only), the no-argument constructor and the setters of
// displayName, category and type (used by the XML binding).

import type { Hole } from '../geometry/Hole.ts';
import type { Constraints } from './Constraints.ts';

export type ConstraintType = 'BOOLEAN' | 'INTEGER' | 'DIMENSIONAL' | 'DIMENSIONLESS';

/** One bound pair of an objective function: a named geometry value. */
export class Constraint {
  protected displayName: string | null;
  protected category: string | null;
  protected type: ConstraintType;
  // Transient in Java: set by Constraints.addConstraint.
  private parent: Constraints | null = null;
  protected lowerBound: number | null = null;
  protected upperBound: number | null = null;

  constructor(aCategory: string, aDisplayName: string, aType: ConstraintType) {
    this.category = aCategory;
    this.displayName = aDisplayName;
    this.type = aType;
  }

  getDisplayName(): string | null {
    return this.displayName;
  }

  getCategory(): string | null {
    return this.category;
  }

  getType(): ConstraintType {
    return this.type;
  }

  static isValid(constraint: Constraint | null): boolean {
    if (constraint === null) {
      return false;
    }
    if (constraint.category === null || constraint.category.trim().length === 0) {
      return false;
    }
    if (constraint.displayName === null || constraint.displayName.trim().length === 0) {
      return false;
    }
    return true;
  }

  /**
   * Name of a hole in the constraint names: its own name or "Hole <sortedIdx>",
   * plus " (top)" for the highest index and " (bottom)" for the lowest.
   */
  static getHoleName(hole: Hole | null, sortedIdx: number, minIdx: number, maxIdx: number): string | null {
    if (hole === null) {
      return null;
    }
    const givenName = hole.getName();
    // Java: givenName != null && givenName.trim().length() > 0.
    let name = givenName !== null && givenName.trim().length > 0 ? givenName : `Hole ${sortedIdx}`;
    if (sortedIdx === maxIdx) {
      name += ' (top)';
    } else if (sortedIdx === minIdx) {
      name += ' (bottom)';
    }
    return name;
  }

  getLowerBound(): number | null {
    return this.lowerBound;
  }

  setLowerBound(aLowerBound: number | null): void {
    this.lowerBound = aLowerBound;
  }

  getUpperBound(): number | null {
    return this.upperBound;
  }

  setUpperBound(aUpperBound: number | null): void {
    this.upperBound = aUpperBound;
  }

  setParent(aParent: Constraints | null): void {
    this.parent = aParent;
  }

  getParent(): Constraints | null {
    return this.parent;
  }
}
