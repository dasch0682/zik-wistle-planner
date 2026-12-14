// Facade of the calibration from measured playing ranges, for the interface (and a Web
// Worker). Wiring after WhistleStudyModel.getObjectiveFunction (WIDesigner,
// https://github.com/edwardkort/WWIDesigner, commit 786ca5b, com/wwidesigner/gui/).
// Java notice: Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
// @author Burton Patkau
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Window height is fitted on the measured fmax (FmaxEvaluator), beta on the measured fmin
// (FminEvaluator), both on fmin and fmax (FminmaxEvaluator). The measured frequencies
// replace frequencyMin / frequencyMax of the design's notes. In window and beta modes a note without
// measure gives no error. In combined mode (FminmaxEvaluator, as in Java) a note with neither fmin nor
// fmax is compared with its target `frequency`.

import type { Design } from './design.ts';
import { predictTuning, type PredictedNote } from './predictTuning.ts';
import { getWhistleCalibrationDefaultBounds, type WhistleBounds } from '../optimization/whistleDefaults.ts';
import { buildObjective, checkInputs, instrumentToDesign, resolveOptions, RunError, runStudy, type RunOptions } from './study.ts';

/**
 * 'window' = window height only, 'beta' = beta only, 'both' = "Whistle Calibrator".
 * The Java menu (WhistleStudyModel, addSub) offers only the combined calibrator; the two
 * single modes are objective functions of the Java code used here directly, not menu entries.
 */
export type CalibrationMode = 'window' | 'beta' | 'both';

const FUNCTION_OF_MODE = {
  window: 'WindowHeightObjectiveFunction',
  beta: 'BetaObjectiveFunction',
  both: 'WhistleCalibrationObjectiveFunction',
} as const;

/** Measured limits of one note, Hz, aligned with `design.tuning`. null or absent: not measured. */
export interface MeasuredNote {
  fmin?: number | null;
  fmax?: number | null;
}

export interface CalibrateOptions extends RunOptions {
  mode: CalibrationMode;
  /** One entry per note of `design.tuning`. */
  measured: readonly MeasuredNote[];
  /**
   * Bounds in the Java layout: window height in mm and/or beta (dimensionless); 'both':
   * [window height, beta]. Default: the Java defaults (0.1 to 20 mm; 0.2 to 1.0).
   */
  bounds?: WhistleBounds;
  maxEvaluations?: number;
}

export interface CalibrateResult {
  /** The calibrated design (window height in mm, beta); the original one if cancelled or failed. */
  design: Design;
  windowHeight: number;
  beta: number;
  succeeded: boolean;
  cancelled: boolean;
  initialNorm: number;
  finalNorm: number;
  evaluations: number;
  before: PredictedNote[];
  after: PredictedNote[];
  bounds: WhistleBounds;
}

/** Default bounds in mm for the window height, as is for beta. */
export function defaultCalibrationBounds(mode: CalibrationMode): WhistleBounds {
  const m = getWhistleCalibrationDefaultBounds(FUNCTION_OF_MODE[mode]);
  return mode === 'beta'
    ? m
    : {
        lowerBound: m.lowerBound.map((v, i) => (i === 0 ? v / 0.001 : v)),
        upperBound: m.upperBound.map((v, i) => (i === 0 ? v / 0.001 : v)),
      };
}

/**
 * Fits the window height and/or beta to the measured limits. Throws DesignError,
 * RangeError (blowing level, bounds, number of measures). Notes without the needed
 * measure do not count (error 0, or the Java fallback of the evaluator).
 */
export function calibrate(design: Design, options: CalibrateOptions): CalibrateResult {
  const { air, blowingLevel } = resolveOptions(options);
  checkInputs(design, air, blowingLevel);
  if (options.measured.length !== design.tuning.length) {
    throw new RunError('measures', `Expected ${design.tuning.length} measures, got ${options.measured.length}`);
  }
  const measuredDesign: Design = {
    ...design,
    tuning: design.tuning.map((note, i) => ({
      ...note,
      frequencyMin: options.measured[i]!.fmin ?? null,
      frequencyMax: options.measured[i]!.fmax ?? null,
    })),
  };
  const name = FUNCTION_OF_MODE[options.mode];
  const { objective } = buildObjective(name, measuredDesign, air, blowingLevel);

  const bounds = options.bounds ?? defaultCalibrationBounds(options.mode);
  if (
    bounds.lowerBound.length !== objective.getNrDimensions() ||
    bounds.upperBound.length !== objective.getNrDimensions() ||
    bounds.lowerBound.some((v, i) => !(v < bounds.upperBound[i]!))
  ) {
    throw new RunError('bounds', `Bounds must give ${objective.getNrDimensions()} values, lower below upper`);
  }
  const metres =
    options.bounds === undefined
      ? getWhistleCalibrationDefaultBounds(name)
      : {
          lowerBound: bounds.lowerBound.map((v, i) => (options.mode === 'beta' || i > 0 ? v : v * 0.001)),
          upperBound: bounds.upperBound.map((v, i) => (options.mode === 'beta' || i > 0 ? v : v * 0.001)),
        };
  objective.setLowerBounds(metres.lowerBound);
  objective.setUpperBounds(metres.upperBound);
  if (options.maxEvaluations !== undefined) objective.setMaxEvaluations(options.maxEvaluations);

  const outcome = runStudy(objective, options);
  const usable = outcome.succeeded && !outcome.cancelled;
  // Only window height and beta change; notes keep the design's own limits (not the measures).
  const calibrated = usable ? instrumentToDesign(objective.getInstrument()!, design) : design;
  return {
    design: calibrated,
    windowHeight: calibrated.window.height,
    beta: calibrated.beta,
    succeeded: usable,
    cancelled: outcome.cancelled,
    initialNorm: outcome.initialNorm,
    finalNorm: usable ? outcome.finalNorm : outcome.initialNorm,
    evaluations: outcome.evaluations,
    before: predictTuning(design, air, blowingLevel),
    after: predictTuning(calibrated, air, blowingLevel),
    bounds,
  };
}
