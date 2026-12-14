// Decision A1 (docs/questions.md, 2026-12-14), end to end: HoleObjectiveFunction with the
// tuning of fixtures/java/optimization/index-shift.json (fingering 2 without a nominal
// frequency, weight = index + 1), evaluated at the Java point. The fixture holds the
// faulty (shifted) Java vector; we expect it put back at the index of each fingering,
// and the norm alignedNorm_notJava (computed by tools/java-fixtures, not by WIDesigner).
// Also: FminmaxEvaluator with a fingering without a note (no Java fixture for this case:
// compared to the Java vector of the full tuning, fixtures/java/tuning/samplepvc.json).

import { describe, expect, it } from 'vitest';
import { FminmaxEvaluator } from '../../src/engine/modelling/FminmaxEvaluator.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { loadFixture } from '../support/fixtures.ts';
import { loadInstrument, loadTuning } from '../support/inputs.ts';
import { buildObjective } from './studyHelpers.ts';

describe('decision A1, HoleObjectiveFunction on the index-shift case', () => {
  const fixture = loadFixture('optimization/index-shift.json');
  const air = fixture.header.air[0];

  it('error vector is the Java vector re-aligned; norm is the aligned norm', () => {
    const objective = buildObjective(
      'HoleObjectiveFunction',
      loadInstrument(fixture.instrument),
      loadTuning(fixture.tuning),
      air,
    );
    const ours = objective.getErrorVector(fixture.point);
    const java: number[] = fixture.javaErrorVector;
    const expected = new Array<number>(java.length).fill(0);
    for (const f of fixture.fingerings) {
      if (f.errorVectorIndexHoldingItsError !== null) expected[f.fingeringIndex] = java[f.errorVectorIndexHoldingItsError]!;
    }
    expect(ours).toHaveLength(expected.length);
    expected.forEach((e, i) => expect(Math.abs(ours[i]! - e), `fingering ${i}`).toBeLessThan(1e-8));
    expect(ours[2]).toBe(0);
    const norm = buildObjective(
      'HoleObjectiveFunction',
      loadInstrument(fixture.instrument),
      loadTuning(fixture.tuning),
      air,
    ).value(fixture.point);
    expect(Math.abs(norm / fixture.alignedNorm_notJava - 1)).toBeLessThan(1e-12);
  });
});

describe('decision A1, FminmaxEvaluator with a fingering without a note', () => {
  it('keeps each deviation at the index of its fingering, 0 for the fingering without note', () => {
    const data = loadFixture('tuning/samplepvc.json');
    const air = data.header.air.find((a: any) => a.id === 'blown');
    const javaFull: number[] = data.results.blown.evaluators.fminmax_linearV5;
    const tuning = loadTuning('fixtures/inputs/SamplePVC-tuning.xml');
    tuning.getFingering()[2]!.setNote(null);
    const calculator = new WhistleCalculator();
    calculator.setPhysicalParameters(
      new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2),
    );
    calculator.setInstrument(loadInstrument('fixtures/inputs/SamplePVC-Whistle.xml'));
    const tuner = new LinearVInstrumentTuner(5);
    tuner.setParams(calculator.getPhysicalParameters()!);
    const ours = new FminmaxEvaluator(calculator, tuner).calculateErrorVector(tuning.getFingering());
    expect(ours).toHaveLength(javaFull.length);
    javaFull.forEach((e, i) => {
      // The LinearV profile is set from the tuning; without fingering 2 it may change
      // slightly, so only the indexing is checked tightly for fingering 2.
      if (i === 2) expect(ours[i]).toBe(0);
      else expect(Math.abs(ours[i]! - e), `fingering ${i}`).toBeLessThan(1e-6);
    });
  });
});
