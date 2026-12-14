// Test helper (not engine code): wiring of an objective function as in
// docs/fixtures.md (WhistleStudyModel.getObjectiveFunction: blown air, LinearV tuner,
// default bounds), for the six whistle objective functions. Every call loads a new
// instrument, because setInstrument and setGeometryPoint change it in place.

import { expect } from 'vitest';
import type { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import type { EvaluatorInterface } from '../../src/engine/modelling/EvaluatorInterface.ts';
import { FmaxEvaluator } from '../../src/engine/modelling/FmaxEvaluator.ts';
import { FminEvaluator } from '../../src/engine/modelling/FminEvaluator.ts';
import { FminmaxEvaluator } from '../../src/engine/modelling/FminmaxEvaluator.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import type { Tuning } from '../../src/engine/note/Tuning.ts';
import type { BaseObjectiveFunction } from '../../src/engine/optimization/BaseObjectiveFunction.ts';
import { BetaObjectiveFunction } from '../../src/engine/optimization/BetaObjectiveFunction.ts';
import { HoleObjectiveFunction } from '../../src/engine/optimization/HoleObjectiveFunction.ts';
import { HolePositionObjectiveFunction } from '../../src/engine/optimization/HolePositionObjectiveFunction.ts';
import { HoleSizeObjectiveFunction } from '../../src/engine/optimization/HoleSizeObjectiveFunction.ts';
import { WhistleCalibrationObjectiveFunction } from '../../src/engine/optimization/WhistleCalibrationObjectiveFunction.ts';
import { WindowHeightObjectiveFunction } from '../../src/engine/optimization/WindowHeightObjectiveFunction.ts';
import {
  getWhistleCalibrationDefaultBounds,
  getWhistleDefaultBounds,
  type WhistleCalibrationObjectiveName,
  type WhistleHoleObjectiveName,
} from '../../src/engine/optimization/whistleDefaults.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose } from '../support/fixtures.ts';

export type ObjectiveName = WhistleHoleObjectiveName | WhistleCalibrationObjectiveName;

/** Same order of calls as StudyModel.initializeTuner / getObjectiveFunction. */
export function buildObjective(
  name: ObjectiveName,
  instrument: Instrument,
  tuning: Tuning,
  air: any,
  blowingLevel = 5,
): BaseObjectiveFunction {
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(
    new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2),
  );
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
  let bounds;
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
  if (
    name === 'WindowHeightObjectiveFunction' ||
    name === 'BetaObjectiveFunction' ||
    name === 'WhistleCalibrationObjectiveFunction'
  ) {
    bounds = getWhistleCalibrationDefaultBounds(name);
  } else {
    bounds = getWhistleDefaultBounds(name, instrument.getHole().length);
  }
  objective.setLowerBounds(bounds.lowerBound);
  objective.setUpperBounds(bounds.upperBound);
  return objective;
}

export function expectArray(actual: number[], expected: number[], label: string, relTol?: number): void {
  expect(actual, label).toHaveLength(expected.length);
  expected.forEach((value, i) => expectClose(actual[i]!, value, `${label}[${i}]`, relTol));
}

/** Values within an absolute tolerance (for results of an optimizer, see ObjectiveFunctionOptimizer.test.ts). */
export function expectNear(actual: number[], expected: number[], absTol: number, label: string): void {
  expect(actual, label).toHaveLength(expected.length);
  expected.forEach((value, i) => {
    const diff = Math.abs((actual[i] as number) - value);
    expect(diff <= absTol, `${label}[${i}]: got ${actual[i]}, Java ${value}, difference ${diff}`).toBe(true);
  });
}

/** Instrument against the `geometry` object of the fixtures (bore point names are not compared). */
export function expectInstrument(instrument: Instrument, expected: any, label: string, relTol?: number): void {
  const fipple = instrument.getMouthpiece()!.getFipple()!;
  expectClose(fipple.getWindowHeight()!, expected.windowHeight, `${label} windowHeight`, relTol);
  expectClose(instrument.getMouthpiece()!.getBeta()!, expected.beta, `${label} beta`, relTol);
  const borePoints = instrument.getBorePoint();
  expect(borePoints, `${label} bore points`).toHaveLength(expected.borePoint.length);
  expected.borePoint.forEach((bp: any, i: number) => {
    expectClose(borePoints[i]!.getBorePosition(), bp.borePosition, `${label} bore ${i} position`, relTol);
    expectClose(borePoints[i]!.getBoreDiameter(), bp.boreDiameter, `${label} bore ${i} diameter`, relTol);
  });
  const holes = instrument.getHole();
  expect(holes, `${label} holes`).toHaveLength(expected.hole.length);
  expected.hole.forEach((h: any, i: number) => {
    expect(holes[i]!.getName(), `${label} hole ${i} name`).toBe(h.name);
    expectClose(holes[i]!.getBorePosition(), h.borePosition, `${label} hole ${i} position`, relTol);
    expectClose(holes[i]!.getDiameter(), h.diameter, `${label} hole ${i} diameter`, relTol);
    expectClose(holes[i]!.getHeight(), h.height, `${label} hole ${i} height`, relTol);
  });
}
