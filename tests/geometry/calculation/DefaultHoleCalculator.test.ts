// DefaultHoleCalculator (and its base HoleCalculator, which has no fixture of its own)
// against fixtures/java/bricks/<case>.json (blown air set): open and closed hole
// matrices of isolatedComponents, and the hole steps of chains.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Complex } from '../../../src/engine/math/Complex.ts';
import type { TransferMatrix } from '../../../src/engine/math/TransferMatrix.ts';
import { Hole } from '../../../src/engine/geometry/Hole.ts';
import { DefaultHoleCalculator } from '../../../src/engine/geometry/calculation/DefaultHoleCalculator.ts';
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

function makeHole(c: any): Hole {
  const hole = new Hole(c.borePosition, c.diameter, c.height);
  hole.setName(c.name);
  hole.setBoreDiameter(c.boreDiameter);
  return hole;
}

describe('DefaultHoleCalculator, blown air', () => {
  it('finds the bricks fixtures', () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  for (const file of cases) {
    const data = loadFixture(`bricks/${file}`);
    const air = data.header.air[0];
    const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
    const components: any[] = data.geometry.components;
    const calculator = new DefaultHoleCalculator();

    it(`${file}: uses the blown air set and the default calculator`, () => {
      expect(air.id).toBe('blown');
      expect(data.calculators.hole).toBe('DefaultHoleCalculator() holeSizeMult 1.0, fingerAdjustment 0.01');
    });

    it(`${file}: isolated open and closed hole matrices`, () => {
      const holes = components.filter((c) => c.type === 'hole');
      let count = 0;
      for (const iso of data.isolatedComponents) {
        for (const c of iso.components) {
          if (c.type !== 'hole') continue;
          const geom = holes[c.holeIndex];
          expect(geom.name).toBe(c.name);
          const hole = makeHole(geom);
          const label = `${file} f=${iso.f} ${c.name}`;
          expectMatrix(calculator.calcTransferMatrix(hole, true, iso.waveNumber, params), c.open, `${label} open`);
          expectMatrix(calculator.calcTransferMatrix(hole, false, iso.waveNumber, params), c.closed, `${label} closed`);
          count++;
        }
      }
      expect(count).toBeGreaterThan(0);
    });

    it(`${file}: hole steps of the chains`, () => {
      let count = 0;
      for (const chain of data.chains) {
        for (const step of chain.steps) {
          if (step.type !== 'hole') continue;
          const geom = components[step.componentIndex];
          expect(geom.name).toBe(step.name);
          const label = `${file} chain ${chain.name} f=${chain.f} ${step.name} ${step.open ? 'open' : 'closed'}`;
          expectMatrix(
            calculator.calcTransferMatrix(makeHole(geom), step.open, chain.waveNumber, params),
            step.transferMatrix,
            label,
          );
          count++;
        }
      }
      expect(count).toBeGreaterThan(0);
    });
  }

  it('reports the maximal relative error', () => {
    console.log(`DefaultHoleCalculator: max relative error ${maxError}`);
  });
});
