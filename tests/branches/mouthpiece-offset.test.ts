// Branch case "mouthpiece-offset": see fixtures/java/branches/mouthpiece-offset.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, readyCalculator } from '../support/branches.ts';

branchTests('mouthpiece-offset');

describe('mouthpiece-offset', () => {
  it('moves the mouthpiece to 10 mm and keeps one headspace section', () => {
    const data = loadBranch('mouthpiece-offset');
    const { instrument } = readyCalculator(data);
    expect(instrument.getMouthpiece()!.getPosition()).toBe(0.01);
    expect(instrument.getMouthpiece()!.getHeadspace()).toHaveLength(1);
    expect(data.geometry.mouthpiece.headspace).toHaveLength(1);
  });
});
