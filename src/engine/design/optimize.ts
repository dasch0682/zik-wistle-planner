// Facade of the hole optimization, for the interface (and a Web Worker): one call from a
// Design (mm) to an optimized Design (mm). Wiring after WhistleStudyModel.getObjectiveFunction
// and StudyModel.optimizeInstrument (WIDesigner, https://github.com/edwardkort/WWIDesigner,
// commit 786ca5b, com/wwidesigner/gui/).
// Java notice: Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
// @author Burton Patkau
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Optimization weights: each note keeps the weight of its fingering (Fingering.getOptimizationWeight:
// unset = 1, negative = 0, weight 0 = note ignored by the norm); nothing else to do here.
// Not ported: global optimizers (DIRECT, decision A5), preferredOptimizerType, hole grouping.

import type { Design } from './design.ts';
import { predictTuning, type PredictedNote } from './predictTuning.ts';
import {
  getWhistleDefaultBounds,
  type WhistleBoundProfile,
  type WhistleBounds,
  type WhistleHoleObjectiveName,
} from '../optimization/whistleDefaults.ts';
import { buildObjective, checkInputs, instrumentToDesign, resolveOptions, RunError, runStudy, type RunOptions } from './study.ts';

/**
 * What to optimize, as in the Java menu: 'size' = "Hole Size" (diameters), 'position' =
 * "Hole Spacing" (bore length and gaps, bore adjusted with PRESERVE_TAPER),
 * 'both' = "Hole Size+Spacing".
 */
export type HoleOptimizerMode = 'size' | 'position' | 'both';

const FUNCTION_OF_MODE: Record<HoleOptimizerMode, WhistleHoleObjectiveName> = {
  size: 'HoleSizeObjectiveFunction',
  position: 'HolePositionObjectiveFunction',
  both: 'HoleObjectiveFunction',
};

export interface OptimizeHolesOptions extends RunOptions {
  mode: HoleOptimizerMode;
  /**
   * Bounds in mm, in the layout of the Java objective function: 'size': n diameters;
   * 'position': bore length then n gaps (blade side first, last gap = last hole to foot);
   * 'both': bore length, n gaps, then n diameters. Default: the `profile` bounds.
   */
  bounds?: WhistleBounds;
  /** Default bounds when `bounds` is absent. Default 'lowWhistle' (decision A3). */
  profile?: WhistleBoundProfile;
  /** Overrides the optimizer's limit of evaluations. */
  maxEvaluations?: number;
}

export interface OptimizeHolesResult {
  /** The optimized design, mm; the original one if cancelled or failed. */
  design: Design;
  succeeded: boolean;
  cancelled: boolean;
  /** Weighted sum of squared cent errors at the start point (clamped into the bounds) and at the end. */
  initialNorm: number;
  finalNorm: number;
  evaluations: number;
  /** Predicted tuning of the design given and of the optimized one, same air and level. */
  before: PredictedNote[];
  after: PredictedNote[];
  /** Bounds used, mm. */
  bounds: WhistleBounds;
}

const MM_TO_M = 0.001;

/** Bounds of the profile, in mm (the Java function takes metres). */
export function defaultHoleBounds(mode: HoleOptimizerMode, numberOfHoles: number, profile: WhistleBoundProfile = 'lowWhistle'): WhistleBounds {
  const m = getWhistleDefaultBounds(FUNCTION_OF_MODE[mode], numberOfHoles, profile);
  return { lowerBound: m.lowerBound.map((v) => v / MM_TO_M), upperBound: m.upperBound.map((v) => v / MM_TO_M) };
}

/**
 * Optimizes the holes of `design` so that the predicted notes approach the targets,
 * weighted by the optimization weight of each note. Throws DesignError for an invalid
 * design or air, RangeError for a bad blowing level or bounds. A start point outside the
 * bounds is moved into them by the Java before the first evaluation (getInitialPoint).
 */
export function optimizeHoles(design: Design, options: OptimizeHolesOptions): OptimizeHolesResult {
  const { air, blowingLevel } = resolveOptions(options);
  checkInputs(design, air, blowingLevel);
  const name = FUNCTION_OF_MODE[options.mode];
  const { objective } = buildObjective(name, design, air, blowingLevel);

  const bounds = options.bounds ?? defaultHoleBounds(options.mode, design.holes.length, options.profile);
  if (
    bounds.lowerBound.length !== objective.getNrDimensions() ||
    bounds.upperBound.length !== objective.getNrDimensions() ||
    bounds.lowerBound.some((v, i) => !(v < bounds.upperBound[i]!))
  ) {
    throw new RunError('bounds', `Bounds must give ${objective.getNrDimensions()} values, lower below upper`);
  }
  // The default bounds are exact metres in whistleDefaults; avoid the mm round trip for them.
  const metres =
    options.bounds === undefined
      ? getWhistleDefaultBounds(name, design.holes.length, options.profile ?? 'lowWhistle')
      : {
          lowerBound: bounds.lowerBound.map((v) => v * MM_TO_M),
          upperBound: bounds.upperBound.map((v) => v * MM_TO_M),
        };
  objective.setLowerBounds(metres.lowerBound);
  objective.setUpperBounds(metres.upperBound);
  if (options.maxEvaluations !== undefined) objective.setMaxEvaluations(options.maxEvaluations);

  const before = predictTuning(design, air, blowingLevel);
  const outcome = runStudy(objective, options);
  const usable = outcome.succeeded && !outcome.cancelled;
  const optimized = usable ? instrumentToDesign(objective.getInstrument()!, design) : design;
  return {
    design: optimized,
    succeeded: usable,
    cancelled: outcome.cancelled,
    initialNorm: outcome.initialNorm,
    finalNorm: usable ? outcome.finalNorm : outcome.initialNorm,
    evaluations: outcome.evaluations,
    before,
    after: usable ? predictTuning(optimized, air, blowingLevel) : before,
    bounds,
  };
}
