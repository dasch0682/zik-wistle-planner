// PlayingRange has no fixture of its own. It is tested through fixtures/java/tuning/<case>.json,
// whose predictions come from SimpleInstrumentTuner and LinearVInstrumentTuner (not yet ported).
// This test replays, with PlayingRange only, the calls those Java classes make:
// - simple: SimpleInstrumentTuner.predictedFrequency = findXZero(nominal frequency),
//   null without nominal frequency or on NoPlayingRange;
// - linearV: LinearVInstrumentTuner.setFingering (findXZero then findFmin for the lowest
//   and highest targets, velocity line) and predictedNote (findXZero, findFmin, then
//   findZRatio(target, zRatio(target, Lw, vNom(target)))), each part null on NoPlayingRange.
// velocity, zRatio and getFrequencyTarget are copied below from LinearVInstrumentTuner.java
// and InstrumentTuner.java as test helpers; the tuners themselves are a later task.
// Wiring as tools/java-fixtures MakeFixtures.tunerResults: new WhistleCalculator(),
// setPhysicalParameters, then setInstrument (called twice in Java: tuner.setCalculator,
// then showTuning).

import { afterAll, describe, expect, it } from 'vitest';
import { Complex } from '../../src/engine/math/Complex.ts';
import { NoPlayingRange, PlayingRange } from '../../src/engine/modelling/PlayingRange.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { Fingering } from '../../src/engine/note/Fingering.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../support/fixtures.ts';
import { cases, loadCase } from '../support/inputs.ts';

const BottomFractions = [0.35, 0.35, 0.3, 0.3, 0.25, 0.25, 0.2, 0.15, 0.1, 0.1, 0.05];
const TopFractions = [0.8, 0.85, 0.9, 0.95, 0.9, 0.95, 0.95, 0.95, 0.95, 0.99, 0.99];

/** LinearVInstrumentTuner.velocity. */
function velocity(f: number, windowLength: number, z: Complex): number {
  let strouhal = 0.26 - (0.037 * z.getImaginary()) / z.getReal();
  if (strouhal < 0.13) {
    strouhal = 0.13;
  } else if (strouhal > 0.75) {
    strouhal = 0.75;
  }
  return (f * windowLength) / strouhal;
}

/** LinearVInstrumentTuner.zRatio. */
function zRatio(f: number, windowLength: number, v: number): number {
  return (0.26 - (f * windowLength) / v) / 0.037;
}

/** InstrumentTuner.getFrequencyTarget. */
function getFrequencyTarget(note: Note): number {
  if (note.getFrequency() !== null) return note.getFrequency()!;
  if (note.getFrequencyMax() !== null) return note.getFrequencyMax()!;
  if (note.getFrequencyMin() !== null) return note.getFrequencyMin()!;
  return 0.0;
}

function rethrowUnlessNoPlayingRange(e: unknown): void {
  if (!(e instanceof NoPlayingRange)) throw e;
}

const maxError = { simple: 0, fmax: 0, fmin: 0, fnom: 0, internals: 0 };
let noPlayingRange = 0;

function close(kind: keyof typeof maxError, actual: number | null, expected: number | null, label: string): void {
  if (expected === null || actual === null) {
    expect(actual, `${label}: null expected ${expected === null}`).toBe(expected);
    return;
  }
  maxError[kind] = Math.max(maxError[kind], relativeError(actual, expected));
  expectClose(actual, expected, label);
}

function setup(caseId: string, air: { temperature: number; pressure: number; relativeHumidity: number; xCO2: number }) {
  const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
  const { instrument, tuning } = loadCase(caseId);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(params);
  expect(calculator.isCompatible(instrument)).toBe(true);
  calculator.setInstrument(instrument);
  calculator.setInstrument(instrument);
  return { calculator, tuning, windowLength: instrument.getMouthpiece()!.getAirstreamLength() };
}

describe('PlayingRange through the Java tuning fixtures', () => {
  for (const c of cases) {
    const data = loadFixture(c.tuningFixture.replace(/^fixtures\/java\//, ''));
    for (const air of data.header.air) {
      it(`${c.id}, ${air.id} air: simple (findXZero)`, () => {
        const { calculator, tuning } = setup(c.id, air);
        const expected = data.results[air.id].simple.fingerings;
        const fingerings = tuning.getFingering();
        expect(fingerings).toHaveLength(expected.length);
        fingerings.forEach((fingering, i) => {
          const freq = fingering.getNote()?.getFrequency() ?? null;
          let predicted: number | null = null;
          if (freq !== null) {
            const range = new PlayingRange(calculator, fingering);
            try {
              predicted = range.findXZero(freq);
            } catch (e) {
              rethrowUnlessNoPlayingRange(e);
              noPlayingRange++;
            }
          }
          close('simple', predicted, expected[i].frequency, `${c.id} ${air.id} simple ${i} ${expected[i].name}`);
        });
      });

      for (const level of Object.keys(data.results[air.id].linearV)) {
        it(`${c.id}, ${air.id} air: linearV level ${level} (findXZero, findFmin, findZRatio)`, () => {
          const { calculator, tuning, windowLength } = setup(c.id, air);
          const result = data.results[air.id].linearV[level];
          const bottomFraction = BottomFractions[Number(level)]!;
          const topFraction = TopFractions[Number(level)]!;
          const label = `${c.id} ${air.id} level ${level}`;

          // LinearVInstrumentTuner.setFingering.
          let fLow = 100000.0;
          let fHigh = 0.0;
          let vLow = 0.0;
          let vHigh = 0.0;
          const noteLow = new Fingering();
          noteLow.setNote(new Note());
          const noteHigh = new Fingering();
          noteHigh.setNote(new Note());
          for (const target of tuning.getFingering()) {
            const n = target.getNote();
            if (n !== null && target.getOptimizationWeight() > 0) {
              const f = n.getFrequency() ?? n.getFrequencyMax();
              if (f !== null) {
                if (f < fLow) {
                  fLow = f;
                  noteLow.setOpenHole(target.getOpenHole());
                  noteLow.setOpenEnd(target.getOpenEnd());
                }
                if (f > fHigh) {
                  fHigh = f;
                  noteHigh.setOpenHole(target.getOpenHole());
                  noteHigh.setOpenEnd(target.getOpenEnd());
                }
              }
            }
          }
          noteLow.getNote()!.setFrequency(fLow);
          noteHigh.getNote()!.setFrequency(fHigh);

          let fmax: number;
          let fmin: number;
          const range = new PlayingRange(calculator, noteLow);
          try {
            fmax = range.findXZero(fLow);
            fmin = range.findFmin(fmax);
            const vMax = velocity(fmax, windowLength, calculator.calcZ(fmax, noteLow));
            const vMin = velocity(fmin, windowLength, calculator.calcZ(fmin, noteLow));
            vLow = vMax - bottomFraction * (vMax - vMin);
          } catch (e) {
            rethrowUnlessNoPlayingRange(e);
            noPlayingRange++;
            fmax = fmin = fLow;
            vLow = velocity(fLow, windowLength, Complex.ONE);
          }
          fLow = fmax;

          range.setFingering(noteHigh);
          try {
            fmax = range.findXZero(fHigh);
            fmin = range.findFmin(fmax);
            const vMax = velocity(fmax, windowLength, calculator.calcZ(fmax, noteHigh));
            const vMin = velocity(fmin, windowLength, calculator.calcZ(fmin, noteHigh));
            vHigh = vMax - topFraction * (vMax - vMin);
          } catch (e) {
            rethrowUnlessNoPlayingRange(e);
            noPlayingRange++;
            fmax = fmin = fHigh;
            vHigh = velocity(fHigh, windowLength, Complex.ONE);
          }
          fHigh = fmin;
          const slope = (vHigh - vLow) / (fHigh - fLow);
          const intercept = vLow - slope * fLow;

          expect(result.internals.BottomFraction).toBe(bottomFraction);
          expect(result.internals.TopFraction).toBe(topFraction);
          close('internals', fLow, result.internals.fLow, `${label} fLow`);
          close('internals', fHigh, result.internals.fHigh, `${label} fHigh`);
          close('internals', slope, result.internals.slope, `${label} slope`);
          close('internals', intercept, result.internals.intercept, `${label} intercept`);

          // LinearVInstrumentTuner.predictedNote, per fingering (getPredictedTuning).
          const fingerings = tuning.getFingering();
          expect(fingerings).toHaveLength(result.fingerings.length);
          fingerings.forEach((fingering, i) => {
            const row = result.fingerings[i];
            const target = getFrequencyTarget(fingering.getNote()!);
            let pmax: number | null = null;
            let pmin: number | null = null;
            let pnom: number | null = null;
            if (target !== 0.0) {
              const r = new PlayingRange(calculator, fingering);
              try {
                pmax = r.findXZero(target);
                pmin = r.findFmin(pmax);
              } catch (e) {
                rethrowUnlessNoPlayingRange(e);
                noPlayingRange++;
              }
              try {
                const v = slope * target + intercept;
                pnom = r.findZRatio(target, zRatio(target, windowLength, v));
              } catch (e) {
                rethrowUnlessNoPlayingRange(e);
                noPlayingRange++;
              }
            }
            const l = `${label} ${i} ${row.name}`;
            close('fmax', pmax, row.frequencyMax, `${l} fmax`);
            close('fmin', pmin, row.frequencyMin, `${l} fmin`);
            close('fnom', pnom, row.frequency, `${l} fnom`);
          });
        });
      }
    }
  }

  // Behaviour read in the Java code, no fixture.
  it('NoPlayingRange carries the frequency in a Java-like message', () => {
    const e = new NoPlayingRange(590);
    expect(e.message).toBe('No playing range near 590.0');
    expect(e.getFreq()).toBe(590);
  });
});

afterAll(() => {
  console.log(`PlayingRange: max relative error vs Java ${JSON.stringify(maxError)}, NoPlayingRange caught ${noPlayingRange}`);
});
