// Complex has no fixture of its own: it is tested through bricks/ and physical-parameters.json,
// using relations between Java fields.
import { describe, expect, it } from 'vitest';
import { Complex } from '../../src/engine/math/Complex.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

type Json = { re: number; im: number };
const toComplex = (z: Json) => new Complex(z.re, z.im);

function expectComplex(actual: Complex, expected: Json, label: string, relTol?: number): void {
  expectClose(actual.getReal(), expected.re, `${label} re`, relTol);
  expectClose(actual.getImaginary(), expected.im, `${label} im`, relTol);
}

const CASES = ['feadog', 'optimized-d', 'samplepvc', 'samplepvc-d4just', 'samplepvc-d5just'];
const air = loadFixture('physical-parameters.json').sets.find((s: any) => s.air.id === 'blown');
const rho: number = air.getters.rho;
const speedOfSound: number = air.getters.speedOfSound;

describe.each(CASES)('bricks/%s', (name) => {
  const data = loadFixture(`bricks/${name}.json`);

  it('matrix * state vector (multiply, add) and Z = p/u (divide)', () => {
    let count = 0;
    for (const chain of data.chains) {
      let state = chain.termination.stateVector;
      for (const step of chain.steps) {
        const next = step.stateVectorAfter;
        if (!next) continue;
        if (step.transferMatrix) {
          const [[pp, pu], [up, uu]] = step.transferMatrix.map((row: Json[]) => row.map(toComplex));
          const p = toComplex(state.p);
          const u = toComplex(state.u);
          const label = `${chain.name} ${chain.f} Hz component ${step.componentIndex}`;
          expectComplex(pp.multiply(p).add(pu.multiply(u)), next.p, `${label} p`);
          expectComplex(up.multiply(p).add(uu.multiply(u)), next.u, `${label} u`);
          if (next.Z.re !== null) expectComplex(toComplex(next.p).divide(toComplex(next.u)), next.Z, `${label} Z`);
          count++;
        }
        state = next;
      }
    }
    expect(count).toBeGreaterThan(0);
  });

  it('loop gain = G0 * f * rho / |Z| (abs)', () => {
    const gainFactor: number = data.geometry.mouthpiece.gainFactor;
    for (const fingering of data.impedance) {
      for (const point of fingering.points) {
        expectClose((gainFactor * point.f * rho) / toComplex(point.Z).abs(), point.gain, `${fingering.name} ${point.f}`);
      }
    }
  });

  it('reflectance = (Z - Z0)/(Z + Z0) (subtract and add a real)', () => {
    const radius: number = data.geometry.mouthpiece.boreDiameter / 2;
    const z0 = (rho * speedOfSound) / (Math.PI * radius * radius);
    for (const fingering of data.impedance) {
      for (const point of fingering.points) {
        const z = toComplex(point.Z);
        expectComplex(z.subtract(z0).divide(z.add(z0)), point.reflectance, `${fingering.name} ${point.f}`);
      }
    }
  });
});

describe('physical-parameters', () => {
  it('complex wave number (I * real, valueOf * real, add)', () => {
    for (const s of air.samples) {
      const alpha = (1 / s.radius) * Math.sqrt(s.waveNumber) * air.privateFields.mAlphaConstant;
      const actual = Complex.I.multiply(s.waveNumber).add(Complex.valueOf(1, 1).multiply(alpha));
      expectComplex(actual, s.complexWaveNumber, `${s.f} Hz r=${s.radius}`);
    }
  });
});

describe('bricks/tube cylinder', () => {
  const cylinders = loadFixture('bricks/tube.json').matrices.filter((m: any) => m.calcCylinderMatrix);

  it.each<any>(cylinders)('cosh, sinh, cos, sin at $f Hz', (m: any) => {
    const [[a, b], [c]] = m.calcCylinderMatrix;
    const zc = (rho * speedOfSound) / (Math.PI * m.radius * m.radius);
    const epsilon = air.privateFields.mAlphaConstant / (m.radius * Math.sqrt(m.waveNumber));
    const gammaL = new Complex(epsilon, 1 + epsilon).multiply(m.waveNumber * m.length);
    expectComplex(gammaL.cosh(), a, 'cosh');
    expectComplex(gammaL.sinh().multiply(zc), b, 'sinh * Zc');
    expectComplex(gammaL.sinh().divide(zc), c, 'sinh / Zc');
    // cos(iz) = cosh(z), sin(iz) = i sinh(z)
    const iz = Complex.I.multiply(gammaL);
    expectComplex(iz.cos(), a, 'cos');
    expectComplex(iz.sin().divide(Complex.I).divide(zc), c, 'sin');
  });
});

// Expected values read from Complex.java 3.6.1.
describe('special values', () => {
  const parts = (z: Complex) => [z.getReal(), z.getImaginary()];
  const inf = new Complex(Infinity, 0);
  const one = Complex.ONE;

  it('multiply', () => {
    expect(parts(one.multiply(inf))).toEqual([Infinity, Infinity]);
    expect(parts(one.multiply(-Infinity))).toEqual([Infinity, Infinity]);
    expect(parts(inf.multiply(NaN))).toEqual([NaN, NaN]);
  });

  it('divide', () => {
    expect(parts(one.divide(Complex.ZERO))).toEqual([NaN, NaN]);
    expect(parts(one.divide(0))).toEqual([NaN, NaN]);
    expect(parts(one.divide(inf))).toEqual([0, 0]);
    expect(parts(one.divide(Infinity))).toEqual([0, 0]);
    expect(parts(inf.divide(Infinity))).toEqual([NaN, NaN]);
  });

  it('abs', () => {
    expect(new Complex(NaN, Infinity).abs()).toBeNaN();
    expect(new Complex(0, -Infinity).abs()).toBe(Infinity);
    expect(Complex.ZERO.abs()).toBe(0);
    // no overflow on large parts
    expectClose(new Complex(3e200, 4e200).abs(), 5e200);
  });

  it('a NaN part spreads to both parts', () => {
    const z = new Complex(1, NaN);
    for (const result of [z.add(1), z.subtract(one), one.add(z), z.sin(), z.cosh()]) {
      expect(parts(result)).toEqual([NaN, NaN]);
    }
  });
});
