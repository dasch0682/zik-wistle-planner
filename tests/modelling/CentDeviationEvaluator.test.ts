// CentDeviationEvaluator (and EvaluatorInterface) against fixtures/java/tuning/<case>.json,
// results.<air>.evaluators. Wiring as tools/java-fixtures MakeFixtures.evaluators.

import { describe, expect, it } from 'vitest';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import type { EvaluatorInterface } from '../../src/engine/modelling/EvaluatorInterface.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { loadFixture } from '../support/fixtures.ts';
import { cases, loadCase } from '../support/inputs.ts';

// cents is 1200*log2 of a ratio close to 1: compared with an absolute tolerance.
const CENTS_TOL = 1e-8;

function expectCents(actual: number[], expected: number[], label: string): void {
  expect(actual, label).toHaveLength(expected.length);
  expected.forEach((value, i) => {
    expect(Math.abs(actual[i]! - value), `${label} ${i}: got ${actual[i]}, Java ${value}`).toBeLessThan(CENTS_TOL);
  });
}

function readyCalculator(id: string, air: any): { calculator: WhistleCalculator; tuning: ReturnType<typeof loadCase>['tuning'] } {
  const { instrument, tuning } = loadCase(id);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(
    new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2),
  );
  calculator.setInstrument(instrument);
  return { calculator, tuning };
}

describe('CentDeviationEvaluator against the Java tuning fixtures', () => {
  for (const c of cases) {
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    for (const air of data.header.air) {
      it(`${c.id}, ${air.id} air, SimpleInstrumentTuner`, () => {
        const { calculator, tuning } = readyCalculator(c.id, air);
        const evaluator: EvaluatorInterface = new CentDeviationEvaluator(calculator);
        expectCents(
          evaluator.calculateErrorVector(tuning.getFingering()),
          data.results[air.id].evaluators.centDeviation_simple,
          `${c.id} ${air.id}`,
        );
      });

      for (const level of [0, 5, 10]) {
        it(`${c.id}, ${air.id} air, LinearVInstrumentTuner(${level})`, () => {
          const { calculator, tuning } = readyCalculator(c.id, air);
          const tuner = new LinearVInstrumentTuner(level);
          tuner.setParams(calculator.getPhysicalParameters()!);
          expectCents(
            new CentDeviationEvaluator(calculator, tuner).calculateErrorVector(tuning.getFingering()),
            data.results[air.id].evaluators[`centDeviation_linearV${level}`],
            `${c.id} ${air.id} level ${level}`,
          );
        });
      }
    }
  }

  // Decision A1 (docs/questions.md, 2026-12-14): deliberate deviation from Java. Each
  // error stays at the index of its fingering; one without a frequency is 0.
  // Expected values are the Java ones of the full tuning, with fingering 2 set to 0.
  it('keeps each error at its fingering index when a fingering has no frequency (A1)', () => {
    const c = cases[0]!;
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    const air = data.header.air[0];
    const full: number[] = data.results[air.id].evaluators.centDeviation_simple;
    const { calculator, tuning } = readyCalculator(c.id, air);
    tuning.getFingering()[2]!.getNote()!.setFrequency(null);
    const expected = [...full];
    expected[2] = 0;
    expectCents(new CentDeviationEvaluator(calculator).calculateErrorVector(tuning.getFingering()), expected, 'A1');
  });
});
