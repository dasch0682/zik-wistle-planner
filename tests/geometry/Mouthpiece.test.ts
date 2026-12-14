// Mouthpiece and Fipple have no fixture of their own: they are checked against
// geometry.mouthpiece of fixtures/java/bricks/. The inputs (mm) are read from the
// XML files of fixtures/inputs/. boreDiameter and headspace are set by
// Instrument.updateComponents, not ported yet.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Fipple } from '../../src/engine/geometry/Fipple.ts';
import { Mouthpiece } from '../../src/engine/geometry/Mouthpiece.ts';
import { getMultiplierToMetres } from '../../src/engine/util/Constants.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

const cases = [
  ['samplepvc', 'SamplePVC-Whistle'],
  ['samplepvc-d4just', 'SamplePVC-Whistle'],
  ['samplepvc-d5just', 'SamplePVC-Whistle'],
  ['optimized-d', 'Optimized-D-Whistle'],
  ['feadog', 'FeadogMk1'],
] as const;

function optional(element: string, block: string): number | null {
  const match = new RegExp(`<${element}>([^<]*)</${element}>`).exec(block);
  return match ? Number(match[1]) : null;
}

/** Loads the mouthpiece in the XML unit (mm), in the order beta, then fipple. */
function load(name: string): Mouthpiece {
  const xml = readFileSync(new URL(`../../fixtures/inputs/${name}.xml`, import.meta.url), 'utf8');
  const block = /<mouthpiece>([\s\S]*?)<\/mouthpiece>/.exec(xml)![1]!;

  const fipple = new Fipple();
  fipple.setWindowLength(optional('windowLength', block)!);
  fipple.setWindowWidth(optional('windowWidth', block)!);
  fipple.setWindowHeight(optional('windowHeight', block));
  fipple.setWindwayLength(optional('windwayLength', block));
  fipple.setWindwayHeight(optional('windwayHeight', block));
  fipple.setFippleFactor(optional('fippleFactor', block));

  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(optional('position', block)!);
  mouthpiece.setBeta(optional('beta', block));
  mouthpiece.setFipple(fipple);
  return mouthpiece;
}

describe('Mouthpiece against the Java bricks geometry', () => {
  it.each(cases)('%s: converts to metres like Java', (brick, input) => {
    const expected = loadFixture(`bricks/${brick}.json`).geometry.mouthpiece;
    const mouthpiece = load(input);
    mouthpiece.convertDimensions(getMultiplierToMetres('MM'));
    const fipple = mouthpiece.getFipple()!;

    expectClose(mouthpiece.getPosition(), expected.position, 'position');
    expect(mouthpiece.getBeta()).toBe(expected.beta);
    expect(mouthpiece.isPressureNode()).toBe(expected.isPressureNode);
    expectClose(mouthpiece.getGainFactor()!, expected.gainFactor, 'gainFactor');
    expectClose(mouthpiece.getAirstreamLength(), expected.airstreamLength, 'airstreamLength');
    expectClose(fipple.getWindowLength(), expected.fipple.windowLength, 'windowLength');
    expectClose(fipple.getWindowWidth(), expected.fipple.windowWidth, 'windowWidth');
    expectClose(fipple.getWindowHeight()!, expected.fipple.windowHeight, 'windowHeight');
    expectClose(fipple.getWindwayLength()!, expected.fipple.windwayLength, 'windwayLength');
    expectClose(fipple.getWindwayHeight()!, expected.fipple.windwayHeight, 'windwayHeight');
    expect(fipple.getFippleFactor()).toBe(expected.fipple.fippleFactor);
  });

  // No fixture for the two cases below: behaviour read in Mouthpiece.java.
  it('has no gain factor without a windway height', () => {
    const mouthpiece = load('SamplePVC-Whistle');
    mouthpiece.getFipple()!.setWindwayHeight(null);
    mouthpiece.setBeta(mouthpiece.getBeta());
    expect(mouthpiece.getGainFactor()).toBeNull();
  });

  it('takes half the bore diameter as airstream length without a fipple', () => {
    const mouthpiece = new Mouthpiece();
    mouthpiece.setBoreDiameter(12);
    expect(mouthpiece.getAirstreamLength()).toBe(6);
  });
});
