// HoleSize-, HolePosition- and HoleObjectiveFunction (and Constraint, Constraints,
// BaseObjectiveFunction, MergedObjectiveFunction, BoreLengthAdjuster with its two modes,
// BorePoint.getInterpolatedExtrapolatedBoreDiameter, whistleDefaults) against
// fixtures/java/optimization/<case>-<function>.json, part `evaluation`. The part
// `optimization` needs an optimizer and is not tested here. These classes have no
// fixture of their own: they are tested through these 6 files.
//
// Wiring as docs/fixtures.md: blown air, CentDeviationEvaluator + LinearVInstrumentTuner(5),
// default bounds of WhistleStudyModel, HolePosition in PRESERVE_TAPER. Each point is
// evaluated on a new calculator, instrument and objective function, because
// setGeometryPoint and setInstrument change the instrument in place.

import { describe, expect, it } from 'vitest';
import type { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import type { BaseObjectiveFunction } from '../../src/engine/optimization/BaseObjectiveFunction.ts';
import { HoleObjectiveFunction } from '../../src/engine/optimization/HoleObjectiveFunction.ts';
import { HolePositionObjectiveFunction } from '../../src/engine/optimization/HolePositionObjectiveFunction.ts';
import { HoleSizeObjectiveFunction } from '../../src/engine/optimization/HoleSizeObjectiveFunction.ts';
import {
  getWhistleDefaultBounds,
  type WhistleHoleObjectiveName,
} from '../../src/engine/optimization/whistleDefaults.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';

const functionNames: WhistleHoleObjectiveName[] = [
  'HoleSizeObjectiveFunction',
  'HolePositionObjectiveFunction',
  'HoleObjectiveFunction',
];

function build(caseId: string, name: WhistleHoleObjectiveName, air: any): BaseObjectiveFunction {
  const { instrument, tuning } = loadCase(caseId);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(
    new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2),
  );
  calculator.setInstrument(instrument);
  const tuner = new LinearVInstrumentTuner(5);
  tuner.setParams(calculator.getPhysicalParameters()!);
  const evaluator = new CentDeviationEvaluator(calculator, tuner);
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
  }
  const bounds = getWhistleDefaultBounds(name, instrument.getHole().length);
  objective.setLowerBounds(bounds.lowerBound);
  objective.setUpperBounds(bounds.upperBound);
  return objective;
}

function expectArray(actual: number[], expected: number[], label: string): void {
  expect(actual, label).toHaveLength(expected.length);
  expected.forEach((value, i) => expectClose(actual[i]!, value, `${label}[${i}]`));
}

function expectInstrument(instrument: Instrument, expected: any, label: string): void {
  const fipple = instrument.getMouthpiece()!.getFipple()!;
  expectClose(fipple.getWindowHeight()!, expected.windowHeight, `${label} windowHeight`);
  expectClose(instrument.getMouthpiece()!.getBeta()!, expected.beta, `${label} beta`);
  const borePoints = instrument.getBorePoint();
  expect(borePoints, `${label} bore points`).toHaveLength(expected.borePoint.length);
  expected.borePoint.forEach((bp: any, i: number) => {
    // Bore point names are not compared: tests/support/inputs.ts does not read them.
    expectClose(borePoints[i]!.getBorePosition(), bp.borePosition, `${label} bore ${i} position`);
    expectClose(borePoints[i]!.getBoreDiameter(), bp.boreDiameter, `${label} bore ${i} diameter`);
  });
  const holes = instrument.getHole();
  expect(holes, `${label} holes`).toHaveLength(expected.hole.length);
  expected.hole.forEach((h: any, i: number) => {
    expect(holes[i]!.getName(), `${label} hole ${i} name`).toBe(h.name);
    expectClose(holes[i]!.getBorePosition(), h.borePosition, `${label} hole ${i} position`);
    expectClose(holes[i]!.getDiameter(), h.diameter, `${label} hole ${i} diameter`);
    expectClose(holes[i]!.getHeight(), h.height, `${label} hole ${i} height`);
  });
}

describe('hole objective functions against the Java evaluation fixtures', () => {
  for (const caseId of ['optimized-d', 'samplepvc']) {
    for (const name of functionNames) {
      const data = loadFixture(`optimization/${caseId}-${name}.json`);
      const air = data.header.air.find((a: any) => a.id === 'blown');
      const e = data.evaluation;

      describe(`${caseId} ${name}`, () => {
        it('bounds, dimensions, constraint names, optimizer settings', () => {
          const objective = build(caseId, name, air);
          expect(objective.getNrDimensions()).toBe(e.nrDimensions);
          expectArray(objective.getLowerBounds()!, e.lowerBounds, 'lowerBounds');
          expectArray(objective.getUpperBounds()!, e.upperBounds, 'upperBounds');
          const names = objective
            .getConstraints()
            .getConstraint()
            .map((c) => `${c.getCategory()} / ${c.getDisplayName()}`);
          expect(names).toEqual(e.constraintNames);
          // The bounds reach the constraints, in constraint order here.
          expectArray(objective.getConstraints().getLowerBounds(), e.lowerBounds, 'constraints lower');
          expectArray(objective.getConstraints().getUpperBounds(), e.upperBounds, 'constraints upper');
          expect(objective.getNrNotes()).toBe(e.weights.filter((w: number) => w > 0).length);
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
            // calcNorm of the error vector gives the same value.
            expectClose(forErrors.calcNorm(errors), p.value, `${p.id} calcNorm`);
          });
        }
      });
    }
  }
});
