// TransferMatrix has no fixture of its own: it is tested through the chains of bricks/*.json.
import { describe, expect, it } from 'vitest';
import { Complex } from '../../src/engine/math/Complex.ts';
import { StateVector } from '../../src/engine/math/StateVector.ts';
import { TransferMatrix } from '../../src/engine/math/TransferMatrix.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

type Json = { re: number; im: number };

const CASES = ['feadog', 'optimized-d', 'samplepvc', 'samplepvc-d4just', 'samplepvc-d5just'];

const complex = (c: Json) => new Complex(c.re, c.im);

function expectComplex(actual: Complex, expected: Json, label: string): void {
  expectClose(actual.getReal(), expected.re, `${label}.re`);
  expectClose(actual.getImaginary(), expected.im, `${label}.im`);
}

describe.each(CASES)('TransferMatrix, %s', (name) => {
  const data = loadFixture(`bricks/${name}.json`);

  it('multiply gives every state vector of the chains', () => {
    expect(data.chains.length).toBeGreaterThan(0);
    for (const chain of data.chains) {
      const start = chain.termination.stateVector;
      let sv = new StateVector(complex(start.p), complex(start.u));
      expect(chain.steps.length).toBeGreaterThan(0);
      // Each product starts from the previous computed one, not from the fixture.
      chain.steps.forEach((step: any, i: number) => {
        const [[pp, pu], [up, uu]] = step.transferMatrix.map((row: Json[]) => row.map(complex));
        sv = new TransferMatrix(pp, pu, up, uu).multiply(sv);
        const label = `${chain.name} at ${chain.f} Hz, step ${i}`;
        expectComplex(sv.mP, step.stateVectorAfter.p, `${label}, p`);
        expectComplex(sv.mU, step.stateVectorAfter.u, `${label}, u`);
        expectComplex(sv.getImpedance(), step.stateVectorAfter.Z, `${label}, Z`);
      });
      expectComplex(sv.getImpedance(), chain.boreStateAtMouthpiece.Z, 'Z at mouthpiece');
    }
  });
});
