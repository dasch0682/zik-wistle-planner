// SimpleBoreSectionCalculator against the bore section matrices of
// fixtures/java/bricks/<case>.json (isolatedComponents and chains, blown air).
import { describe, expect, it } from 'vitest';
import { BoreSection } from '../../../src/engine/geometry/BoreSection.ts';
import { SimpleBoreSectionCalculator } from '../../../src/engine/geometry/calculation/SimpleBoreSectionCalculator.ts';
import type { TransferMatrix } from '../../../src/engine/math/TransferMatrix.ts';
import { PhysicalParameters } from '../../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../../support/fixtures.ts';

type Json = { re: number; im: number };

const cases = ['feadog', 'optimized-d', 'samplepvc', 'samplepvc-d4just', 'samplepvc-d5just'];
const calculator = new SimpleBoreSectionCalculator();

describe.each(cases)('SimpleBoreSectionCalculator, %s', (name) => {
  const data = loadFixture(`bricks/${name}.json`);
  const air = data.header.air[0];
  const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
  const components: any[] = data.geometry.components;
  const sections = components.filter((c) => c.type === 'boreSection');

  let maxError = 0;

  function expectMatrix(section: any, waveNumber: number, expected: Json[][], label: string): void {
    const bore = new BoreSection(section.length, section.leftRadius, section.rightRadius);
    const tm: TransferMatrix = calculator.calcTransferMatrix(bore, waveNumber, params);
    const actual = [tm.mPP, tm.mPU, tm.mUP, tm.mUU];
    expected.flat().forEach((value, i) => {
      for (const [part, a, e] of [
        ['re', actual[i]!.getReal(), value.re],
        ['im', actual[i]!.getImaginary(), value.im],
      ] as const) {
        maxError = Math.max(maxError, relativeError(a, e));
        expectClose(a, e, `${label} [${i}].${part}`);
      }
    });
  }

  it('isolated bore sections', () => {
    let count = 0;
    for (const set of data.isolatedComponents) {
      for (const c of set.components) {
        if (c.type !== 'boreSection') continue;
        count++;
        expectMatrix(sections[c.boreIndex], set.waveNumber, c.transferMatrix, `f=${set.f}, section ${c.boreIndex}`);
      }
    }
    expect(count).toBe(sections.length * data.isolatedComponents.length);
    expect(count).toBeGreaterThan(0);
  });

  it('bore sections of the chains', () => {
    let count = 0;
    for (const chain of data.chains) {
      for (const step of chain.steps) {
        if (step.type !== 'boreSection') continue;
        count++;
        const label = `${chain.name} f=${chain.f}, component ${step.componentIndex}`;
        expectMatrix(components[step.componentIndex], chain.waveNumber, step.transferMatrix, label);
      }
    }
    expect(count).toBe(sections.length * data.chains.length);
    expect(count).toBeGreaterThan(0);
    console.log(`SimpleBoreSectionCalculator ${name}: maximum relative error against Java ${maxError}`);
  });
});
