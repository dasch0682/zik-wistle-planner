/**
 * Abstract class for classes that merge multiple ObjectiveFunctions into a single
 * objective function. The number of geometry dimensions is the sum of the
 * dimensions of the individual classes. The geometry dimensions of the individual
 * ObjectiveFunctions must be independent.
 *
 * @author Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/MergedObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import { BaseObjectiveFunction } from './BaseObjectiveFunction.ts';
import { DimensionMismatchException } from './DimensionMismatchException.ts';

export abstract class MergedObjectiveFunction extends BaseObjectiveFunction {
  // Java: package-private, assigned by the derived class before sumDimensions().
  protected components: BaseObjectiveFunction[] = [];

  constructor(aCalculator: InstrumentCalculator, tuning: Tuning, aEvaluator: EvaluatorInterface) {
    super(aCalculator, tuning, aEvaluator);
  }

  /**
   * Function to calculate the dimensions of the merged class, and pull any specific
   * bounds from the components. Derived classes must call this function at the end
   * of their constructor, after initializing this.components.
   */
  protected sumDimensions(): void {
    this.nrDimensions = 0;
    for (const component of this.components) {
      this.nrDimensions += component.getNrDimensions();
    }

    if (this.nrDimensions === 1 && this.optimizerType === 'BOBYQAOptimizer') {
      // BOBYQA doesn't support single dimension.
      this.optimizerType = 'CMAESOptimizer';
    }

    this.setDefaultConstraints();
  }

  getGeometryPoint(): number[] {
    const point = new Array<number>(this.nrDimensions).fill(0);
    let i = 0; // Index into point.
    for (const component of this.components) {
      for (const x of component.getGeometryPoint()) {
        point[i++] = x;
      }
    }
    return point;
  }

  setGeometryPoint(point: number[]): void {
    if (point.length !== this.nrDimensions) {
      throw new DimensionMismatchException(point.length, this.nrDimensions);
    }
    let i = 0; // Index into point.
    for (const component of this.components) {
      const subPoint = new Array<number>(component.getNrDimensions()).fill(0);
      for (let j = 0; j < component.getNrDimensions(); j++) {
        subPoint[j] = point[i++] as number;
      }
      component.setGeometryPoint(subPoint);
    }
  }

  override setLowerBounds(aLowerBounds: number[]): void {
    super.setLowerBounds(aLowerBounds);
    // Copy the lower bounds to the component ObjectiveFunctions.
    let i = 0; // Index into point.
    for (const component of this.components) {
      const subPoint = new Array<number>(component.getNrDimensions()).fill(0);
      for (let j = 0; j < component.getNrDimensions(); j++) {
        subPoint[j] = aLowerBounds[i++] as number;
      }
      component.setLowerBounds(subPoint);
    }
  }

  override setUpperBounds(aUpperBounds: number[]): void {
    super.setUpperBounds(aUpperBounds);
    // Copy the upper bounds to the component ObjectiveFunctions.
    let i = 0; // Index into point.
    for (const component of this.components) {
      const subPoint = new Array<number>(component.getNrDimensions()).fill(0);
      for (let j = 0; j < component.getNrDimensions(); j++) {
        subPoint[j] = aUpperBounds[i++] as number;
      }
      component.setUpperBounds(subPoint);
    }
  }

  protected setDefaultConstraints(): void {
    for (const component of this.components) {
      this.constraints.addConstraints(component.getConstraints());
    }
    const instrument = this.calculator.getInstrument();
    if (instrument === null) {
      throw new Error('The calculator has no instrument');
    }
    this.constraints.setNumberOfHoles(instrument.getHole().length);
  }
}
