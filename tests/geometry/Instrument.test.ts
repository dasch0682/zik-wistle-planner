// Instrument (and SortedPositionList) have no fixture of their own: they are
// checked against `geometry` of fixtures/java/bricks/. The instruments are built
// from the XML files (mm) of fixtures/inputs/.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BorePoint } from '../../src/engine/geometry/BorePoint.ts';
import { BoreSection } from '../../src/engine/geometry/BoreSection.ts';
import { Fipple } from '../../src/engine/geometry/Fipple.ts';
import { Hole } from '../../src/engine/geometry/Hole.ts';
import { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { Mouthpiece } from '../../src/engine/geometry/Mouthpiece.ts';
import { Termination } from '../../src/engine/geometry/Termination.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

const cases = [
  ['samplepvc', 'SamplePVC-Whistle'],
  ['samplepvc-d4just', 'SamplePVC-Whistle'],
  ['samplepvc-d5just', 'SamplePVC-Whistle'],
  ['optimized-d', 'Optimized-D-Whistle'],
  ['feadog', 'FeadogMk1'],
] as const;

function blocks(element: string, xml: string): string[] {
  return [...xml.matchAll(new RegExp(`<${element}>([\\s\\S]*?)</${element}>`, 'g'))].map((m) => m[1]!);
}

function text(element: string, xml: string): string | null {
  return blocks(element, xml)[0] ?? null;
}

function num(element: string, xml: string): number {
  const value = text(element, xml);
  if (value === null) throw new Error(`missing <${element}>`);
  return Number(value);
}

function load(name: string): Instrument {
  const xml = readFileSync(new URL(`../../fixtures/inputs/${name}.xml`, import.meta.url), 'utf8');
  const instrument = new Instrument();
  instrument.setLengthType('MM');

  const block = text('mouthpiece', xml)!;
  const fipple = new Fipple();
  fipple.setWindowLength(num('windowLength', block));
  fipple.setWindowWidth(num('windowWidth', block));
  fipple.setWindowHeight(num('windowHeight', block));
  fipple.setWindwayLength(num('windwayLength', block));
  fipple.setWindwayHeight(num('windwayHeight', block));
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(num('position', block));
  mouthpiece.setBeta(num('beta', block));
  mouthpiece.setFipple(fipple);
  instrument.setMouthpiece(mouthpiece);

  for (const point of blocks('borePoint', xml)) {
    instrument.addBorePoint(new BorePoint(num('borePosition', point), num('boreDiameter', point)));
  }
  for (const h of blocks('hole', xml)) {
    const hole = new Hole(num('borePosition', h), num('diameter', h), num('height', h));
    hole.setName(text('name', h));
    instrument.addHole(hole);
  }
  const termination = new Termination();
  termination.setFlangeDiameter(num('flangeDiameter', text('termination', xml)!));
  instrument.setTermination(termination);
  return instrument;
}

function expectSection(actual: unknown, expected: any, label: string): void {
  expect(actual, label).toBeInstanceOf(BoreSection);
  const section = actual as BoreSection;
  expectClose(section.getLength(), expected.length, `${label} length`);
  expectClose(section.getLeftRadius(), expected.leftRadius, `${label} leftRadius`);
  expectClose(section.getRightRadius(), expected.rightRadius, `${label} rightRadius`);
  expectClose(section.getRightBorePosition(), expected.rightBorePosition, `${label} rightBorePosition`);
}

describe('Instrument against the Java bricks geometry', () => {
  it.each(cases)('%s: components, headspace and termination', (brick, input) => {
    const expected = loadFixture(`bricks/${brick}.json`).geometry;
    const instrument = load(input);
    expect(instrument.convertToMetres()).toBe(true);
    expect(instrument.convertToMetres()).toBe(false);
    instrument.updateComponents();

    const mouthpiece = instrument.getMouthpiece()!;
    expectClose(mouthpiece.getPosition(), expected.mouthpiece.position, 'position');
    expectClose(mouthpiece.getBoreDiameter(), expected.mouthpiece.boreDiameter, 'boreDiameter');
    expectClose(mouthpiece.getGainFactor()!, expected.mouthpiece.gainFactor, 'gainFactor');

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
      expect(e.type).toBe('hole');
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

  // No fixture for the cases below: behaviour read in Instrument.java.
  it('does not depend on the order of the input lists', () => {
    const sorted = load('SamplePVC-Whistle');
    const reversed = load('SamplePVC-Whistle');
    reversed.getBorePoint().reverse();
    reversed.getHole().reverse();
    sorted.updateComponents();
    reversed.updateComponents();
    expect(reversed.getComponents()).toEqual(sorted.getComponents());
  });

  it('gives a minimum length to a step in the bore', () => {
    const instrument = load('FeadogMk1');
    const step = new BorePoint(265.5, 14);
    instrument.addBorePoint(step);
    instrument.updateComponents();
    const last = instrument.getComponents().at(-1) as BoreSection;
    expect(last.getLength()).toBe(0.00001);
    expect([last.getLeftRadius(), last.getRightRadius()]).toEqual([6, 7]);
    expect(step.getBorePosition()).toBe(265.5 + 0.00001);
  });

  it('converts back to the XML unit', () => {
    const instrument = load('FeadogMk1');
    instrument.convertToMetres();
    expect(instrument.convertToLengthType()).toBe(true);
    expect(instrument.convertToLengthType()).toBe(false);
    expectClose(instrument.getHole()[0]!.getBorePosition(), 117.5);
    expect(instrument.convertToLengthType('CM')).toBe(true);
    expectClose(instrument.getHole()[0]!.getBorePosition(), 11.75);
  });
});
