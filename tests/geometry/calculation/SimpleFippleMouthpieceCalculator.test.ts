// SimpleFippleMouthpieceCalculator (and its base MouthpieceCalculator) against
// fixtures/java/bricks/<case>.json (blown air set): isolatedComponents[].mouthpiece
// (windowZ, transferMatrix, headspaceStateVector) and the last step of each chain
// (boreStateAtMouthpiece -> finalStateVector).
// The mouthpiece and its headspace are built from geometry.mouthpiece (metres): the
// headspace is the one Instrument.updateComponents produces (see Instrument.test.ts).
// MouthpieceCalculator has no fixture of its own: its identity case is checked below
// from the Java code (MouthpieceCalculator.java, TransferMatrix.makeIdentity).
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Complex } from '../../../src/engine/math/Complex.ts';
import { StateVector } from '../../../src/engine/math/StateVector.ts';
import type { TransferMatrix } from '../../../src/engine/math/TransferMatrix.ts';
import { BoreSection } from '../../../src/engine/geometry/BoreSection.ts';
import { Fipple } from '../../../src/engine/geometry/Fipple.ts';
import { Mouthpiece } from '../../../src/engine/geometry/Mouthpiece.ts';
import { MouthpieceCalculator } from '../../../src/engine/geometry/calculation/MouthpieceCalculator.ts';
import { SimpleFippleMouthpieceCalculator } from '../../../src/engine/geometry/calculation/SimpleFippleMouthpieceCalculator.ts';
import { PhysicalParameters } from '../../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../../support/fixtures.ts';

type Json = { re: number; im: number };

const cases = readdirSync(new URL('../../../fixtures/java/bricks/', import.meta.url))
  .filter((f) => f.endsWith('.json') && f !== 'tube.json')
  .sort();

let maxError = 0;

function close(actual: number, expected: number, label: string): void {
  maxError = Math.max(maxError, relativeError(actual, expected));
  expectClose(actual, expected, label);
}

function expectComplex(actual: Complex, expected: Json, label: string): void {
  close(actual.getReal(), expected.re, `${label}.re`);
  close(actual.getImaginary(), expected.im, `${label}.im`);
}

function expectMatrix(tm: TransferMatrix, expected: Json[][], label: string): void {
  expectComplex(tm.mPP, expected[0]![0]!, `${label} PP`);
  expectComplex(tm.mPU, expected[0]![1]!, `${label} PU`);
  expectComplex(tm.mUP, expected[1]![0]!, `${label} UP`);
  expectComplex(tm.mUU, expected[1]![1]!, `${label} UU`);
}

function expectState(sv: StateVector, expected: { p: Json; u: Json; Z: Json }, label: string): void {
  expectComplex(sv.mP, expected.p, `${label} p`);
  expectComplex(sv.mU, expected.u, `${label} u`);
  expectComplex(sv.getImpedance(), expected.Z, `${label} Z`);
}

function toComplex(c: Json): Complex {
  return new Complex(c.re, c.im);
}

function makeMouthpiece(m: any): Mouthpiece {
  const fipple = new Fipple();
  fipple.setWindowLength(m.fipple.windowLength);
  fipple.setWindowWidth(m.fipple.windowWidth);
  fipple.setWindowHeight(m.fipple.windowHeight);
  fipple.setWindwayLength(m.fipple.windwayLength);
  fipple.setWindwayHeight(m.fipple.windwayHeight);
  fipple.setFippleFactor(m.fipple.fippleFactor);
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(m.position);
  mouthpiece.setBeta(m.beta);
  mouthpiece.setFipple(fipple);
  mouthpiece.setBoreDiameter(m.boreDiameter);
  mouthpiece.setHeadspace(
    m.headspace.map((s: any) => {
      const section = new BoreSection(s.length, s.leftRadius, s.rightRadius);
      section.setRightBorePosition(s.rightBorePosition);
      return section;
    }),
  );
  return mouthpiece;
}

/** Exposes the protected methods that the fixtures record. */
class Exposed extends SimpleFippleMouthpieceCalculator {
  transferMatrix(m: Mouthpiece, k: number, p: PhysicalParameters): TransferMatrix {
    return this.calcTransferMatrix(m, k, p);
  }

  headspace(m: Mouthpiece, k: number, p: PhysicalParameters): StateVector {
    return this.calcHeadspace_transmission(m.getHeadspace()!, k, p);
  }
}

describe('SimpleFippleMouthpieceCalculator, blown air', () => {
  it('finds the bricks fixtures', () => {
    expect(cases.length).toBe(5);
  });

  for (const file of cases) {
    const data = loadFixture(`bricks/${file}`);
    const air = data.header.air[0];
    const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
    const mouthpiece = makeMouthpiece(data.geometry.mouthpiece);
    const calculator = new Exposed();

    it(`${file}: uses the blown air set and the simple fipple calculator`, () => {
      expect(air.id).toBe('blown');
      expect(data.calculators.mouthpiece).toBe('SimpleFippleMouthpieceCalculator');
      expect(mouthpiece.getHeadspace()!.length).toBeGreaterThan(0);
    });

    it(`${file}: isolated window impedance, matrix and headspace`, () => {
      for (const iso of data.isolatedComponents) {
        const label = `${file} f=${iso.f}`;
        const expected = iso.mouthpiece;
        const freq = params.calcFrequency(iso.waveNumber);
        expectComplex(calculator.calcZ(mouthpiece, freq, params), expected.windowZ, `${label} windowZ`);
        expectMatrix(calculator.transferMatrix(mouthpiece, iso.waveNumber, params), expected.transferMatrix, `${label} matrix`);
        expectState(calculator.headspace(mouthpiece, iso.waveNumber, params), expected.headspaceStateVector, `${label} headspace`);
      }
      expect(data.isolatedComponents.length).toBeGreaterThan(0);
    });

    it(`${file}: final step of the chains`, () => {
      for (const chain of data.chains) {
        const bore = chain.boreStateAtMouthpiece;
        const boreState = new StateVector(toComplex(bore.p), toComplex(bore.u));
        const label = `${file} chain ${chain.name} f=${chain.f}`;
        expectState(calculator.calcStateVector(boreState, mouthpiece, chain.waveNumber, params), chain.finalStateVector, label);
      }
      expect(data.chains.length).toBeGreaterThan(0);
    });
  }

  it('reports the maximal relative error', () => {
    console.log(`SimpleFippleMouthpieceCalculator: max relative error ${maxError}`);
  });
});

describe('MouthpieceCalculator (no fixture: read in MouthpieceCalculator.java)', () => {
  it('returns the bore state unchanged for a flow-node mouthpiece (identity matrix)', () => {
    const boreState = new StateVector(new Complex(0.3, -1.2), new Complex(2.5e-6, 4e-7));
    const sv = new MouthpieceCalculator().calcStateVector(boreState, new Mouthpiece(), 10, new PhysicalParameters(20, 'C'));
    expect([sv.mP, sv.mU]).toEqual([boreState.mP, boreState.mU]);
  });
});
