// WindowHeightObjectiveFunction, BetaObjectiveFunction and
// WhistleCalibrationObjectiveFunction against fixtures/java/calibration/<case>-<function>.json,
// part `evaluation` (bounds, constraint names, geometry point, error vector and value at
// the 5 fixed points, instrument after setGeometryPoint). FminEvaluator, FmaxEvaluator and
// FminmaxEvaluator are exercised here too, with the calibration wiring. Each point is
// evaluated on a new instrument (setGeometryPoint and setInstrument change it in place).

import { describe, expect, it } from 'vitest';
import type { WhistleCalibrationObjectiveName } from '../../src/engine/optimization/whistleDefaults.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';
import { buildObjective, expectArray, expectInstrument } from './studyHelpers.ts';

const names: WhistleCalibrationObjectiveName[] = [
  'WindowHeightObjectiveFunction',
  'BetaObjectiveFunction',
  'WhistleCalibrationObjectiveFunction',
];

function build(caseId: string, name: WhistleCalibrationObjectiveName, air: any) {
  const { instrument, tuning } = loadCase(caseId);
  return buildObjective(name, instrument, tuning, air);
}

describe('calibration objective functions against the Java evaluation fixtures', () => {
  for (const caseId of ['optimized-d', 'samplepvc']) {
    for (const name of names) {
      const data = loadFixture(`calibration/${caseId}-${name}.json`);
      const air = data.header.air.find((a: any) => a.id === 'blown');
      const e = data.evaluation;

      describe(`${caseId} ${name}`, () => {
        it('bounds, dimensions, constraint names, optimizer type', () => {
          const objective = build(caseId, name, air);
          expect(objective.getNrDimensions()).toBe(e.nrDimensions);
          expectArray(objective.getLowerBounds()!, e.lowerBounds, 'lowerBounds');
          expectArray(objective.getUpperBounds()!, e.upperBounds, 'upperBounds');
          const constraintNames = objective
            .getConstraints()
            .getConstraint()
            .map((c) => `${c.getCategory()} / ${c.getDisplayName()}`);
          expect(constraintNames).toEqual(e.constraintNames);
          expectArray(objective.getConstraints().getLowerBounds(), e.lowerBounds, 'constraints lower');
          expectArray(objective.getConstraints().getUpperBounds(), e.upperBounds, 'constraints upper');
          expect(objective.getNrNotes()).toBe(e.weights.filter((w: number) => w > 0).length);
          expect(objective.getOptimizerType()).toBe(data.optimization.optimizer.type);
          expect(objective.getMaxEvaluations()).toBe(data.optimization.optimizer.maxEvaluations);
        });

        it('geometry point and initial point', () => {
          const objective = build(caseId, name, air);
          expectArray(objective.getGeometryPoint(), e.geometryPoint, 'geometryPoint');
          expectArray(objective.getInitialPoint(), e.initialPoint, 'initialPoint');
        });

        for (const p of e.points) {
          it(`point ${p.id}: error vector, value, geometry after set`, () => {
            const forErrors = build(caseId, name, air);
            const errors = forErrors.getErrorVector(p.point);
            expectArray(errors, p.errorVector, `${p.id} errorVector`);
            expectArray(forErrors.getGeometryPoint(), p.geometryPointAfterSet, `${p.id} geometryPointAfterSet`);
            expectInstrument(forErrors.getInstrument()!, p.instrumentAfterSet, `${p.id} instrument`);

            const forValue = build(caseId, name, air);
            expectClose(forValue.value(p.point), p.value, `${p.id} value`);
            expect(forValue.getNumberOfEvaluations()).toBe(1);
            expect(forValue.getNumberOfTunings()).toBe(p.errorVector.length);
            expectClose(forErrors.calcNorm(errors), p.value, `${p.id} calcNorm`);
          });
        }
      });
    }
  }
});
