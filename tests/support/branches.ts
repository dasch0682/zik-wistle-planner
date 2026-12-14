// Shared checks of tests/branches/<case>.test.ts against fixtures/java/branches/<case>.json
// (produced by tools/java-fixtures BranchFixtures.java, blown air set).
//
// Wiring as the Java program: StudyModel.getInstrument (updateComponents on the
// instrument still in its file unit), then WhistleCalculator.setInstrument (converts
// to metres in place, updateComponents again). Each run builds a fresh Instrument,
// because setInstrument converts the caller's object in place.

import { describe, expect, it } from 'vitest';
import { BoreSection } from '../../src/engine/geometry/BoreSection.ts';
import { Hole } from '../../src/engine/geometry/Hole.ts';
import type { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { Complex } from '../../src/engine/math/Complex.ts';
import { InstrumentTuner } from '../../src/engine/modelling/InstrumentTuner.ts';
import { LinearVInstrumentTuner } from '../../src/engine/modelling/LinearVInstrumentTuner.ts';
import { SimpleInstrumentTuner } from '../../src/engine/modelling/SimpleInstrumentTuner.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { Note } from '../../src/engine/note/Note.ts';
import type { Tuning } from '../../src/engine/note/Tuning.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from './fixtures.ts';
import { loadInstrument, loadTuning } from './inputs.ts';

// cents is 1200*log2 of a ratio close to 1: compared with an absolute tolerance.
const CENTS_TOL = 1e-8;

export interface BranchData {
  header: { air: { id: string; temperature: number; pressure: number; relativeHumidity: number; xCO2: number }[] };
  case: { id: string; modifications: string[]; javaBranches: string[] };
  instrument: string;
  tuning: string;
  geometry: any;
  impedance: any[];
  chains: any[];
  results: { linearV5: any; simple: any };
}

export function loadBranch(id: string): BranchData {
  return loadFixture<BranchData>(`branches/${id}.json`);
}

function paramsOf(data: BranchData): PhysicalParameters {
  const air = data.header.air[0]!;
  expect(air.id).toBe('blown');
  return new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
}

/** Instrument as StudyModel.getInstrument returns it: in its file unit, components built. */
function freshInstrument(data: BranchData): Instrument {
  const instrument = loadInstrument(data.instrument);
  instrument.updateComponents();
  return instrument;
}

/** Calculator ready for evaluation, with its own copy of the instrument (metres). */
export function readyCalculator(data: BranchData): { calculator: WhistleCalculator; instrument: Instrument } {
  const instrument = freshInstrument(data);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(paramsOf(data));
  expect(calculator.isCompatible(instrument)).toBe(true);
  calculator.setInstrument(instrument);
  return { calculator, instrument };
}

function close(actual: number | null, expected: number | null, label: string): void {
  if (actual === null || expected === null) {
    expect(actual, label).toBe(expected);
    return;
  }
  expectClose(actual, expected, label);
}

function expectComplex(actual: Complex, expected: { re: number; im: number }, label: string): void {
  close(actual.getReal(), expected.re, `${label}.re`);
  close(actual.getImaginary(), expected.im, `${label}.im`);
}

function expectSection(actual: unknown, expected: any, label: string): void {
  expect(actual, label).toBeInstanceOf(BoreSection);
  const section = actual as BoreSection;
  expectClose(section.getLength(), expected.length, `${label} length`);
  expectClose(section.getLeftRadius(), expected.leftRadius, `${label} leftRadius`);
  expectClose(section.getRightRadius(), expected.rightRadius, `${label} rightRadius`);
  expectClose(section.getRightBorePosition(), expected.rightBorePosition, `${label} rightBorePosition`);
}

function predict(data: BranchData, level: number | null, tuning: Tuning): { tuner: InstrumentTuner; predicted: Tuning } {
  const params = paramsOf(data);
  const instrument = freshInstrument(data);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(params);
  const tuner = level === null ? new SimpleInstrumentTuner() : new LinearVInstrumentTuner(level);
  tuner.setParams(params);
  tuner.setInstrument(instrument);
  tuner.setTuning(tuning);
  tuner.setCalculator(calculator);
  // InstrumentTuner.showTuning.
  calculator.setInstrument(instrument);
  calculator.setPhysicalParameters(params);
  return { tuner, predicted: tuner.getPredictedTuning() };
}

/** Registers the standard checks of a branch case in the current file. */
export function branchTests(id: string): void {
  const data = loadBranch(id);

  describe(`branch ${id}: geometry, impedance and predicted tuning against Java`, () => {
    it('geometry after conversion to metres: headspace, components, termination', () => {
      const { instrument } = readyCalculator(data);
      const expected = data.geometry;
      const mouthpiece = instrument.getMouthpiece()!;
      expectClose(mouthpiece.getPosition(), expected.mouthpiece.position, 'position');
      expectClose(mouthpiece.getBoreDiameter(), expected.mouthpiece.boreDiameter, 'boreDiameter');
      const headspace = mouthpiece.getHeadspace()!;
      expect(headspace).toHaveLength(expected.mouthpiece.headspace.length);
      expected.mouthpiece.headspace.forEach((e: any, i: number) => expectSection(headspace[i], e, `headspace ${i}`));

      const components = instrument.getComponents();
      expect(components).toHaveLength(expected.components.length);
      expected.components.forEach((e: any, i: number) => {
        const label = `component ${i}`;
        if (e.type === 'boreSection') {
          expectSection(components[i], e, label);
          return;
        }
        expect(components[i], label).toBeInstanceOf(Hole);
        const hole = components[i] as Hole;
        expect(hole.getName()).toBe(e.name);
        expectClose(hole.getBorePosition(), e.borePosition, `${label} borePosition`);
        expectClose(hole.getDiameter(), e.diameter, `${label} diameter`);
        expectClose(hole.getHeight(), e.height, `${label} height`);
        expectClose(hole.getBoreDiameter(), e.boreDiameter, `${label} boreDiameter`);
      });

      const termination = instrument.getTermination()!;
      expectClose(termination.getBorePosition(), expected.termination.borePosition, 'termination position');
      expectClose(termination.getBoreDiameter(), expected.termination.boreDiameter, 'termination diameter');
      expectClose(termination.getFlangeDiameter(), expected.termination.flangeDiameter, 'flange');
    });

    it('impedance, gain and reflectance per fingering', () => {
      const { calculator } = readyCalculator(data);
      const fingerings = loadTuning(data.tuning).getFingering();
      expect(fingerings).toHaveLength(data.impedance.length);
      let points = 0;
      for (const row of data.impedance) {
        const fingering = fingerings[row.index]!;
        expect(fingering.getNote()!.getName()).toBe(row.name);
        for (const p of row.points) {
          const label = `${row.name} ${p.f} Hz`;
          const Z = calculator.calcZ(p.f, fingering);
          expectComplex(Z, p.Z, `${label} Z`);
          close(calculator.calcGain(p.f, Z), p.gain, `${label} gain`);
          expectComplex(calculator.calcReflectionCoefficient(p.f, fingering), p.reflectance, `${label} reflectance`);
          points++;
        }
      }
      expect(points).toBeGreaterThan(0);
    });

    it('LinearV(5) predicted tuning', () => {
      const result = data.results.linearV5;
      const tuning = loadTuning(data.tuning);
      const { tuner, predicted } = predict(data, 5, tuning);
      const linearV = tuner as LinearVInstrumentTuner;
      for (const name of ['BottomFraction', 'TopFraction', 'fLow', 'fHigh', 'slope', 'intercept'] as const) {
        close(linearV[name], result.internals[name], name);
      }
      expectRows(tuner, predicted, tuning, result.fingerings);
    });

    it('Simple predicted tuning', () => {
      const tuning = loadTuning(data.tuning);
      const { tuner, predicted } = predict(data, null, tuning);
      expectRows(tuner, predicted, tuning, data.results.simple.fingerings);
    });
  });
}

function expectRows(tuner: InstrumentTuner, predicted: Tuning, tuning: Tuning, rows: any[]): void {
  const targets = tuning.getFingering();
  expect(predicted.getFingering()).toHaveLength(rows.length);
  targets.forEach((target, i) => {
    const row = rows[i];
    const fingering = predicted.getFingering()[i]!;
    const note = fingering.getNote()!;
    const label = `${i} ${row.name}`;
    expect(note.getName(), label).toBe(row.name);
    expect(fingering.getOpenEnd(), `${label} openEnd`).toBe(target.getOpenEnd());
    close(note.getFrequency(), row.frequency, `${label} fnom`);
    close(note.getFrequencyMin(), row.frequencyMin, `${label} fmin`);
    close(note.getFrequencyMax(), row.frequencyMax, `${label} fmax`);
    close(tuner.predictedFrequency(target), row.predictedFrequency, `${label} predictedFrequency`);
    const nominal = target.getNote()!.getFrequency();
    if (nominal === null || note.getFrequency() === null) {
      expect(row.cents, label).toBeNull();
    } else {
      expect(Math.abs(Note.cents(nominal, note.getFrequency()!) - row.cents), `${label} cents`).toBeLessThan(CENTS_TOL);
    }
  });
}

/** Largest relative gap between the LinearV(5) frequencies of a branch case and of a base case (Java against Java). */
export function maxFrequencyGap(data: BranchData, baseFixture: string): number {
  const base = loadFixture(baseFixture).results.blown.linearV['5'].fingerings;
  let gap = 0;
  data.results.linearV5.fingerings.forEach((row: any, i: number) => {
    gap = Math.max(gap, relativeError(row.frequency, base[i].frequency));
  });
  return gap;
}
