// InstrumentTuner (base) is tested here too: fixtures/java/tuning/<case>.json,
// results.<air>.simple, comes from SimpleInstrumentTuner.getPredictedTuning.
// Wiring as tools/java-fixtures MakeFixtures.tunerResults.

import { describe, expect, it } from 'vitest';
import { SimpleInstrumentTuner } from '../../src/engine/modelling/SimpleInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { Fingering } from '../../src/engine/note/Fingering.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { cases, loadCase } from '../support/inputs.ts';

// cents is 1200*log2 of a ratio close to 1: compared with an absolute tolerance.
const CENTS_TOL = 1e-8;

function close(actual: number | null, expected: number | null, label: string): void {
  if (actual === null || expected === null) {
    expect(actual, label).toBe(expected);
    return;
  }
  expectClose(actual, expected, label);
}

describe('SimpleInstrumentTuner against the Java tuning fixtures', () => {
  for (const c of cases) {
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    for (const air of data.header.air) {
      it(`${c.id}, ${air.id} air`, () => {
        const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
        const { instrument, tuning } = loadCase(c.id);
        const calculator = new WhistleCalculator();
        calculator.setPhysicalParameters(params);
        const tuner = new SimpleInstrumentTuner();
        tuner.setParams(params);
        tuner.setInstrument(instrument);
        tuner.setTuning(tuning);
        tuner.setCalculator(calculator);
        // InstrumentTuner.showTuning.
        calculator.setInstrument(instrument);
        calculator.setPhysicalParameters(params);
        const predicted = tuner.getPredictedTuning();

        const rows = data.results[air.id].simple.fingerings;
        const targets = tuning.getFingering();
        expect(predicted.getName()).toBe(tuning.getName());
        expect(predicted.getNumberOfHoles()).toBe(tuning.getNumberOfHoles());
        expect(predicted.getFingering()).toHaveLength(rows.length);
        targets.forEach((target, i) => {
          const row = rows[i];
          const fingering = predicted.getFingering()[i]!;
          const note = fingering.getNote()!;
          const label = `${c.id} ${air.id} ${i} ${row.name}`;
          expect(note.getName(), label).toBe(row.name);
          expect(fingering.getOpenHole(), label).toBe(target.getOpenHole());
          expect(fingering.getOpenEnd(), label).toBe(target.getOpenEnd());
          close(note.getFrequency(), row.frequency, label);
          close(note.getFrequencyMin(), row.frequencyMin, `${label} fmin`);
          close(note.getFrequencyMax(), row.frequencyMax, `${label} fmax`);
          close(tuner.predictedFrequency(target), row.predictedFrequency, `${label} predictedFrequency`);
          const nominal = target.getNote()!.getFrequency();
          if (nominal === null || note.getFrequency() === null) {
            expect(row.cents, label).toBeNull();
          } else {
            expect(Math.abs(Note.cents(nominal, note.getFrequency()!) - row.cents), label).toBeLessThan(CENTS_TOL);
          }
        });
      });
    }
  }

  // Behaviour read in the Java code, no fixture.
  it('predicts nothing without a note or a nominal frequency', () => {
    const tuner = new SimpleInstrumentTuner();
    const fingering = new Fingering();
    expect(tuner.predictedFrequency(fingering)).toBeNull();
    expect(() => tuner.predictedNote(fingering)).toThrow(TypeError);
    fingering.setNote(new Note());
    expect(tuner.predictedFrequency(fingering)).toBeNull();
    expect(tuner.predictedNote(fingering).getFrequency()).toBeNull();
  });
});
