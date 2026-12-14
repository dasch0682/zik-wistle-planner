// ObjectiveFunctionOptimizer (BOBYQA and Brent branches) against the part `optimization`
// of the 12 fixtures optimization/<case>-<hole function>.json and
// calibration/<case>-<calibration function>.json: evaluation count, start and final point,
// start and final norm, final error vector, final instrument (metres and mm). Each case
// loads a new instrument (setInstrument converts it to metres in place).
//
// Tolerances (measured 2026-12-14, docs/taches/phase4-optimiseur-calibration.md). The
// evaluation fixtures pass at 1e-12 but the objective is not bit-identical to Java: the
// initial norm differs by 3e-15 to 1.3e-14 (relative) before any optimizer step. Probable
// cause: the Java chain uses commons-math3 FastMath for tanh and tan
// (DefaultHoleCalculator l. 227, 250), log (Tube l. 202, Note l. 120) and sin, cos, sinh,
// cosh (via Complex), where we use V8 Math; results may differ in the last bits. exp and
// pow are java.lang.Math in Java (PhysicalParameters l. 130-187). Not proven bit by bit. BOBYQA (bit-identical to Java on
// pure arithmetic, tests/math/BOBYQAOptimizer.test.ts) and Brent compare values, so such
// a difference moves the trajectory. Consequences:
// - Brent (1 variable): same number of evaluations in the 4 cases; final point within
//   1.5e-12 relative.
// - BOBYQA: the evaluation count differs (measured -17 % to +16 %); final norm within
//   1.9e-12 relative; final point within 4.1e-8 (m, or beta); the optimum is the same.
// The default tolerance 1e-12 is kept for everything computed before the optimizer.
// WhistleOptimizationTest is in whistleOptimizationTest.test.ts.

import { describe, expect, it } from 'vitest';
import { BaseObjectiveFunction } from '../../src/engine/optimization/BaseObjectiveFunction.ts';
import {
  ObjectiveFunctionOptimizer,
  UnsupportedOptimizerException,
  ZeroException,
} from '../../src/engine/optimization/ObjectiveFunctionOptimizer.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';
import { buildObjective, expectArray, expectInstrument, expectNear, type ObjectiveName } from './studyHelpers.ts';

const holeNames: ObjectiveName[] = [
  'HolePositionObjectiveFunction',
  'HoleSizeObjectiveFunction',
  'HoleObjectiveFunction',
];
const calibrationNames: ObjectiveName[] = [
  'WindowHeightObjectiveFunction',
  'BetaObjectiveFunction',
  'WhistleCalibrationObjectiveFunction',
];

describe('ObjectiveFunctionOptimizer against the Java optimization fixtures', () => {
  const files: [string, string, ObjectiveName][] = [];
  for (const caseId of ['optimized-d', 'samplepvc']) {
    for (const name of holeNames) files.push([`optimization/${caseId}-${name}.json`, caseId, name]);
    for (const name of calibrationNames) files.push([`calibration/${caseId}-${name}.json`, caseId, name]);
  }

  for (const [file, caseId, name] of files) {
    const data = loadFixture(file);
    const air = data.header.air.find((a: any) => a.id === 'blown');
    const o = data.optimization;

    it(`${caseId} ${name}`, () => {
      const { instrument, tuning } = loadCase(caseId);
      const objective = buildObjective(name, instrument, tuning, air, o.blowingLevel);
      const type = objective.getOptimizerType();
      expect(type).toBe(o.optimizer.type);
      expect(objective.getMaxEvaluations()).toBe(o.optimizer.maxEvaluations);
      const start = objective.getInitialPoint();
      if (type === 'BOBYQAOptimizer') {
        expect(objective.getNrInterpolations()).toBe(o.optimizer.numberOfInterpolationPoints);
        expectClose(
          objective.getInitialTrustRegionRadius(start),
          o.optimizer.initialTrustRegionRadius,
          'initialTrustRegionRadius',
        );
        expectClose(
          objective.getStoppingTrustRegionRadius(),
          o.optimizer.stoppingTrustRegionRadius,
          'stoppingTrustRegionRadius',
        );
      }
      expectArray(start, o.startPoint, 'startPoint');
      const exact = type === 'BrentOptimizer';
      const normTol = exact ? 1e-12 : 1e-10;

      const ok = ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, type);
      expect(ok).toBe(o.succeeded);
      expectClose(ObjectiveFunctionOptimizer.getInitialNorm(), o.initialNorm, 'initialNorm');
      expectClose(ObjectiveFunctionOptimizer.getFinalNorm(), o.finalNorm, 'finalNorm', normTol);
      expectClose(
        ObjectiveFunctionOptimizer.getResidualErrorRatio(),
        o.residualErrorRatio,
        'residualErrorRatio',
        normTol,
      );
      const evaluations = objective.getNumberOfEvaluations();
      if (exact) {
        expect(evaluations, 'evaluations').toBe(o.evaluations);
      } else {
        expect(Math.abs(evaluations - o.evaluations) / o.evaluations, 'evaluations').toBeLessThan(0.25);
      }
      // Each evaluation calculates one error vector.
      expect(objective.getNumberOfTunings() / evaluations).toBe(o.tuningCalculations / o.evaluations);

      const finalPoint = objective.getInitialPoint();
      expectNear(finalPoint, o.finalPoint, exact ? 1e-11 : 1e-7, 'finalPoint');
      // Cents; the error vector follows the point (about 1e-3 cents per 1e-7 m).
      expectNear(objective.getErrorVector(finalPoint), o.finalErrorVector, exact ? 1e-8 : 1e-2, 'finalErrorVector');
      const finalInstrument = objective.getInstrument()!;
      expectInstrument(finalInstrument, o.finalInstrumentMetres, 'final instrument (m)', exact ? 1e-9 : 1e-5);
      finalInstrument.convertToLengthType();
      expectInstrument(finalInstrument, o.finalInstrument, 'final instrument (mm)', exact ? 1e-9 : 1e-5);
    }, 600_000);
  }
});

describe('ObjectiveFunctionOptimizer, behaviour without a Java fixture', () => {
  const air = loadFixture('calibration/optimized-d-BetaObjectiveFunction.json').header.air.find(
    (a: any) => a.id === 'blown',
  );

  function beta(): BaseObjectiveFunction {
    const { instrument, tuning } = loadCase('optimized-d');
    return buildObjective('BetaObjectiveFunction', instrument, tuning, air);
  }

  it('the other optimizers are refused before any evaluation', () => {
    for (const type of ['CMAESOptimizer', 'DIRECTOptimizer', 'SimplexOptimizer', 'PowellOptimizer'] as const) {
      const objective = beta();
      expect(() => ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, type)).toThrow(
        UnsupportedOptimizerException,
      );
      expect(objective.getNumberOfEvaluations()).toBe(0);
    }
  });

  it('too many evaluations: the last point evaluated stays, the run succeeds', () => {
    // Not compared to Java: Java catches TooManyEvaluationsException the same way
    // (ObjectiveFunctionOptimizer l. 229-232); the values are checked by consistency.
    const objective = beta();
    objective.setMaxEvaluations(3);
    const ok = ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, 'BrentOptimizer');
    expect(ok).toBe(true);
    expect(ObjectiveFunctionOptimizer.getLastException()).toMatchObject({ name: 'TooManyEvaluationsException' });
    expect(objective.getNumberOfEvaluations()).toBe(3);
    // The final norm is the norm at the geometry left in the instrument.
    const point = objective.getInitialPoint();
    expectClose(ObjectiveFunctionOptimizer.getFinalNorm(), objective.calcNorm(objective.getErrorVector(point)), 'norm');
  });

  it('zero variables', () => {
    const objective = beta();
    Object.defineProperty(objective, 'nrDimensions', { value: 0 });
    expect(() => ObjectiveFunctionOptimizer.optimizeObjectiveFunction(objective, 'BrentOptimizer')).toThrow(
      ZeroException,
    );
  });
});
