// Shared wiring of the optimization and calibration facades, after
// WhistleStudyModel.getObjectiveFunction and StudyModel.initializeTuner (WIDesigner,
// https://github.com/edwardkort/WWIDesigner, commit 786ca5b, com/wwidesigner/gui/).
// Java notice: Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
// @author Burton Patkau
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// No DOM, no Node: runs in a Web Worker.

import { Instrument } from '../geometry/Instrument.ts';
import { CentDeviationEvaluator } from '../modelling/CentDeviationEvaluator.ts';
import type { EvaluatorInterface } from '../modelling/EvaluatorInterface.ts';
import { FmaxEvaluator } from '../modelling/FmaxEvaluator.ts';
import { FminEvaluator } from '../modelling/FminEvaluator.ts';
import { FminmaxEvaluator } from '../modelling/FminmaxEvaluator.ts';
import { LinearVInstrumentTuner } from '../modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../modelling/WhistleCalculator.ts';
import type { BaseObjectiveFunction } from '../optimization/BaseObjectiveFunction.ts';
import { BetaObjectiveFunction } from '../optimization/BetaObjectiveFunction.ts';
import { HoleObjectiveFunction } from '../optimization/HoleObjectiveFunction.ts';
import { HolePositionObjectiveFunction } from '../optimization/HolePositionObjectiveFunction.ts';
import { HoleSizeObjectiveFunction } from '../optimization/HoleSizeObjectiveFunction.ts';
import { ObjectiveFunctionOptimizer } from '../optimization/ObjectiveFunctionOptimizer.ts';
import { WhistleCalibrationObjectiveFunction } from '../optimization/WhistleCalibrationObjectiveFunction.ts';
import { WindowHeightObjectiveFunction } from '../optimization/WindowHeightObjectiveFunction.ts';
import { PhysicalParameters } from '../util/PhysicalParameters.ts';
import { validateDesign, type Design } from './design.ts';
import { DesignError, toInstrument, toTuning, validateAir } from './predictTuning.ts';
import { BLOWING_LEVEL, PROVISIONAL_AIR, type Air } from './provisional.ts';

/** Progress of a run, sent every `progressEvery` evaluations. */
export interface Progress {
  /** Evaluations of the error norm done so far. */
  evaluations: number;
  /** Limit of evaluations of the optimizer. */
  maxEvaluations: number;
  /** Norm of the last point evaluated. */
  norm: number;
  /** Lowest norm seen so far. */
  bestNorm: number;
}

export interface RunOptions {
  /** Air in the bore. Default: the player's breath (PROVISIONAL_AIR). */
  air?: Air;
  /** LinearV blowing level, integer 0 to 10. Default 5. */
  blowingLevel?: number;
  /** Called every `progressEvery` evaluations (default 25). */
  onProgress?: (progress: Progress) => void;
  progressEvery?: number;
  /**
   * Polled before each evaluation; true stops the run. A Worker runs the optimizer
   * synchronously and cannot read messages meanwhile: read a SharedArrayBuffer flag here,
   * or call Worker.terminate() instead.
   */
  shouldCancel?: () => boolean;
}

/** Machine-readable cause of a RunError, translated by the interface. */
export type RunErrorCode = 'blowingLevel' | 'bounds' | 'measures';

/** RangeError of the optimization and calibration facades, with a code for the interface. */
export class RunError extends RangeError {
  readonly code: RunErrorCode;

  constructor(code: RunErrorCode, message: string) {
    super(message);
    this.name = 'RunError';
    this.code = code;
  }
}

/** Thrown inside the optimizer to stop it; never escapes the facades. */
class CancelledError extends Error {
  constructor() {
    super('cancelled');
    this.name = 'CancelledError';
  }
}

export interface StudyOutcome {
  succeeded: boolean;
  cancelled: boolean;
  initialNorm: number;
  finalNorm: number;
  evaluations: number;
  /** The exception the optimizer ended on (TooManyEvaluationsException counts as success). */
  lastException: unknown;
}

export function checkInputs(design: Design, air: Air, blowingLevel: number): void {
  if (!Number.isInteger(blowingLevel) || blowingLevel < 0 || blowingLevel > 10) {
    throw new RunError('blowingLevel', `Blowing level must be an integer from 0 to 10: ${blowingLevel}`);
  }
  const issues = [...validateDesign(design), ...validateAir(air)];
  if (issues.length > 0) throw new DesignError(issues);
}

/** Defaults of the air and the blowing level. */
export function resolveOptions(options: RunOptions): { air: Air; blowingLevel: number } {
  return { air: options.air ?? PROVISIONAL_AIR, blowingLevel: options.blowingLevel ?? BLOWING_LEVEL };
}

export type StudyFunction =
  | 'HoleSizeObjectiveFunction'
  | 'HolePositionObjectiveFunction'
  | 'HoleObjectiveFunction'
  | 'WindowHeightObjectiveFunction'
  | 'BetaObjectiveFunction'
  | 'WhistleCalibrationObjectiveFunction';

/**
 * Builds the objective function as WhistleStudyModel.getObjectiveFunction does: the
 * calculator takes the instrument (converted to metres in place), the tuner takes the
 * air, the evaluator is chosen by the function. The bounds are set by the caller, in metres.
 * Hole position uses PRESERVE_TAPER, as the Java for "Hole Spacing" (l. 400-408).
 */
export function buildObjective(
  name: StudyFunction,
  design: Design,
  air: Air,
  blowingLevel: number,
): { objective: BaseObjectiveFunction; instrument: Instrument } {
  const instrument = toInstrument(design);
  const tuning = toTuning(design);
  const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(params);
  calculator.setInstrument(instrument);
  const tuner = new LinearVInstrumentTuner(blowingLevel);
  tuner.setParams(calculator.getPhysicalParameters()!);

  let evaluator: EvaluatorInterface;
  switch (name) {
    case 'WindowHeightObjectiveFunction':
      evaluator = new FmaxEvaluator(calculator, tuner);
      break;
    case 'BetaObjectiveFunction':
      evaluator = new FminEvaluator(calculator, tuner);
      break;
    case 'WhistleCalibrationObjectiveFunction':
      evaluator = new FminmaxEvaluator(calculator, tuner);
      break;
    default:
      evaluator = new CentDeviationEvaluator(calculator, tuner);
  }
  let objective: BaseObjectiveFunction;
  switch (name) {
    case 'HoleSizeObjectiveFunction':
      objective = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
      break;
    case 'HolePositionObjectiveFunction':
      objective = new HolePositionObjectiveFunction(calculator, tuning, evaluator, 'PRESERVE_TAPER');
      break;
    case 'HoleObjectiveFunction':
      objective = new HoleObjectiveFunction(calculator, tuning, evaluator);
      break;
    case 'WindowHeightObjectiveFunction':
      objective = new WindowHeightObjectiveFunction(calculator, tuning, evaluator);
      break;
    case 'BetaObjectiveFunction':
      objective = new BetaObjectiveFunction(calculator, tuning, evaluator);
      break;
    case 'WhistleCalibrationObjectiveFunction':
      objective = new WhistleCalibrationObjectiveFunction(calculator, tuning, evaluator);
      break;
  }
  return { objective, instrument };
}

/**
 * Runs StudyModel.optimizeInstrument on a built objective: same optimizer choice
 * (objective.getOptimizerType()), same statistics. Progress and cancellation hook the
 * objective's value(); Java has no progress callback.
 * Not ported: preferredOptimizerType (DIRECT/CMA-ES, decision A5).
 */
export function runStudy(objective: BaseObjectiveFunction, options: RunOptions): StudyOutcome {
  let best = Infinity;
  const every = Math.max(1, options.progressEvery ?? 25);
  const original = objective.value.bind(objective);
  objective.value = (point: number[] | number): number => {
    if (options.shouldCancel?.()) throw new CancelledError();
    const norm = original(point);
    if (norm < best) best = norm;
    const done = objective.getNumberOfEvaluations();
    if (options.onProgress && done % every === 0) {
      options.onProgress({ evaluations: done, maxEvaluations: objective.getMaxEvaluations(), norm, bestNorm: best });
    }
    return norm;
  };

  const succeeded = ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, objective.getOptimizerType());
  const lastException = ObjectiveFunctionOptimizer.getLastException();
  return {
    succeeded,
    cancelled: lastException instanceof CancelledError,
    initialNorm: ObjectiveFunctionOptimizer.getInitialNorm(),
    finalNorm: ObjectiveFunctionOptimizer.getFinalNorm(),
    evaluations: objective.getNumberOfEvaluations(),
    lastException,
  };
}

/** Back to mm, then to a Design. Bore points and holes keep their order. */
export function instrumentToDesign(instrument: Instrument, base: Design): Design {
  instrument.convertToLengthType();
  const mouthpiece = instrument.getMouthpiece()!;
  const fipple = mouthpiece.getFipple()!;
  return {
    ...base,
    window: { length: fipple.getWindowLength(), width: fipple.getWindowWidth(), height: fipple.getWindowHeight()! },
    beta: mouthpiece.getBeta()!,
    bore: instrument.getBorePoint().map((p) => ({ position: p.getBorePosition(), diameter: p.getBoreDiameter() })),
    holes: instrument
      .getHole()
      .map((h) => ({ position: h.getBorePosition(), diameter: h.getDiameter(), height: h.getHeight() })),
  };
}
