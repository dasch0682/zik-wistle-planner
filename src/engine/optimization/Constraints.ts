// (The Java file carries no author mention.)
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/Constraints.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: HoleGroups (only used by the HoleGroup* functions, outside the whistle
// wiring), the XML binding (setConstraint, setConstraintParent, name setters used by
// the reader), getConstraint(category, index), clearConstraints, getNumberOfConstraints.
//
// As in Java, setLowerBounds and setUpperBounds keep the array they are given (no
// copy): BaseObjectiveFunction passes its own arrays, so both see later changes.

import type { LengthType } from '../util/Constants.ts';
import { Constraint } from './Constraint.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export class Constraints {
  private dimensionType: LengthType;
  protected numberOfHoles = 0;
  protected objectiveDisplayName: string | null = null;
  protected objectiveFunctionName: string | null = null;
  protected constraintsName: string | null = null;
  protected constraint: Constraint[] = [];
  private lowerBounds: number[] | null = null;
  private upperBounds: number[] | null = null;

  // Java: Constraints() is metres, Constraints(LengthType) the given type.
  constructor(aDimensionType: LengthType = 'M') {
    this.dimensionType = aDimensionType;
  }

  /** Categories, in order of first appearance. */
  getCategories(): Set<string> {
    const categories = new Set<string>();
    for (const value of this.constraint) {
      // Java Set<String> accepts null; categories are valid (non-blank) once added.
      categories.add(value.getCategory() as string);
    }
    return categories;
  }

  addConstraint(newConstraint: Constraint): void {
    if (Constraint.isValid(newConstraint)) {
      this.constraint.push(newConstraint);
      newConstraint.setParent(this);
    }
  }

  /**
   * Adds the Constraint values into this merged Constraints. The Constraint objects
   * are shared, not copied, and now have this object as parent.
   */
  addConstraints(newConstraints: Constraints): void {
    for (const thisConstraint of newConstraints.getConstraint()) {
      this.addConstraint(thisConstraint);
    }
  }

  getConstraints(category: string | null): Constraint[] | null {
    if (category === null || category.trim().length === 0) {
      return null;
    }
    return this.constraint.filter((thisConstraint) => category === thisConstraint.getCategory());
  }

  getTotalNumberOfConstraints(): number {
    return this.constraint.length;
  }

  getNumberOfHoles(): number {
    return this.numberOfHoles;
  }

  setNumberOfHoles(aNumberOfHoles: number): void {
    this.numberOfHoles = aNumberOfHoles;
  }

  getObjectiveDisplayName(): string | null {
    return this.objectiveDisplayName;
  }

  setObjectiveDisplayName(aObjectiveDisplayName: string | null): void {
    this.objectiveDisplayName = aObjectiveDisplayName;
  }

  getObjectiveFunctionName(): string | null {
    return this.objectiveFunctionName;
  }

  setObjectiveFunctionName(objectFunctionName: string | null): void {
    this.objectiveFunctionName = objectFunctionName;
  }

  getConstraintsName(): string | null {
    return this.constraintsName;
  }

  setConstraintsName(aConstraintsName: string | null): void {
    this.constraintsName = aConstraintsName;
  }

  getDimensionType(): LengthType {
    return this.dimensionType;
  }

  setDimensionType(aDimensionType: LengthType): void {
    this.dimensionType = aDimensionType;
  }

  getConstraint(): Constraint[] {
    return this.constraint;
  }

  getLowerBounds(): number[] {
    if (this.lowerBounds === null) {
      this.extractBounds(true);
    }
    return this.lowerBounds as number[];
  }

  getUpperBounds(): number[] {
    if (this.upperBounds === null) {
      this.extractBounds(false);
    }
    return this.upperBounds as number[];
  }

  // Bounds follow the categories (in order of first appearance), then the
  // constraints of each category: not the order of the list if categories alternate.
  private extractBounds(isLowerBounds: boolean): void {
    const bounds = new Array<number>(this.getTotalNumberOfConstraints()).fill(0);
    let idx = 0;
    for (const category of this.getCategories()) {
      for (const thisConstraint of this.getConstraints(category) ?? []) {
        let value = isLowerBounds ? thisConstraint.getLowerBound() : thisConstraint.getUpperBound();
        if (value === null) {
          value = 0.0;
        }
        bounds[idx++] = value;
      }
    }

    if (isLowerBounds) {
      this.lowerBounds = bounds;
    } else {
      this.upperBounds = bounds;
    }
  }

  setLowerBounds(aLowerBounds: number[] | null): void {
    this.validateBounds(aLowerBounds);
    this.lowerBounds = aLowerBounds;
    this.updateBounds(true);
  }

  setUpperBounds(aUpperBounds: number[] | null): void {
    this.validateBounds(aUpperBounds);
    this.upperBounds = aUpperBounds;
    this.updateBounds(false);
  }

  private updateBounds(isLowerBounds: boolean): void {
    let idx = 0;
    const bounds = isLowerBounds ? this.lowerBounds : this.upperBounds;
    for (const category of this.getCategories()) {
      for (const thisConstraint of this.getConstraints(category) ?? []) {
        let value: number | null = null;
        if (bounds !== null) {
          value = bounds[idx++] as number;
        }
        if (isLowerBounds) {
          thisConstraint.setLowerBound(value);
        } else {
          thisConstraint.setUpperBound(value);
        }
      }
    }
  }

  private validateBounds(bounds: number[] | null): void {
    const inputSize = bounds !== null ? bounds.length : 0;
    const expectedSize = this.getTotalNumberOfConstraints();
    if (bounds !== null && inputSize !== expectedSize) {
      throw new DimensionMismatchException(inputSize, expectedSize);
    }
  }
}
