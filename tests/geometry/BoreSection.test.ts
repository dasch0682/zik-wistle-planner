// BorePoint, Hole, Termination and BoreSection are plain containers without formulas
// or fixtures of their own. They are checked here against the geometry of
// fixtures/java/bricks/ (BoreSection lengths and radii). Instrument.updateComponents
// is not ported yet: the test only builds the sections that need no interpolation
// (headspace left end, between two holes and after the last hole, where the bore of
// this instrument is cylindrical). The input dimensions (mm) are those of
// fixtures/inputs/SamplePVC-Whistle.xml.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BorePoint } from '../../src/engine/geometry/BorePoint.ts';
import { BoreSection } from '../../src/engine/geometry/BoreSection.ts';
import { Hole } from '../../src/engine/geometry/Hole.ts';
import { Termination } from '../../src/engine/geometry/Termination.ts';
import { getMultiplierToMetres } from '../../src/engine/util/Constants.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

const geometry = loadFixture('bricks/samplepvc.json').geometry;
const xml = readFileSync(new URL('../../fixtures/inputs/SamplePVC-Whistle.xml', import.meta.url), 'utf8');

const toMetres = getMultiplierToMetres('MM');

function numbers(element: string, block: string): number {
  return Number(new RegExp(`<${element}>([^<]*)</${element}>`).exec(block)?.[1]);
}

function blocks(element: string): string[] {
  return [...xml.matchAll(new RegExp(`<${element}>([\\s\\S]*?)</${element}>`, 'g'))].map((m) => m[1]!);
}

const borePoints = blocks('borePoint').map((b) => {
  const point = new BorePoint(numbers('borePosition', b), numbers('boreDiameter', b));
  point.convertDimensions(toMetres);
  return point;
});

const holes = blocks('hole').map((b) => {
  const hole = new Hole(numbers('borePosition', b), numbers('diameter', b), numbers('height', b));
  hole.convertDimensions(toMetres);
  return hole;
});

const sections = geometry.components.filter((c: any) => c.type === 'boreSection');

function expectSection(section: BoreSection, expected: any, label: string): void {
  expectClose(section.getLength(), expected.length, `${label} length`);
  expectClose(section.getLeftRadius(), expected.leftRadius, `${label} leftRadius`);
  expectClose(section.getRightRadius(), expected.rightRadius, `${label} rightRadius`);
}

describe('geometry containers against the Java bricks geometry', () => {
  it('converts holes like Java', () => {
    const expected = geometry.components.filter((c: any) => c.type === 'hole');
    expect(holes.length).toBe(expected.length);
    holes.forEach((hole, i) => {
      expectClose(hole.getBorePosition(), expected[i].borePosition, `hole ${i} position`);
      expectClose(hole.getDiameter(), expected[i].diameter, `hole ${i} diameter`);
      expectClose(hole.getHeight(), expected[i].height, `hole ${i} height`);
    });
  });

  it('gives the radius at the top of the headspace', () => {
    const top = borePoints[0]!;
    expectClose(top.getBoreDiameter() / 2, geometry.mouthpiece.headspace[0].leftRadius);
  });

  it('gives the lengths and radii of the cylindrical sections', () => {
    const last = borePoints.at(-1)!;
    const ends = [...holes.map((h) => h.getBorePosition()), last.getBorePosition()];
    const radius = last.getBoreDiameter() / 2;
    // sections[0] and sections[1] lie above the first hole.
    for (let i = 1; i < ends.length; i++) {
      const section = new BoreSection(ends[i]! - ends[i - 1]!, radius, radius);
      section.setRightBorePosition(ends[i]!);
      const expected = sections[i + 1];
      expectSection(section, expected, `section ${i + 1}`);
      expectClose(section.getRightBorePosition(), expected.rightBorePosition);
    }
    expect(sections.length).toBe(ends.length + 1);
  });

  it('converts only the flange diameter of the termination, as Java does', () => {
    const termination = new Termination();
    termination.setFlangeDiameter(numbers('flangeDiameter', xml));
    termination.setBorePosition(1);
    termination.setBoreDiameter(2);
    termination.convertDimensions(toMetres);
    expectClose(termination.getFlangeDiameter(), geometry.termination.flangeDiameter);
    expect(termination.getBorePosition()).toBe(1);
    expect(termination.getBoreDiameter()).toBe(2);
  });
});
