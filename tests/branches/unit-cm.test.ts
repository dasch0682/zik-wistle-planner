// Branch case "unit-cm": see fixtures/java/branches/unit-cm.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, maxFrequencyGap } from '../support/branches.ts';
import { loadInstrument } from '../support/inputs.ts';

branchTests('unit-cm');

describe('unit-cm', () => {
  it('reads <lengthType>cm</lengthType>', () => {
    expect(loadInstrument(loadBranch('unit-cm').instrument).getLengthType()).toBe('CM');
  });

  // Java against Java: the instrument is SamplePVC up to the rounding of the conversion.
  it('is SamplePVC up to rounding', () => {
    expect(maxFrequencyGap(loadBranch('unit-cm'), 'tuning/samplepvc.json')).toBeLessThan(1e-9);
  });
});
