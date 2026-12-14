// UnflangedEndCalculator against the terminations of fixtures/java/bricks/*.json (blown air set).
// TerminationCalculator, its abstract base, is exercised through it.
import { describe, expect, it } from 'vitest';
import { UnflangedEndCalculator } from '../../../src/engine/geometry/calculation/UnflangedEndCalculator.ts';
import { Termination } from '../../../src/engine/geometry/Termination.ts';
import type { StateVector } from '../../../src/engine/math/StateVector.ts';
import { PhysicalParameters } from '../../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture } from '../../support/fixtures.ts';

type Json = { re: number; im: number };
type JsonVector = { p: Json; u: Json; Z: Json };

const bricks = ['feadog', 'optimized-d', 'samplepvc', 'samplepvc-d4just', 'samplepvc-d5just'];

function load(brick: string) {
  const data = loadFixture(`bricks/${brick}.json`);
  const air = data.header.air[0];
  const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
  const termination = new Termination();
  termination.setBorePosition(data.geometry.termination.borePosition);
  termination.setBoreDiameter(data.geometry.termination.boreDiameter);
  termination.setFlangeDiameter(data.geometry.termination.flangeDiameter);
  return { data, params, termination };
}

function expectVector(actual: StateVector, expected: JsonVector, label: string): void {
  expectClose(actual.mP.getReal(), expected.p.re, `${label} p.re`);
  expectClose(actual.mP.getImaginary(), expected.p.im, `${label} p.im`);
  expectClose(actual.mU.getReal(), expected.u.re, `${label} u.re`);
  expectClose(actual.mU.getImaginary(), expected.u.im, `${label} u.im`);
  // Z is null in the fixture when it is not finite (closed end).
  if (expected.Z.re !== null) {
    expectClose(actual.getImpedance().getReal(), expected.Z.re, `${label} Z.re`);
    expectClose(actual.getImpedance().getImaginary(), expected.Z.im, `${label} Z.im`);
  }
}

describe.each(bricks)('UnflangedEndCalculator, %s', (brick) => {
  const { data, params, termination } = load(brick);
  const calculator = new UnflangedEndCalculator();

  it('isolated termination, open and closed', () => {
    expect(data.isolatedComponents.length).toBeGreaterThan(0);
    for (const item of data.isolatedComponents) {
      const open = calculator.calcStateVector(termination, true, item.waveNumber, params);
      expectVector(open, item.termination.open, `f=${item.f} open`);
      const closed = calculator.calcStateVector(termination, false, item.waveNumber, params);
      expectVector(closed, item.termination.closed, `f=${item.f} closed`);
    }
  });

  it('termination at the start of each chain', () => {
    expect(data.chains.length).toBeGreaterThan(0);
    for (const chain of data.chains) {
      const { isOpenEnd, stateVector } = chain.termination;
      const actual = calculator.calcStateVector(termination, isOpenEnd, chain.waveNumber, params);
      expectVector(actual, stateVector, `${chain.name} f=${chain.f}`);
    }
  });
});
