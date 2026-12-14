// Replica of WhistleOptimizationTest.java (optimizationTest, roughCutTest, calibrationTest)
// against fixtures/java/optimization/whistle-optimization-test.json and
// fixtures/java/calibration/whistle-optimization-test-calibration.json: same
// perturbations of the Optimized-D whistle, blowing level 4, default bounds, same
// comparisons with the tolerances of the Java test. For each step:
// - the perturbed start point equals the one of the Java run (1e-12);
// - the Java assertions (tolerances of the test) hold for our final instrument, with the
//   expected values of the fixture;
// - our final instrument and norm are close to the Java ones (tolerances as in
//   ObjectiveFunctionOptimizer.test.ts: the trajectory of BOBYQA differs slightly from
//   Java because the objective is not bit-identical).
// Each step loads a new instrument (setInstrument converts it in place).
// Perturbation, as PerturbedInstrumentOptimization.perturbInstrument (the XML round trip
// is exact): bore length x boreLengthFactor, hole positions x spacingFactor, hole
// diameters x diameterFactor, all in mm before conversion.
//
// roughCutTest is skipped: its first step uses GlobalHolePositionObjectiveFunction, which
// runs DIRECT then BOBYQA (DIRECT is not ported, decision A5).

import { describe, expect, it } from 'vitest';
import type { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { ObjectiveFunctionOptimizer } from '../../src/engine/optimization/ObjectiveFunctionOptimizer.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';
import { buildObjective, expectInstrument, type ObjectiveName } from './studyHelpers.ts';

function perturbedCase(boreLengthFactor: number, spacingFactor: number, diameterFactor: number) {
  const { instrument, tuning } = loadCase('optimized-d');
  const sorted = [...instrument.getBorePoint()].sort((a, b) => a.getBorePosition() - b.getBorePosition());
  const last = sorted[sorted.length - 1]!;
  last.setBorePosition(last.getBorePosition() * boreLengthFactor);
  for (const hole of instrument.getHole()) {
    hole.setBorePosition(hole.getBorePosition() * spacingFactor);
    hole.setDiameter(hole.getDiameter() * diameterFactor);
  }
  return { instrument, tuning };
}

interface StepResult {
  evaluations: number;
  initialNorm: number;
  finalNorm: number;
  finalInstrument: Instrument; // in mm
}

function runStep(
  name: ObjectiveName,
  step: any,
  instrument: Instrument,
  tuning: any,
  air: any,
): StepResult {
  const r = step.result;
  const objective = buildObjective(name, instrument, tuning, air, r.blowingLevel);
  const start = objective.getInitialPoint();
  start.forEach((v, i) => expectClose(v, r.startPoint[i], `startPoint[${i}]`));
  const type = objective.getOptimizerType();
  expect(type).toBe(r.optimizer.type);
  ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, type);
  const result: StepResult = {
    evaluations: objective.getNumberOfEvaluations(),
    initialNorm: ObjectiveFunctionOptimizer.getInitialNorm(),
    finalNorm: ObjectiveFunctionOptimizer.getFinalNorm(),
    finalInstrument: objective.getInstrument()!,
  };
  expectClose(result.initialNorm, r.initialNorm, 'initialNorm', 1e-12);
  // Not bit-identical to Java (see above). Measured: see docs/taches/phase4-optimiseur-calibration.md.
  expectClose(result.finalNorm, r.finalNorm, 'finalNorm', 1e-8);
  expect(Math.abs(result.evaluations - r.evaluations) / r.evaluations, 'evaluations').toBeLessThan(0.25);
  expectInstrument(result.finalInstrument, r.finalInstrumentMetres, 'final instrument (m)', 1e-4);
  result.finalInstrument.convertToLengthType();
  expectInstrument(result.finalInstrument, r.finalInstrument, 'final instrument (mm)', 1e-4);
  return result;
}

/** The checks of the Java test: |expected - actual| <= delta, with the expected values of the fixture. */
function expectJavaChecks(checks: any[], actualByName: (name: string) => number | undefined): void {
  for (const check of checks) {
    const actual = actualByName(check.name);
    if (actual === undefined) continue; // check of the Java replica without counterpart here
    // Our value is close to the Java one...
    expect(Math.abs(actual - check.actual), `${check.name}: ours ${actual}, Java ${check.actual}`).toBeLessThan(
      Math.max(1e-3 * Math.abs(check.actual), 1e-4),
    );
    // ... and the assertion of the test holds when the Java one holds.
    if (check.pass && !check.name.includes('not asserted')) {
      expect(
        Math.abs(check.expected - actual) <= check.delta,
        `${check.name}: expected ${check.expected} +- ${check.delta}, ours ${actual}`,
      ).toBe(true);
    }
  }
}

function actualFromInstrument(instrument: Instrument): (name: string) => number | undefined {
  const sortedBore = [...instrument.getBorePoint()].sort((a, b) => a.getBorePosition() - b.getBorePosition());
  const holes = [...instrument.getHole()].sort((a, b) => a.getBorePosition() - b.getBorePosition());
  return (name) => {
    if (name === 'Stopper position') return sortedBore[0]!.getBorePosition();
    if (name.startsWith('Bore length')) return sortedBore[sortedBore.length - 1]!.getBorePosition();
    const m = /^Hole (\d+) (size|position)$/.exec(name);
    if (m) {
      const hole = holes[Number(m[1]) - 1]!;
      return m[2] === 'size' ? hole.getDiameter() : hole.getBorePosition();
    }
    if (name === 'Beta') return instrument.getMouthpiece()!.getBeta()!;
    if (name === 'Window height') return instrument.getMouthpiece()!.getFipple()!.getWindowHeight()!;
    return undefined;
  };
}

describe('WhistleOptimizationTest: optimizationTest', () => {
  const data = loadFixture('optimization/whistle-optimization-test.json');
  const air = data.header.air.find((a: any) => a.id === 'blown');
  const test = data.tests.find((t: any) => t.test === 'optimizationTest');
  const names: ObjectiveName[] = [
    'HoleObjectiveFunction',
    'HoleObjectiveFunction',
    'HoleObjectiveFunction',
    'HoleSizeObjectiveFunction',
  ];
  const perturbations = [[1, 1, 1], ...test.steps.slice(1).map((s: any) => s.perturbation)];
  const finalNorms: number[] = [];

  test.steps.forEach((step: any, i: number) => {
    it(step.description, () => {
      const p = perturbations[i];
      const { instrument, tuning } = perturbedCase(p[0], p[1], p[2]);
      const result = runStep(names[i]!, step, instrument, tuning, air);
      finalNorms[i] = result.finalNorm;

      // Comparisons with the original instrument (mm, expected values of the fixture),
      // tolerance of the test.
      expectJavaChecks(step.comparison.checks, actualFromInstrument(result.finalInstrument));
      const norm = step.normAssertion.checks[0];
      const ratio = i === 0 ? result.finalNorm / result.initialNorm : result.finalNorm / (finalNorms[0] ?? NaN);
      expect(Math.abs(norm.expected - ratio) <= norm.delta, `${norm.name}: ${ratio}`).toBe(true);
    }, 600_000);
  });
});

describe('WhistleOptimizationTest: roughCutTest', () => {
  it.skip('GlobalHolePositionObjectiveFunction needs DIRECT (not ported, decision A5), then HoleObjectiveFunction', () => {});
});

describe('WhistleOptimizationTest: calibrationTest', () => {
  const data = loadFixture('calibration/whistle-optimization-test-calibration.json');
  const air = data.header.air.find((a: any) => a.id === 'blown');
  const step = data.tests[0].steps[0];

  it(step.description, () => {
    const { instrument, tuning } = perturbedCase(1, 1, 1);
    const result = runStep('WhistleCalibrationObjectiveFunction', step, instrument, tuning, air);
    expectJavaChecks(step.comparison.checks, actualFromInstrument(result.finalInstrument));
    const norm = step.normAssertion.checks[0];
    expect(Math.abs(norm.expected - result.finalNorm) <= norm.delta, `${norm.name}: ${result.finalNorm}`).toBe(true);
    // The expected values set by the test on the original.
    expect(step.expectedFromTest).toEqual({ windowHeight: 2.75, beta: 0.385 });
  }, 600_000);
});
