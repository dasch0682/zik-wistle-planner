// WhistleCalculator, DefaultInstrumentCalculator and InstrumentCalculator against
// fixtures/java/bricks/<case>.json, impedance[].points: Z = calcZ(f, fingering),
// gain = calcGain(f, Z), reflectance = calcReflectionCoefficient(f, fingering),
// blown air set. The Java program wires the calculator as WhistleStudyModel does:
// new WhistleCalculator(), setPhysicalParameters, isCompatible, setInstrument.
// Instrument and Tuning come from fixtures/inputs/ through tests/support/inputs.ts.
// InstrumentCalculator and DefaultInstrumentCalculator have no fixture of their own.

import { afterAll, describe, expect, it } from 'vitest';
import { Complex } from '../../src/engine/math/Complex.ts';
import { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../support/fixtures.ts';
import { cases, loadCase, loadInstrument } from '../support/inputs.ts';

type Json = { re: number; im: number };

let maxError = 0;

function close(actual: number, expected: number, label: string): void {
  maxError = Math.max(maxError, relativeError(actual, expected));
  expectClose(actual, expected, label);
}

function expectComplex(actual: Complex, expected: Json, label: string): void {
  close(actual.getReal(), expected.re, `${label}.re`);
  close(actual.getImaginary(), expected.im, `${label}.im`);
}

describe('WhistleCalculator against the Java bricks impedance', () => {
  it('covers the 5 cases of index.json', () => {
    expect(cases.map((c) => c.id)).toEqual([
      'samplepvc',
      'feadog',
      'optimized-d',
      'samplepvc-d5just',
      'samplepvc-d4just',
    ]);
  });

  it.each(cases.map((c) => [c.id, c] as const))('%s: Z, gain and reflectance', (_id, c) => {
    const data = loadFixture(c.bricksFixture.replace(/^fixtures\/java\//, ''));
    const air = data.header.air[0];
    expect(air.id).toBe('blown');
    const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
    const { instrument, tuning } = loadCase(c.id);

    const calculator = new WhistleCalculator();
    calculator.setPhysicalParameters(params);
    expect(calculator.isCompatible(instrument)).toBe(true);
    calculator.setInstrument(instrument);

    const fingerings = tuning.getFingering();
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
        close(calculator.calcGain(p.f, fingering), p.gain, `${label} gain(fingering)`);
        expectComplex(calculator.calcReflectionCoefficient(p.f, fingering), p.reflectance, `${label} reflectance`);
        points++;
      }
    }
    expect(points).toBeGreaterThan(0);
  });

  // Behaviour read in the Java code, no fixture.
  it('converts the instrument in its (instrument, params) constructor', () => {
    const instrument = loadInstrument('FeadogMk1');
    const params = new PhysicalParameters(27, 'C', 98.4, 100, 0.04);
    const calculator = new WhistleCalculator(instrument, params);
    expect(calculator.getInstrument()).toBe(instrument);
    expect(calculator.getPhysicalParameters()).toBe(params);
    expect(instrument.convertToMetres()).toBe(false);
    expect(instrument.getComponents().length).toBeGreaterThan(0);
  });

  it('isCompatible needs a fipple mouthpiece', () => {
    const calculator = new WhistleCalculator();
    expect(calculator.isCompatible(null)).toBe(false);
    expect(calculator.isCompatible(new Instrument())).toBe(false);
    expect(calculator.isCompatible(loadInstrument('SamplePVC-Whistle'))).toBe(true);
  });

  afterAll(() => {
    console.log(`WhistleCalculator: max relative error ${maxError}`);
  });
});
