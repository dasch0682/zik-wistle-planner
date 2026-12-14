// Branch case "no-headspace": see fixtures/java/branches/no-headspace.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, readyCalculator } from '../support/branches.ts';

branchTests('no-headspace');

describe('no-headspace', () => {
  it('has no headspace; the zero-length section is stretched to 1e-5 m', () => {
    const data = loadBranch('no-headspace');
    const { instrument } = readyCalculator(data);
    expect(instrument.getMouthpiece()!.getHeadspace()).toEqual([]);
    expect(data.geometry.mouthpiece.headspace).toEqual([]);
    expect(instrument.getComponents()[0]!.constructor.name).toBe('BoreSection');
    expect((instrument.getComponents()[0] as any).getLength()).toBe(0.00001);
  });
});
