// Branch case "bore-step": see fixtures/java/branches/bore-step.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, readyCalculator } from '../support/branches.ts';

// Java flow: updateComponents runs once on the instrument in mm (StudyModel.getInstrument)
// and stretches the zero-length step by 1e-5 mm in the bore point itself; the second run,
// after conversion to metres, then sees a step of 1e-8 m, not 1e-5 m. The fixture
// has this 1e-8 m section; branchTests reproduces the same flow.
branchTests('bore-step');

describe('bore-step', () => {
  it('has a step section of about 1e-8 m (updateComponents run in mm first)', () => {
    const data = loadBranch('bore-step');
    const { instrument } = readyCalculator(data);
    const steps = instrument
      .getComponents()
      .filter((c) => (c as any).getLength !== undefined && (c as any).getLength() < 1e-6);
    expect(steps).toHaveLength(1);
    expect((steps[0] as any).getLength()).toBeCloseTo(1e-8, 12);
    expect((steps[0] as any).getLength()).not.toBe(0.00001);
  });
});
