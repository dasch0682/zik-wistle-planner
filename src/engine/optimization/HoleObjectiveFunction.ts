/**
 * Optimization objective function for hole positions and diameters:
 * - Position of end of bore,
 * - For each hole, spacing to next hole, ending with spacing from last hole to
 *   end of bore.
 * - For each hole, hole diameter.
 *
 * @author Edward Kort, Burton Patkau
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/optimization/HoleObjectiveFunction.java.
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import type { InstrumentCalculator } from '../modelling/InstrumentCalculator.ts';
import type { Tuning } from '../note/Tuning.ts';
import type { BoreLengthAdjustmentType } from './BoreLengthAdjustmentInterface.ts';
import { HolePositionObjectiveFunction } from './HolePositionObjectiveFunction.ts';
import { HoleSizeObjectiveFunction } from './HoleSizeObjectiveFunction.ts';
import { MergedObjectiveFunction } from './MergedObjectiveFunction.ts';

export class HoleObjectiveFunction extends MergedObjectiveFunction {
  static readonly DISPLAY_NAME = 'Hole position and size optimizer';

  // Java has two constructors; the adjustment mode defaults to PRESERVE_TAPER.
  constructor(
    aCalculator: InstrumentCalculator,
    tuning: Tuning,
    aEvaluator: EvaluatorInterface,
    preserveBell: BoreLengthAdjustmentType = 'PRESERVE_TAPER',
  ) {
    super(aCalculator, tuning, aEvaluator);
    this.components = [
      new HolePositionObjectiveFunction(aCalculator, tuning, aEvaluator, preserveBell),
      new HoleSizeObjectiveFunction(aCalculator, tuning, aEvaluator),
    ];
    this.optimizerType = 'BOBYQAOptimizer'; // MultivariateOptimizer
    this.sumDimensions();
    this.maxEvaluations = 20000 + (this.getNrDimensions() - 1) * 5000;
    this.constraints.setObjectiveDisplayName(HoleObjectiveFunction.DISPLAY_NAME);
    this.constraints.setObjectiveFunctionName('HoleObjectiveFunction');
    this.constraints.setConstraintsName('Default');
  }
}
