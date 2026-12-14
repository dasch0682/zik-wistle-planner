// Compared with fixtures/java/tuning/<case>.json, results.<air>.linearV, wired as
// tools/java-fixtures MakeFixtures.tunerResults.

import { afterAll, describe, expect, it } from 'vitest';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../support/fixtures.ts';
import { cases, loadCase } from '../support/inputs.ts';

// cents is 1200*log2 of a ratio close to 1: compared with an absolute tolerance.
const CENTS_TOL = 1e-8;

let maxRelative = 0;
let maxCents = 0;

function close(actual: number | null, expected: number | null, label: string): void {
  if (actual === null || expected === null) {
    expect(actual, label).toBe(expected);
    return;
  }
  maxRelative = Math.max(maxRelative, relativeError(actual, expected));
  expectClose(actual, expected, label);
}

describe('LinearVInstrumentTuner against the Java tuning fixtures', () => {
  for (const c of cases) {
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    for (const air of data.header.air) {
      const levels = Object.keys(data.results[air.id].linearV);
      it(`${c.id}, ${air.id} air: levels ${levels.join(', ')}`, () => {
        expect(levels).toEqual(['0', '5', '10']);
        for (const level of levels) {
          const result = data.results[air.id].linearV[level];
          const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
          const { instrument, tuning } = loadCase(c.id);
          const calculator = new WhistleCalculator();
          calculator.setPhysicalParameters(params);
          const tuner = new LinearVInstrumentTuner(Number(level));
          tuner.setParams(params);
          tuner.setInstrument(instrument);
          tuner.setTuning(tuning);
          tuner.setCalculator(calculator);
          // InstrumentTuner.showTuning.
          calculator.setInstrument(instrument);
          calculator.setPhysicalParameters(params);
          const predicted = tuner.getPredictedTuning();

          const at = `${c.id} ${air.id} level ${level}`;
          for (const name of ['BottomFraction', 'TopFraction', 'fLow', 'fHigh', 'slope', 'intercept'] as const) {
            close(tuner[name], result.internals[name], `${at} ${name}`);
          }

          const windowLength = instrument.getMouthpiece()!.getAirstreamLength();
          const targets = tuning.getFingering();
          expect(predicted.getFingering()).toHaveLength(result.fingerings.length);
          targets.forEach((target, i) => {
            const row = result.fingerings[i];
            const note = predicted.getFingering()[i]!.getNote()!;
            const label = `${at} ${i} ${row.name}`;
            const fnom = note.getFrequency();
            const nominal = target.getNote()!.getFrequency();
            expect(note.getName(), label).toBe(row.name);
            close(fnom, row.frequency, `${label} fnom`);
            close(note.getFrequencyMin(), row.frequencyMin, `${label} fmin`);
            close(note.getFrequencyMax(), row.frequencyMax, `${label} fmax`);
            close(tuner.predictedFrequency(target), row.predictedFrequency, `${label} predictedFrequency`);
            if (nominal === null || fnom === null) {
              expect(row.cents, label).toBeNull();
            } else {
              const error = Math.abs(Note.cents(nominal, fnom) - row.cents);
              maxCents = Math.max(maxCents, error);
              expect(error, `${label} cents`).toBeLessThan(CENTS_TOL);
            }
            if (fnom !== null) {
              const z = calculator.calcZ(fnom, target);
              close(LinearVInstrumentTuner.velocity(fnom, windowLength, z), row.velocityAtPrediction, `${label} v`);
              const vNom = nominal === null ? null : tuner.getNominalV(nominal);
              close(vNom, row.nominalVelocityAtTarget, `${label} vNom`);
            }
          });
        }
      });
    }
  }
});

afterAll(() => {
  console.log(`LinearVInstrumentTuner vs Java: max relative error ${maxRelative}, max cents error ${maxCents}`);
});
