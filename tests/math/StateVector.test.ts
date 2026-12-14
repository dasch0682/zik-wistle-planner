// StateVector has no fixture of its own: it is tested through bricks/*.json.
import { describe, expect, it } from 'vitest';
import { Complex } from '../../src/engine/math/Complex.ts';
import { StateVector } from '../../src/engine/math/StateVector.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

/** JSON null stands for NaN or infinity. */
type Json = { re: number | null; im: number | null };
type Sv = { p: Json; u: Json; Z: Json };

const CASES = ['feadog', 'optimized-d', 'samplepvc', 'samplepvc-d4just', 'samplepvc-d5just'];
const blown = loadFixture('physical-parameters.json').sets.find((s: any) => s.air.id === 'blown').getters;

const complex = (c: Json) => new Complex(c.re!, c.im!);
const vector = (s: Sv) => new StateVector(complex(s.p), complex(s.u));

function expectComplex(actual: Complex, expected: Json, label: string): void {
  for (const [value, ref, part] of [
    [actual.getReal(), expected.re, 're'],
    [actual.getImaginary(), expected.im, 'im'],
  ] as const) {
    if (ref === null) expect(Number.isFinite(value), `${label}.${part}`).toBe(false);
    else expectClose(value, ref, `${label}.${part}`);
  }
}

/** Every {p, u, Z} object found in a fixture. */
function stateVectors(node: any): Sv[] {
  if (node === null || typeof node !== 'object') return [];
  if ('p' in node && 'u' in node && 'Z' in node) return [node];
  return Object.values(node).flatMap(stateVectors);
}

describe.each(CASES)('StateVector, %s', (name) => {
  const data = loadFixture(`bricks/${name}.json`);

  it('getImpedance matches every {p, u, Z}', () => {
    const all = stateVectors(data);
    expect(all.length).toBeGreaterThan(0);
    for (const s of all) expectComplex(vector(s).getImpedance(), s.Z, 'Z');
  });

  it('builds the termination from its impedance, and the closed end', () => {
    for (const { f, termination } of data.isolatedComponents) {
      const open = new StateVector(complex(termination.open.Z));
      expectComplex(open.mP, termination.open.p, `p at ${f} Hz`);
      expectComplex(open.mU, termination.open.u, `u at ${f} Hz`);
      const closed = StateVector.ClosedEnd();
      expectComplex(closed.mP, termination.closed.p, `closed p at ${f} Hz`);
      expectComplex(closed.mU, termination.closed.u, `closed u at ${f} Hz`);
    }
  });

  it('parallel with the headspace gives the mouthpiece step', () => {
    let checked = 0;
    for (const chain of data.chains) {
      const isolated = data.isolatedComponents.find((i: any) => i.f === chain.f);
      if (!isolated) continue;
      const { headspaceStateVector, transferMatrix } = isolated.mouthpiece;
      const sv = vector(chain.boreStateAtMouthpiece).parallel(vector(headspaceStateVector));
      const [[pp, pu], [up, uu]] = transferMatrix.map((row: Json[]) => row.map(complex));
      expectComplex(pp.multiply(sv.mP).add(pu.multiply(sv.mU)), chain.finalStateVector.p, 'p');
      expectComplex(up.multiply(sv.mP).add(uu.multiply(sv.mU)), chain.finalStateVector.u, 'u');
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('getReflectance matches the reflectance of the chain', () => {
    const r = data.geometry.mouthpiece.boreDiameter / 2;
    // PhysicalParameters.calcZ0.
    const z0 = (blown.rho * blown.speedOfSound) / (Math.PI * r * r);
    let checked = 0;
    for (const chain of data.chains) {
      const entry = data.impedance.find((i: any) => i.index === chain.fingeringIndex);
      const point = entry.points.find((p: any) => p.f === chain.f);
      if (!point) continue;
      const reflectance = vector(chain.finalStateVector).getReflectance(z0);
      expectComplex(reflectance, point.reflectance, `reflectance at ${chain.f} Hz`);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('StateVector constructors', () => {
  it('handles the default, the copy and an infinite real part', () => {
    expect(new StateVector().mP).toBe(Complex.ZERO);
    const closed = StateVector.ClosedEnd();
    expect(new StateVector(closed).mP).toBe(closed.mP);
    expect(new StateVector(new Complex(Infinity, 0)).mP.getReal()).toBe(1);
    expect(new StateVector(new Complex(-Infinity, 0)).mP.getReal()).toBe(-1);
    expect(new StateVector(new Complex(-Infinity, 0)).mU.getReal()).toBe(0);
  });
});
