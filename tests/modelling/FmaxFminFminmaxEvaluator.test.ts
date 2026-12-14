// FmaxEvaluator, FminEvaluator, FminmaxEvaluator against fixtures/java/tuning/<case>.json,
// results.<air>.evaluators (fmax_linearV5, fmin_linearV5, fminmax_linearV5), and the A1
// case fixtures/java/optimization/index-shift*. Wiring as tools/java-fixtures MakeFixtures.evaluators:
// LinearVInstrumentTuner level 5 (FminmaxEvaluator is also given LinearV 5 there).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Fingering } from '../../src/engine/note/Fingering.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import type { EvaluatorInterface } from '../../src/engine/modelling/EvaluatorInterface.ts';
import { FmaxEvaluator } from '../../src/engine/modelling/FmaxEvaluator.ts';
import { FminEvaluator } from '../../src/engine/modelling/FminEvaluator.ts';
import { FminmaxEvaluator } from '../../src/engine/modelling/FminmaxEvaluator.ts';
import { InstrumentTuner } from '../../src/engine/modelling/InstrumentTuner.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { loadFixture } from '../support/fixtures.ts';
import { cases, loadCase, loadInstrument, loadTuning } from '../support/inputs.ts';

// Cents values: absolute tolerance, as in CentDeviationEvaluator.test.ts.
const CENTS_TOL = 1e-8;

function expectCents(actual: number[], expected: number[], label: string): void {
  expect(actual, label).toHaveLength(expected.length);
  expected.forEach((value, i) => {
    expect(Math.abs(actual[i]! - value), `${label} ${i}: got ${actual[i]}, Java ${value}`).toBeLessThan(CENTS_TOL);
  });
}

function readyCalculator(id: string, air: any) {
  const { instrument, tuning } = loadCase(id);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(
    new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2),
  );
  calculator.setInstrument(instrument);
  const tuner = new LinearVInstrumentTuner(5);
  tuner.setParams(calculator.getPhysicalParameters()!);
  return { calculator, tuner, tuning };
}

describe('Fmax/Fmin/Fminmax evaluators against the Java tuning fixtures', () => {
  const makers: [string, string, (c: WhistleCalculator, t: LinearVInstrumentTuner) => EvaluatorInterface][] = [
    ['fmax_linearV5', 'FmaxEvaluator', (c, t) => new FmaxEvaluator(c, t)],
    ['fmin_linearV5', 'FminEvaluator', (c, t) => new FminEvaluator(c, t)],
    ['fminmax_linearV5', 'FminmaxEvaluator', (c, t) => new FminmaxEvaluator(c, t)],
  ];
  for (const c of cases) {
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    for (const air of data.header.air) {
      for (const [key, name, make] of makers) {
        it(`${c.id}, ${air.id} air, ${name}, LinearV(5)`, () => {
          const { calculator, tuner, tuning } = readyCalculator(c.id, air);
          expectCents(
            make(calculator, tuner).calculateErrorVector(tuning.getFingering()),
            data.results[air.id].evaluators[key],
            `${c.id} ${air.id} ${key}`,
          );
        });
      }
    }
  }

  it('Fmax and Fmin give 0 for a fingering without the measured frequency', () => {
    const c = cases[0]!;
    const air = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, '')).header.air[0];
    for (const [make, set] of [
      [(cc: WhistleCalculator, t: LinearVInstrumentTuner) => new FmaxEvaluator(cc, t), (n: Note) => n.setFrequencyMax(null)],
      [(cc: WhistleCalculator, t: LinearVInstrumentTuner) => new FminEvaluator(cc, t), (n: Note) => n.setFrequencyMin(null)],
    ] as const) {
      const { calculator, tuner, tuning } = readyCalculator(c.id, air);
      set(tuning.getFingering()[1]!.getNote()!);
      expect(make(calculator, tuner).calculateErrorVector(tuning.getFingering())[1]).toBe(0);
    }
  });
});

// Anomaly 4 / decision A1: fixtures/java/optimization/index-shift.json holds the Java
// vector, computed at a 13-dimension point of HoleObjectiveFunction (end-to-end test:
// tests/optimization/decisionA1.test.ts),
// for a tuning where fingering 2 has no nominal frequency. To test without that
// function, a stub tuner predicts, for each fingering, the frequency whose cents error
// is the Java error of that fingering (read from the fixture, "fingerings[].error").
// This tests the indexing and the norm, not the acoustics.
describe('decision A1, fixtures/java/optimization/index-shift.json', () => {
  const fixture = JSON.parse(
    readFileSync(new URL('../../fixtures/java/optimization/index-shift.json', import.meta.url), 'utf8'),
  );
  // tests/support/inputs.ts only reads fixtures/inputs/. index-shift-tuning.xml is
  // SamplePVC-tuning with the frequency of fingering 2 removed and weight = index + 1
  // (its header): rebuild it the same way, and check the result against the XML text.
  const tuning = loadTuning('fixtures/inputs/SamplePVC-tuning.xml');
  tuning.getFingering().forEach((f, i) => f.setOptimizationWeight(i + 1));
  tuning.getFingering()[2]!.getNote()!.setFrequency(null);
  const xml = readFileSync(new URL('../../fixtures/java/optimization/index-shift-tuning.xml', import.meta.url), 'utf8');
  const xmlFrequencies = [...xml.matchAll(/<frequency>([^<]*)<\/frequency>/g)].map((m) => Number(m[1]));
  const javaVector: number[] = fixture.javaErrorVector;
  const entries: { fingeringIndex: number; weight: number; errorVectorIndexHoldingItsError: number | null; error?: number }[] =
    fixture.fingerings;

  class StubTuner extends InstrumentTuner {
    predictedFrequency(fingering: Fingering): number | null {
      const k = this.tuning!.getFingering().indexOf(fingering);
      const f = fingering.getNote()!.getFrequency()!;
      // cents(f, p) = 1200 log2(p / f) = error
      return f * 2 ** (entries[k]!.error! / 1200);
    }
  }

  function stubCalculator(): WhistleCalculator {
    const calculator = new WhistleCalculator();
    calculator.setPhysicalParameters(new PhysicalParameters(27.0, 'C', 98.4, 100.0, 0.04));
    calculator.setInstrument(loadInstrument(fixture.instrument));
    return calculator;
  }

  it('our vector is the Java vector put back at the index of each fingering', () => {
    const fingerings = tuning.getFingering();
    expect(fingerings.map((f) => f.getNote()!.getFrequency()).filter((f) => f !== null)).toEqual(xmlFrequencies);
    expect(fingerings[2]!.getNote()!.getFrequency()).toBeNull();
    // Fingering 2 has no error in the fixture (errorVectorIndexHoldingItsError null).
    entries[2]!.error = 0;
    const evaluator = new CentDeviationEvaluator(stubCalculator(), new StubTuner());
    const ours = evaluator.calculateErrorVector(fingerings);

    const expected = new Array<number>(javaVector.length).fill(0);
    for (const e of entries) {
      if (e.errorVectorIndexHoldingItsError !== null) expected[e.fingeringIndex] = javaVector[e.errorVectorIndexHoldingItsError]!;
    }
    expect(expected[2]).toBe(0);
    expectCents(ours, expected, 'A1 vector');
  });

  it('weighted norm sum(w_i e_i^2) is the aligned one, not the Java one', () => {
    const fingerings = tuning.getFingering();
    const norm = (v: number[]) => v.reduce((s, e, i) => s + fingerings[i]!.getOptimizationWeight() * e * e, 0);
    // Java: weight of fingering i applied to error i of the shifted vector.
    expect(Math.abs(norm(javaVector) - fixture.javaNorm)).toBeLessThan(1e-6);
    const ours = new CentDeviationEvaluator(stubCalculator(), new StubTuner()).calculateErrorVector(fingerings);
    expect(Math.abs(norm(ours) - fixture.alignedNorm_notJava)).toBeLessThan(1e-6);
  });
});
